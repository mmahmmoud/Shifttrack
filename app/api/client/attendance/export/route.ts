import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { stringify } from "csv-stringify/sync";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const cid = auth.session.clientId!;
  const { searchParams } = new URL(req.url);
  const dateFrom = searchParams.get("from");
  const dateTo = searchParams.get("to");

  const records = await prisma.attendance.findMany({
    where: {
      clients_id: cid,
      ...(dateFrom ? { atten_date: { gte: new Date(dateFrom) } } : {}),
      ...(dateTo ? { atten_date: { ...((dateFrom ? { gte: new Date(dateFrom) } : {})), lte: new Date(dateTo) } } : {}),
    },
    orderBy: { atten_date: "desc" },
    take: 10000,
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

  const rows = records.map(r => ({
    Date: r.atten_date?.toISOString().split("T")[0] || "",
    Employee: `${r.assignment.emp_pos.employee.employee_fname} ${r.assignment.emp_pos.employee.employee_lname}`,
    Site: r.assignment.emp_pos.position.site.site_name,
    Shift: r.assignment.shift.shift_name || "",
    CheckIn: r.atte_checkinAt?.toISOString() || "",
    CheckOut: r.atte_checkoutAt?.toISOString() || "",
    WorkMinutes: r.atten_workminutes,
    LateMinutes: r.atten_late_minutes,
    Overtime: r.atten_overtime_minutes,
    Status: r.atten_status || "",
    Source: r.atten_source || "",
    CheckinOutside: r.atten_checkinOutside ? "Yes" : "No",
    CheckoutOutside: r.atten_checkoutOutside ? "Yes" : "No",
  }));

  const csv = stringify(rows, { header: true });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="attendance-${Date.now()}.csv"`,
    },
  });
}
