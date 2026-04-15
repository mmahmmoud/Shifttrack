import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { hashPassword, generatePassword } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const numId = Number(id);

  // Prevent self-suspension
  if (numId === auth.session.userId) {
    return NextResponse.json({ error: "Cannot modify your own account" }, { status: 400 });
  }

  const existing = await prisma.topadmin.findFirst({ where: { topadmin_id: numId, deleted_at: null } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  let credentials: { username: string; password: string } | undefined;

  if (body.topadmin_suspended !== undefined) data.topadmin_suspended = Boolean(body.topadmin_suspended);
  if (body.topadmin_name) data.topadmin_name = String(body.topadmin_name);
  if (body.topadmin_mobile) data.topadmin_mobile = String(body.topadmin_mobile);

  if (body.reset_password) {
    const plain = generatePassword(12);
    data.topadmin_password_hash = hashPassword(plain);
    credentials = { username: existing.topadmin_username, password: plain };
  }

  const updated = await prisma.topadmin.update({ where: { topadmin_id: numId }, data });

  await writeAuditLog(auth.session.userId, null, "update", "topadmin", numId, { topadmin_suspended: existing.topadmin_suspended }, { ...data, topadmin_password_hash: undefined });

  return NextResponse.json({ ok: true, admin: updated, ...(credentials ? { credentials } : {}) });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const numId = Number(id);

  if (numId === auth.session.userId) {
    return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 });
  }

  const existing = await prisma.topadmin.findFirst({ where: { topadmin_id: numId, deleted_at: null } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.topadmin.update({ where: { topadmin_id: numId }, data: { deleted_at: new Date() } });
  await writeAuditLog(auth.session.userId, null, "delete", "topadmin", numId, { topadmin_username: existing.topadmin_username }, null);

  return NextResponse.json({ ok: true });
}
