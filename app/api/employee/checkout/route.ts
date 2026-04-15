import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { isOutsideGeofence } from "@/lib/geofence";
import { z } from "zod";

const CheckOutSchema = z.object({
  atte_id: z.number().int(),
  lat: z.number(),
  lng: z.number(),
  accuracy: z.number().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth(["EMPLOYEE"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = CheckOutSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const { atte_id, lat, lng, accuracy } = parsed.data;

  const attendance = await prisma.attendance.findFirst({
    where: { atte_id, atte_checkoutAt: null },
    include: {
      assignment: {
        include: {
          emp_pos: {
            include: { position: { include: { site: true } } },
          },
        },
      },
    },
  });

  if (!attendance) return NextResponse.json({ error: "No open attendance found" }, { status: 404 });

  // Verify this employee owns it
  if (attendance.assignment.emp_pos.employee_id !== auth.session.userId) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const site = attendance.assignment.emp_pos.position.site;
  const siteLat = Number(site.site_lat);
  const siteLng = Number(site.site_long);
  const radius = site.site_radius ? Number(site.site_radius) : 100;
  const gf = isOutsideGeofence(siteLat, siteLng, radius, lat, lng);

  const now = new Date();
  const checkinAt = attendance.atte_checkinAt!;
  const workMs = now.getTime() - checkinAt.getTime();
  const workMinutes = Math.max(0, Math.floor(workMs / 60000));
  const scheduledEnd = attendance.assignment.scheduled_end;

  const earlyLeaveMs = scheduledEnd.getTime() - now.getTime();
  const earlyLeave = earlyLeaveMs > 0 ? Math.floor(earlyLeaveMs / 60000) : 0;
  const overtimeMs = now.getTime() - scheduledEnd.getTime();
  const overtime = overtimeMs > 0 ? Math.floor(overtimeMs / 60000) : 0;

  // Get policy for overtime minimum
  const policy = await prisma.clientPolicy.findFirst({
    where: { clients_id: attendance.clients_id, effective_from: { lte: now } },
    orderBy: { effective_from: "desc" },
  });
  const otMin = policy?.overtime_minimum_minutes || 0;
  const effectiveOvertime = (policy?.overtime_allowed && overtime >= otMin) ? overtime : 0;

  const updated = await prisma.attendance.update({
    where: { atte_id },
    data: {
      atte_checkoutAt: now,
      atten_chekoutLat: lat,
      atten_chekoutLong: lng,
      atten_checkoutAccuracy: accuracy ?? null,
      atten_checkoutOutside: gf.outside,
      atten_workminutes: workMinutes,
      atten_early_leave: earlyLeave,
      atten_overtime_minutes: effectiveOvertime,
      atten_status: "present",
    },
  });

  // Log to attendance_logs
  try {
    await prisma.$executeRaw`
      INSERT INTO attendance_logs (log_time, assignment_id, clients_id, log_type, latitude, longitude, accuracy, created_at)
      VALUES (${now}, ${attendance.assignment_id}, ${attendance.clients_id}, 'checkout', ${lat}, ${lng}, ${accuracy ?? null}, NOW())
    `;
  } catch (e) { /* non-critical */ }

  // Write attendance_calculations for payroll/reporting
  try {
    await prisma.attendanceCalculation.create({
      data: {
        atte_id,
        base_minutes: workMinutes,
        late_minutes: updated.atten_late_minutes,
        overtime_minutes: effectiveOvertime,
        early_leave_minutes: earlyLeave,
        monthly_calc: new Date(now.getFullYear(), now.getMonth(), 1),
      },
    });
  } catch (e) { /* may already exist if admin override ran first */ }

  return NextResponse.json({
    ok: true, attendance: updated,
    geofence: { outside: gf.outside, distanceM: Math.round(gf.distanceM) },
    work_hours: `${Math.floor(workMinutes / 60)}h ${workMinutes % 60}m`,
    early_leave: earlyLeave,
    overtime: effectiveOvertime,
  });
}
