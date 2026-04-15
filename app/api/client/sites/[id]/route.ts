import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const site = await prisma.site.findFirst({
    where: { site_id: Number(id), clients_id: auth.session.clientId! },
    include: { positions: { include: { _count: { select: { emp_pos: true } } } } },
  });
  if (!site) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ site });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const allowed = ["site_name","site_address","site_phone","site_email","site_country","site_city","site_lat","site_long","site_radius","site_suspended","site_break_paid","site_break_minutes","site_notes"];
  const data: Record<string,unknown> = {};
  for (const k of allowed) if (k in body) data[k] = body[k];
  const site = await prisma.site.update({ where: { site_id: Number(id) }, data });
  return NextResponse.json({ ok: true, site });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  await prisma.site.delete({ where: { site_id: Number(id) } });
  return NextResponse.json({ ok: true });
}
