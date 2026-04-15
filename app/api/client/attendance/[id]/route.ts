import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

const PatchSchema = z.object({
  // Admin can force-set check-in/out times
  atte_checkinAt: z.string().datetime().optional(),
  atte_checkoutAt: z.string().datetime().optional(),
  atten_status: z.enum(["present", "absent", "incomplete"]).optional(),
  // Admin notes / override reason stored in source
  admin_note: z.string().optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;

  const record = await prisma.attendance.findFirst({
    where: { atte_id: Number(id), clients_id: auth.session.clientId! },
    include: {
      assignment: {
        include: {
          emp_pos: {
            include: {
              employee: { select: { employee_fname: true, employee_lname: true, employee_phone: true } },
              position: { include: { site: { select: { site_name: true } } } },
            },
          },
          shift: true,
        },
      },
    },
  });
  if (!record) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ record });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });

  const existing = await prisma.attendance.findFirst({
    where: { atte_id: Number(id), clients_id: auth.session.clientId! },
    include: { assignment: { include: { shift: true } } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: Record<string, unknown> = { atten_source: "admin" };

  const checkinAt = parsed.data.atte_checkinAt ? new Date(parsed.data.atte_checkinAt) : existing.atte_checkinAt;
  const checkoutAt = parsed.data.atte_checkoutAt ? new Date(parsed.data.atte_checkoutAt) : existing.atte_checkoutAt;

  if (parsed.data.atte_checkinAt) data.atte_checkinAt = checkinAt;
  if (parsed.data.atte_checkoutAt) data.atte_checkoutAt = checkoutAt;
  if (parsed.data.atten_status) data.atten_status = parsed.data.atten_status;

  // Recalculate derived fields if both times are present
  if (checkinAt && checkoutAt) {
    const workMs = checkoutAt.getTime() - checkinAt.getTime();
    const workMinutes = Math.max(0, Math.floor(workMs / 60000));
    data.atten_workminutes = workMinutes;
    data.atten_status = parsed.data.atten_status ?? "present";

    const shift = existing.assignment.shift;
    const scheduledStart = existing.assignment.scheduled_start;
    const scheduledEnd = existing.assignment.scheduled_end;

    // Get active policy
    const policy = await prisma.clientPolicy.findFirst({
      where: { clients_id: auth.session.clientId!, effective_from: { lte: checkinAt } },
      orderBy: { effective_from: "desc" },
    });
    const lateGrace = policy?.late_grace_minutes ?? 0;
    const earlyGrace = policy?.early_leave_grace_minutes ?? 0;
    const otAllowed = policy?.overtime_allowed ?? true;
    const otMin = policy?.overtime_minimum_minutes ?? 0;
    const breakMins = policy?.break_paid === false ? (shift.shift_break_minutes ?? 0) : 0;

    const lateMs = checkinAt.getTime() - scheduledStart.getTime();
    const lateMinutes = lateMs > 0 ? Math.max(0, Math.floor(lateMs / 60000) - lateGrace) : 0;

    const earlyMs = scheduledEnd.getTime() - checkoutAt.getTime();
    const earlyLeave = earlyMs > 0 ? Math.max(0, Math.floor(earlyMs / 60000) - earlyGrace) : 0;

    const overtimeMs = checkoutAt.getTime() - scheduledEnd.getTime();
    const overtime = overtimeMs > 0 ? Math.floor(overtimeMs / 60000) : 0;
    const effectiveOvertime = (otAllowed && overtime >= otMin) ? overtime : 0;

    data.atten_late_minutes = lateMinutes;
    data.atten_early_leave = earlyLeave;
    data.atten_overtime_minutes = effectiveOvertime;
    data.atten_workminutes = Math.max(0, workMinutes - breakMins);
  }

  // Mark absent
  if (parsed.data.atten_status === "absent") {
    data.atten_workminutes = 0;
    data.atten_late_minutes = 0;
    data.atten_early_leave = 0;
    data.atten_overtime_minutes = 0;
  }

  const updated = await prisma.attendance.update({ where: { atte_id: Number(id) }, data });

  // Write to attendance_calculations if fully resolved
  if (updated.atten_status === "present" && updated.atten_workminutes > 0) {
    await prisma.attendanceCalculation.upsert({
      where: { calc_id: (await prisma.attendanceCalculation.findFirst({ where: { atte_id: Number(id) } }))?.calc_id ?? 0 },
      update: {
        base_minutes: updated.atten_workminutes,
        late_minutes: updated.atten_late_minutes,
        overtime_minutes: updated.atten_overtime_minutes,
        early_leave_minutes: updated.atten_early_leave,
        updated_at: new Date(),
      },
      create: {
        atte_id: Number(id),
        base_minutes: updated.atten_workminutes,
        late_minutes: updated.atten_late_minutes,
        overtime_minutes: updated.atten_overtime_minutes,
        early_leave_minutes: updated.atten_early_leave,
        monthly_calc: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      },
    });
  }

  // Write client audit log
  await prisma.auditLog.create({
    data: {
      useraccount_id: auth.session.userId,
      action_log: "update",
      table_name_log: "attendance",
      record_id: Number(id),
      old_values: {
        atten_status: existing.atten_status,
        atte_checkinAt: existing.atte_checkinAt,
        atte_checkoutAt: existing.atte_checkoutAt,
      } as any,
      new_values: { atten_status: updated.atten_status, note: parsed.data.admin_note } as any,
    },
  });

  return NextResponse.json({ ok: true, record: updated });
}

// Admin manual check-in for an assignment that has no attendance yet
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // In this route, :id is the assignment_id for admin-initiated check-in
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const { checkin_time, checkout_time, mark_absent } = body;

  const assignment = await prisma.shiftAssignment.findFirst({
    where: { assignment_id: Number(id), clients_id: auth.session.clientId! },
    include: { shift: true, attendance: true },
  });
  if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  if (assignment.attendance) return NextResponse.json({ error: "Attendance already exists, use PATCH" }, { status: 409 });

  if (mark_absent) {
    const record = await prisma.attendance.create({
      data: {
        assignment_id: Number(id),
        clients_id: auth.session.clientId!,
        atten_status: "absent",
        atten_source: "admin",
        atten_workminutes: 0,
        atten_late_minutes: 0,
        atten_overtime_minutes: 0,
        atten_early_leave: 0,
      },
    });
    return NextResponse.json({ ok: true, record });
  }

  const checkinAt = checkin_time ? new Date(checkin_time) : assignment.scheduled_start;
  const checkoutAt = checkout_time ? new Date(checkout_time) : null;
  const workMinutes = checkoutAt
    ? Math.max(0, Math.floor((checkoutAt.getTime() - checkinAt.getTime()) / 60000))
    : 0;

  const record = await prisma.attendance.create({
    data: {
      assignment_id: Number(id),
      clients_id: auth.session.clientId!,
      atte_checkinAt: checkinAt,
      atte_checkoutAt: checkoutAt,
      atten_status: checkoutAt ? "present" : "incomplete",
      atten_source: "admin",
      atten_workminutes: workMinutes,
      atten_late_minutes: 0,
      atten_overtime_minutes: 0,
      atten_early_leave: 0,
    },
  });
  return NextResponse.json({ ok: true, record });
}
