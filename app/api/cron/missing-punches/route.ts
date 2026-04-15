import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * POST /api/cron/missing-punches
 *
 * Intended to be called every 15 minutes by a cron service (e.g. cron-job.org,
 * Render cron, GitHub Actions schedule, or a host cron hitting this endpoint).
 *
 * Guards with CRON_SECRET so it cannot be triggered by anonymous callers.
 *
 * What it does:
 *   1. Find open attendance records (checked-in but no checkout) where scheduled_end
 *      has passed and apply the client's missing_checkout_action policy.
 *   2. Find scheduled assignments where scheduled_end has passed and no attendance
 *      record exists at all, then apply missing_checkin_action policy.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = req.headers.get("authorization");
    if (authHeader !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const now = new Date();
  const results = {
    auto_checkouts: 0,
    marked_absent: 0,
    marked_incomplete: 0,
    errors: 0,
  };

  // ── 1. Missing checkout: attendance with no checkoutAt, scheduled_end passed ──
  const openAttendance = await prisma.attendance.findMany({
    where: {
      atte_checkoutAt: null,
      atten_status: "incomplete",
      assignment: { scheduled_end: { lte: now } },
    },
    include: {
      assignment: { include: { shift: true } },
    },
    take: 500, // safety cap per run
  });

  for (const att of openAttendance) {
    try {
      const policy = await prisma.clientPolicy.findFirst({
        where: {
          clients_id: att.clients_id,
          effective_from: { lte: att.assignment.scheduled_start },
          OR: [{ effective_to: null }, { effective_to: { gte: att.assignment.scheduled_start } }],
        },
        orderBy: { effective_from: "desc" },
      });

      const action = policy?.missing_checkout_action ?? "auto_checkout";

      if (action === "auto_checkout") {
        const checkoutAt = att.assignment.scheduled_end;
        const workMs = Math.max(0, checkoutAt.getTime() - att.atte_checkinAt!.getTime());
        const workMinutes = Math.floor(workMs / 60000);
        const breakMins = policy?.break_paid === false ? (att.assignment.shift.shift_break_minutes ?? 0) : 0;

        await prisma.attendance.update({
          where: { atte_id: att.atte_id },
          data: {
            atte_checkoutAt: checkoutAt,
            atten_workminutes: Math.max(0, workMinutes - breakMins),
            atten_status: "present",
            atten_source: "system",
            atten_overtime_minutes: 0,
            atten_early_leave: 0,
          },
        });

        // Log the system-generated checkout
        try {
          await prisma.$executeRaw`
            INSERT INTO attendance_logs (log_time, assignment_id, clients_id, log_type, created_at)
            VALUES (${checkoutAt}, ${att.assignment_id}, ${att.clients_id}, 'checkout', NOW())
          `;
        } catch { /* non-critical */ }

        results.auto_checkouts++;
      } else if (action === "penalty") {
        await prisma.attendance.update({
          where: { atte_id: att.atte_id },
          data: { atten_status: "incomplete", atten_source: "system" },
        });
        results.marked_incomplete++;
      }
      // action === "ignore": leave as-is
    } catch (e) {
      console.error("[cron/missing-punches] checkout error:", e);
      results.errors++;
    }
  }

  // ── 2. Missing check-in: assignments where scheduled_end passed, no attendance ──
  // Only look back up to 25 hours to avoid re-processing old data every run
  const lookbackCutoff = new Date(now.getTime() - 25 * 60 * 60 * 1000);

  const missedAssignments = await prisma.shiftAssignment.findMany({
    where: {
      scheduled_end: { lte: now, gte: lookbackCutoff },
      attendance: null,
    },
    include: { shift: true },
    take: 500,
  });

  for (const asgn of missedAssignments) {
    try {
      const policy = await prisma.clientPolicy.findFirst({
        where: {
          clients_id: asgn.clients_id,
          effective_from: { lte: asgn.scheduled_start },
          OR: [{ effective_to: null }, { effective_to: { gte: asgn.scheduled_start } }],
        },
        orderBy: { effective_from: "desc" },
      });

      const action = policy?.missing_checkin_action ?? "absent";

      if (action === "absent") {
        await prisma.attendance.create({
          data: {
            assignment_id: asgn.assignment_id,
            clients_id: asgn.clients_id,
            atten_status: "absent",
            atten_source: "system",
            atten_workminutes: 0,
            atten_late_minutes: 0,
            atten_overtime_minutes: 0,
            atten_early_leave: 0,
          },
        });
        results.marked_absent++;
      } else if (action === "auto_checkin") {
        // Auto check-in at scheduled_start and auto check-out at scheduled_end
        const workMs = Math.max(0, asgn.scheduled_end.getTime() - asgn.scheduled_start.getTime());
        const workMinutes = Math.floor(workMs / 60000);
        const breakMins = policy?.break_paid === false ? (asgn.shift.shift_break_minutes ?? 0) : 0;

        await prisma.attendance.create({
          data: {
            assignment_id: asgn.assignment_id,
            clients_id: asgn.clients_id,
            atte_checkinAt: asgn.scheduled_start,
            atte_checkoutAt: asgn.scheduled_end,
            atten_status: "present",
            atten_source: "system",
            atten_workminutes: Math.max(0, workMinutes - breakMins),
            atten_late_minutes: 0,
            atten_overtime_minutes: 0,
            atten_early_leave: 0,
          },
        });
        results.auto_checkouts++;
      }
      // action === "ignore": do nothing
    } catch (e) {
      console.error("[cron/missing-punches] checkin error:", e);
      results.errors++;
    }
  }

  console.log(`[cron/missing-punches] ${now.toISOString()} — results:`, results);
  return NextResponse.json({ ok: true, ran_at: now.toISOString(), results });
}
