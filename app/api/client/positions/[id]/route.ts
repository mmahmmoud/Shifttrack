import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

const UpdateSchema = z.object({
  positions_name: z.string().min(1).optional(),
  positions_address: z.string().optional(),
  positions_long: z.number().optional(),
  positions_lat: z.number().optional(),
  positions_suspended: z.boolean().optional(),
  postions_notes: z.string().optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const position = await prisma.position.findFirst({
    where: { positions_id: Number(id), site: { clients_id: auth.session.clientId! } },
    include: {
      site: { select: { site_id: true, site_name: true } },
      emp_pos: {
        include: { employee: { select: { employee_id: true, employee_fname: true, employee_lname: true } } },
      },
      shifts: true,
      _count: { select: { emp_pos: true, shifts: true } },
    },
  });
  if (!position) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ position });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  // Verify ownership via site
  const existing = await prisma.position.findFirst({
    where: { positions_id: Number(id), site: { clients_id: auth.session.clientId! } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const position = await prisma.position.update({ where: { positions_id: Number(id) }, data: parsed.data });
  return NextResponse.json({ ok: true, position });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const existing = await prisma.position.findFirst({
    where: { positions_id: Number(id), site: { clients_id: auth.session.clientId! } },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.position.delete({ where: { positions_id: Number(id) } });
  return NextResponse.json({ ok: true });
}
