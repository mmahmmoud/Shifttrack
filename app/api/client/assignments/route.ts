import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const cid = auth.session.clientId!;
  const { searchParams } = new URL(req.url);
  const dateFrom = searchParams.get("from");
  const dateTo = searchParams.get("to");
  const employeeId = searchParams.get("employee_id");
  const siteId = searchParams.get("site_id");

  const assignments = await prisma.shiftAssignment.findMany({
    where: {
      clients_id: cid,
      ...(dateFrom || dateTo ? {
        scheduled_start: {
          ...(dateFrom ? { gte: new Date(dateFrom + "T00:00:00") } : {}),
          ...(dateTo ? { lte: new Date(dateTo + "T23:59:59") } : {}),
        }
      } : {}),
      ...(employeeId ? { emp_pos: { employee_id: Number(employeeId) } } : {}),
      ...(siteId ? { emp_pos: { position: { sites_id: Number(siteId) } } } : {}),
    },
    include: {
      emp_pos: {
        include: {
          employee: { select: { employee_id: true, employee_fname: true, employee_lname: true, employee_phone: true } },
          position: { include: { site: { select: { site_id: true, site_name: true } } } },
        },
      },
      shift: { select: { shift_name: true, shift_start: true, shift_end: true, shift_duration_minutes: true, shift_break_minutes: true } },
      attendance: { select: { atte_id: true, atten_status: true, atte_checkinAt: true, atte_checkoutAt: true, atten_workminutes: true, atten_late_minutes: true, atten_overtime_minutes: true } },
    },
    orderBy: { scheduled_start: "asc" },
  });

  return NextResponse.json({ assignments });
}

const AssignSchema = z.object({
  emppos_id: z.number().int(),
  shift_id: z.number().int(),
  scheduled_start: z.string(),
  scheduled_end: z.string(),
});

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const cid = auth.session.clientId!;
  const body = await req.json().catch(() => null);
  const parsed = AssignSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });

  // Verify emppos belongs to this client
  const empPos = await prisma.empPos.findFirst({
    where: { emppos_id: parsed.data.emppos_id, employee: { clients_id: cid } },
  });
  if (!empPos) return NextResponse.json({ error: "Employee position not found" }, { status: 404 });

  try {
    // Do NOT include work_date — MySQL generates it from scheduled_start
    const scheduledStart = new Date(parsed.data.scheduled_start);
    const assignment = await prisma.shiftAssignment.create({
      data: {
        emppos_id: parsed.data.emppos_id,
        clients_id: cid,
        shift_id: parsed.data.shift_id,
        scheduled_start: scheduledStart,
        scheduled_end: new Date(parsed.data.scheduled_end),
        work_date: scheduledStart,
      },
      include: {
        emp_pos: { include: { employee: true, position: { include: { site: true } } } },
        shift: true,
      },
    });
    return NextResponse.json({ ok: true, assignment }, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") return NextResponse.json({ error: "This employee already has a shift at this time" }, { status: 409 });
    throw e;
  }
}

export async function DELETE(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await prisma.shiftAssignment.delete({ where: { assignment_id: Number(id) } });
  return NextResponse.json({ ok: true });
}
