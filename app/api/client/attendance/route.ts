import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const cid = auth.session.clientId!;
  const { searchParams } = new URL(req.url);
  const dateFrom = searchParams.get("from");
  const dateTo = searchParams.get("to");
  const status = searchParams.get("status");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const perPage = 50;

  const where: Record<string,unknown> = { clients_id: cid };
  if (dateFrom) where.atten_date = { gte: new Date(dateFrom) };
  if (dateTo) where.atten_date = { ...((where.atten_date as object) || {}), lte: new Date(dateTo) };
  if (status) where.atten_status = status;

  const [total, records] = await Promise.all([
    prisma.attendance.count({ where }),
    prisma.attendance.findMany({
      where,
      orderBy: { atten_date: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        assignment: {
          include: {
            emp_pos: {
              include: {
                employee: { select: { employee_fname: true, employee_lname: true, employee_phone: true } },
                position: { include: { site: { select: { site_name: true } } } },
              },
            },
            shift: { select: { shift_name: true, shift_start: true, shift_end: true } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({ records, total, page, perPage, pages: Math.ceil(total / perPage) });
}
