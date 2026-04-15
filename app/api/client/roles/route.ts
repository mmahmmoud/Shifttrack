import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";

export async function GET() {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const roles = await prisma.role.findMany({
    where: { clients_id: auth.session.clientId! },
    include: { permissions: { include: { permission: true } }, _count: { select: { user_accounts: true } } },
  });
  return NextResponse.json({ roles });
}

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { role_name } = await req.json().catch(() => ({}));
  if (!role_name) return NextResponse.json({ error: "role_name required" }, { status: 400 });
  const role = await prisma.role.create({ data: { clients_id: auth.session.clientId!, role_name } });
  return NextResponse.json({ ok: true, role }, { status: 201 });
}
