import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { isOutsideGeofence } from "@/lib/geofence";
import { z } from "zod";

const CheckInSchema = z.object({
  assignment_id: z.number().int(),
  lat: z.number(),
  lng: z.number(),
  accuracy: z.number().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth(["EMPLOYEE"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = CheckInSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const { assignment_id, lat, lng, accuracy } = parsed.data;

  const assignment = await prisma.shiftAssignment.findFirst({
    where: { assignment_id, emp_pos: { employee_id: auth.session.userId } },
    include: {
      emp_pos: { include: { position: { include: { site: true } } } },
      attendance: true,
    },
  });

  if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  if (assignment.attendance) return NextResponse.json({ error: "Already checked in for this shift" }, { status: 409 });

  const site = assignment.emp_pos.position.site;
  const siteLat = Number(site.site_lat);
  const siteLng = Number(site.site_long);
  const radius = site.site_radius ? Number(site.site_radius) : 100;

  const gf = isOutsideGeofence(siteLat, siteLng, radius, lat, lng);

  const now = new Date();
  const scheduledStart = assignment.scheduled_start;
  const lateMs = now.getTime() - scheduledStart.getTime();
  const lateMinutes = lateMs > 0 ? Math.floor(lateMs / 60000) : 0;

  // Get active policy for late grace
  const policy = await prisma.clientPolicy.findFirst({
    where: { clients_id: assignment.clients_id, effective_from: { lte: now } },
    orderBy: { effective_from: "desc" },
  });
  const lateGrace = policy?.late_grace_minutes || 0;
  const effectiveLate = Math.max(0, lateMinutes - lateGrace);

  // DO NOT include atten_date — MySQL generates it from atte_checkinAt
  const attendance = await prisma.attendance.create({
    data: {
      assignment_id,
      clients_id: assignment.clients_id,
      atte_checkinAt: now,
      atten_date: now,
      atten_chekinLat: lat,
      atten_chekinLong: lng,
      atten_checkinAccuracy: accuracy ?? null,
      atten_checkinOutside: gf.outside,
      atten_late_minutes: effectiveLate,
      atten_status: "incomplete",
      atten_source: "mobile",
    },
  });

  // Log to attendance_logs
  try {
    await prisma.$executeRaw`
      INSERT INTO attendance_logs (log_time, assignment_id, clients_id, log_type, latitude, longitude, accuracy, created_at)
      VALUES (${now}, ${assignment_id}, ${assignment.clients_id}, 'checkin', ${lat}, ${lng}, ${accuracy ?? null}, NOW())
    `;
  } catch (e) { /* non-critical */ }

  return NextResponse.json({
    ok: true, attendance,
    geofence: { outside: gf.outside, distanceM: Math.round(gf.distanceM) },
    late_minutes: effectiveLate,
  });
}
