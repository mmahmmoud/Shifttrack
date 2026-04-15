import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";

export async function GET() {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const cid = auth.session.clientId!;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [totalEmployees, activeSites, todayAssignments, todayPresent, todayAbsent, todayIncomplete] = await Promise.all([
    prisma.employee.count({ where: { clients_id: cid, employee_suspended: false, deleted_at: null } }),
    prisma.site.count({ where: { clients_id: cid, site_suspended: false } }),
    prisma.shiftAssignment.count({ where: { clients_id: cid, work_date: { gte: today, lt: tomorrow } } }),
    prisma.attendance.count({ where: { clients_id: cid, atten_date: { gte: today, lt: tomorrow }, atten_status: "present" } }),
    prisma.attendance.count({ where: { clients_id: cid, atten_date: { gte: today, lt: tomorrow }, atten_status: "absent" } }),
    prisma.attendance.count({ where: { clients_id: cid, atten_date: { gte: today, lt: tomorrow }, atten_status: "incomplete" } }),
  ]);

  const recentAttendance = await prisma.attendance.findMany({
    where: { clients_id: cid },
    orderBy: { created_at: "desc" },
    take: 10,
    include: {
      assignment: {
        include: {
          emp_pos: {
            include: {
              employee: { select: { employee_fname: true, employee_lname: true } },
              position: { include: { site: { select: { site_name: true } } } },
            },
          },
          shift: { select: { shift_name: true, shift_start: true, shift_end: true } },
        },
      },
    },
  });

  return NextResponse.json({
    totalEmployees, activeSites, todayAssignments,
    todayPresent, todayAbsent, todayIncomplete,
    recentAttendance,
  });
}
