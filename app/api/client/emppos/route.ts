import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { searchParams } = new URL(req.url);
  const positionId = searchParams.get("position_id");
  const employeeId = searchParams.get("employee_id");

  const empPos = await prisma.empPos.findMany({
    where: {
      employee: { clients_id: auth.session.clientId! },
      ...(positionId ? { positions_id: Number(positionId) } : {}),
      ...(employeeId ? { employee_id: Number(employeeId) } : {}),
    },
    include: {
      employee: { select: { employee_id: true, employee_fname: true, employee_lname: true, employee_phone: true, employee_suspended: true } },
      position: { include: { site: { select: { site_id: true, site_name: true } } } },
    },
    orderBy: { created_at: "desc" },
  });
  return NextResponse.json({ empPos });
}

const Schema = z.object({
  employee_id: z.number().int(),
  positions_id: z.number().int(),
});

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  // Verify both belong to this client
  const [emp, pos] = await Promise.all([
    prisma.employee.findFirst({ where: { employee_id: parsed.data.employee_id, clients_id: auth.session.clientId! } }),
    prisma.position.findFirst({ where: { positions_id: parsed.data.positions_id, site: { clients_id: auth.session.clientId! } } }),
  ]);
  if (!emp) return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  if (!pos) return NextResponse.json({ error: "Position not found" }, { status: 404 });

  try {
    const empPos = await prisma.empPos.create({
      data: { employee_id: parsed.data.employee_id, positions_id: parsed.data.positions_id },
      include: { employee: true, position: { include: { site: true } } },
    });
    return NextResponse.json({ ok: true, empPos }, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") return NextResponse.json({ error: "Employee already assigned to this position" }, { status: 409 });
    throw e;
  }
}

export async function DELETE(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await prisma.empPos.delete({ where: { emppos_id: Number(id) } });
  return NextResponse.json({ ok: true });
}
