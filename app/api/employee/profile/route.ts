import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";

export async function GET() {
  const auth = await requireAuth(["EMPLOYEE"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const employee = await prisma.employee.findFirst({
    where: { employee_id: auth.session.userId, deleted_at: null },
    select: {
      employee_id: true, employee_fname: true, employee_lname: true,
      employee_email: true, employee_phone: true, employee_gender: true,
      employee_country: true, employee_city: true, employee_start_date: true,
      employee_photo: true, employee_photo_verified: true,
      positions: {
        include: {
          position: { include: { site: { select: { site_id: true, site_name: true, site_address: true, site_lat: true, site_long: true, site_radius: true } } } },
        },
      },
    },
  });
  if (!employee) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ employee });
}
