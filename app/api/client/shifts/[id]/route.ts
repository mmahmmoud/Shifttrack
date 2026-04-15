import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

const UpdateSchema = z.object({
  shift_name: z.string().optional(),
  shift_start: z.string().optional(),
  shift_end: z.string().optional(),
  shift_duration_minutes: z.number().int().min(1).optional(),
  shift_break_minutes: z.number().int().min(0).optional(),
  shift_late_permission: z.number().int().min(0).optional(),
  shift_notes: z.string().optional(),
});

function timeToDate(t: string) {
  return new Date(`1970-01-01T${t}Z`);
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const shift = await prisma.shift.findFirst({
    where: { shift_id: Number(id), position: { site: { clients_id: auth.session.clientId! } } },
    include: { position: { include: { site: { select: { site_id: true, site_name: true } } } } },
  });
  if (!shift) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ shift });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const existing = await prisma.shift.findFirst({
    where: { shift_id: Number(id), position: { site: { clients_id: auth.session.clientId! } } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { shift_start, shift_end, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };
  if (shift_start) data.shift_start = timeToDate(shift_start);
  if (shift_end) data.shift_end = timeToDate(shift_end);

  const shift = await prisma.shift.update({ where: { shift_id: Number(id) }, data });
  return NextResponse.json({ ok: true, shift });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const existing = await prisma.shift.findFirst({
    where: { shift_id: Number(id), position: { site: { clients_id: auth.session.clientId! } } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.shift.delete({ where: { shift_id: Number(id) } });
  return NextResponse.json({ ok: true });
}
