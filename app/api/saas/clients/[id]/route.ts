import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const client = await prisma.client.findFirst({
    where: { clients_id: Number(id), deleted_at: null },
    include: {
      servicetype: true,
      city: { include: { country: true } },
      policies: { orderBy: { effective_from: "desc" }, take: 1 },
      _count: { select: { employees: true, sites: true, user_accounts: true } },
    },
  });

  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ client });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const client = await prisma.client.update({
    where: { clients_id: Number(id) },
    data: {
      ...(body.clients_status ? { clients_status: body.clients_status } : {}),
      ...(typeof body.clients_suspended === "boolean" ? { clients_suspended: body.clients_suspended } : {}),
      ...(body.clients_max_users ? { clients_max_users: Number(body.clients_max_users) } : {}),
    },
  });

  return NextResponse.json({ ok: true, client });
}
