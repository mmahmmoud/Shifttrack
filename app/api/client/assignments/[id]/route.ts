import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const assignment = await prisma.shiftAssignment.findFirst({
    where: { assignment_id: Number(id), clients_id: auth.session.clientId! },
    include: {
      emp_pos: {
        include: {
          employee: { select: { employee_id: true, employee_fname: true, employee_lname: true } },
          position: { include: { site: { select: { site_id: true, site_name: true } } } },
        },
      },
      shift: true,
      attendance: true,
    },
  });
  if (!assignment) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ assignment });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const existing = await prisma.shiftAssignment.findFirst({
    where: { assignment_id: Number(id), clients_id: auth.session.clientId! },
    include: { attendance: true },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.attendance) {
    return NextResponse.json({ error: "Cannot modify assignment with existing attendance" }, { status: 409 });
  }

  const data: Record<string, unknown> = {};
  if (body.scheduled_start) data.scheduled_start = new Date(body.scheduled_start);
  if (body.scheduled_end) data.scheduled_end = new Date(body.scheduled_end);
  if (body.shift_id) data.shift_id = Number(body.shift_id);

  const assignment = await prisma.shiftAssignment.update({ where: { assignment_id: Number(id) }, data });
  return NextResponse.json({ ok: true, assignment });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const existing = await prisma.shiftAssignment.findFirst({
    where: { assignment_id: Number(id), clients_id: auth.session.clientId! },
    include: { attendance: { select: { atte_id: true } } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.attendance) {
    return NextResponse.json({ error: "Cannot delete assignment with attendance records" }, { status: 409 });
  }
  await prisma.shiftAssignment.delete({ where: { assignment_id: Number(id) } });
  return NextResponse.json({ ok: true });
}
