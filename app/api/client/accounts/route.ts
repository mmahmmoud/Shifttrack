import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { hashPassword, generatePassword } from "@/lib/auth";
import { z } from "zod";

export async function GET() {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const accounts = await prisma.useraccount.findMany({
    where: { clients_id: auth.session.clientId!, deleted_at: null },
    include: { role: { select: { role_name: true } } },
    orderBy: { created_at: "desc" },
  });
  return NextResponse.json({ accounts });
}

const AccountSchema = z.object({
  useraccount_name: z.string().min(2),
  useraccount_email: z.string().email(),
  useraccount_un: z.string().min(3),
  role_id: z.number().int(),
  password: z.string().min(6).optional(),
});

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const parsed = AccountSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  const d = parsed.data;
  const plain = d.password || generatePassword(10);
  const account = await prisma.useraccount.create({
    data: {
      clients_id: auth.session.clientId!,
      role_id: d.role_id,
      useraccount_name: d.useraccount_name,
      useraccount_email: d.useraccount_email,
      useraccount_un: d.useraccount_un,
      useraccount_pass_hash: hashPassword(plain),
    },
  });
  return NextResponse.json({ ok: true, account, credentials: { username: d.useraccount_un, password: plain } }, { status: 201 });
}
