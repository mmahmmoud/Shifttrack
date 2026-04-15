import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";

export async function GET(req: Request) {
  const auth = await requireAuth(["EMPLOYEE"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || new Date().toISOString().split("T")[0];
  const to = searchParams.get("to") || new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];

  const assignments = await prisma.shiftAssignment.findMany({
    where: {
      emp_pos: { employee_id: auth.session.userId },
      work_date: { gte: new Date(from), lte: new Date(to) },
    },
    include: {
      shift: true,
      emp_pos: { include: { position: { include: { site: { select: { site_name: true, site_address: true } } } } } },
      attendance: { select: { atte_id: true, atten_status: true, atte_checkinAt: true, atte_checkoutAt: true, atten_workminutes: true } },
    },
    orderBy: { scheduled_start: "asc" },
  });
  return NextResponse.json({ assignments });
}
