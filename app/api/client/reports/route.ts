import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const cid = auth.session.clientId!;
  const { searchParams } = new URL(req.url);
  const dateFrom = searchParams.get("from") || new Date(new Date().setDate(1)).toISOString().split("T")[0];
  const dateTo = searchParams.get("to") || new Date().toISOString().split("T")[0];
  const employeeId = searchParams.get("employee_id");
  const siteId = searchParams.get("site_id");

  const fromDate = new Date(dateFrom + "T00:00:00");
  const toDate = new Date(dateTo + "T23:59:59");

  const attendance = await prisma.attendance.findMany({
    where: {
      clients_id: cid,
      atte_checkinAt: { gte: fromDate, lte: toDate },
      ...(employeeId ? { assignment: { emp_pos: { employee_id: Number(employeeId) } } } : {}),
      ...(siteId ? { assignment: { emp_pos: { position: { sites_id: Number(siteId) } } } } : {}),
    },
    include: {
      assignment: {
        include: {
          emp_pos: {
            include: {
              employee: { select: { employee_id: true, employee_fname: true, employee_lname: true } },
              position: { include: { site: { select: { site_id: true, site_name: true } } } },
            },
          },
          shift: { select: { shift_name: true, shift_duration_minutes: true } },
        },
      },
    },
    orderBy: { atte_checkinAt: "desc" },
  });

  // Aggregate by employee
  const byEmployee: Record<number, any> = {};
  for (const a of attendance) {
    const empId = a.assignment.emp_pos.employee_id;
    const emp = a.assignment.emp_pos.employee;
    if (!byEmployee[empId]) {
      byEmployee[empId] = {
        employee_id: empId,
        name: `${emp.employee_fname} ${emp.employee_lname}`,
        total_days: 0, present_days: 0, absent_days: 0, incomplete_days: 0,
        total_work_minutes: 0, total_late_minutes: 0, total_overtime_minutes: 0, total_early_leave: 0,
        records: [],
      };
    }
    byEmployee[empId].total_days++;
    if (a.atten_status === "present") byEmployee[empId].present_days++;
    else if (a.atten_status === "absent") byEmployee[empId].absent_days++;
    else if (a.atten_status === "incomplete") byEmployee[empId].incomplete_days++;
    byEmployee[empId].total_work_minutes += a.atten_workminutes;
    byEmployee[empId].total_late_minutes += a.atten_late_minutes;
    byEmployee[empId].total_overtime_minutes += a.atten_overtime_minutes;
    byEmployee[empId].total_early_leave += a.atten_early_leave;
    byEmployee[empId].records.push({
      date: a.atte_checkinAt,
      site: a.assignment.emp_pos.position.site.site_name,
      shift: a.assignment.shift.shift_name,
      checkin: a.atte_checkinAt,
      checkout: a.atte_checkoutAt,
      work_minutes: a.atten_workminutes,
      late_minutes: a.atten_late_minutes,
      overtime: a.atten_overtime_minutes,
      status: a.atten_status,
      outside: a.atten_checkinOutside,
    });
  }

  // Summary stats
  const totalWorkMinutes = attendance.reduce((s, a) => s + a.atten_workminutes, 0);
  const totalLate = attendance.reduce((s, a) => s + a.atten_late_minutes, 0);
  const totalOvertime = attendance.reduce((s, a) => s + a.atten_overtime_minutes, 0);
  const presentCount = attendance.filter(a => a.atten_status === "present").length;
  const absentCount = attendance.filter(a => a.atten_status === "absent").length;

  return NextResponse.json({
    summary: { totalWorkMinutes, totalLate, totalOvertime, presentCount, absentCount, totalRecords: attendance.length },
    byEmployee: Object.values(byEmployee),
    dateFrom, dateTo,
  });
}
