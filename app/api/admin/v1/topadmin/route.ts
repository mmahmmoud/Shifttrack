import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { hashPassword, generatePassword } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const CreateSchema = z.object({
  topadmin_name: z.string().min(2),
  topadmin_username: z.string().min(3).regex(/^[a-z0-9_]+$/, "Lowercase letters, numbers, underscore only"),
  topadmin_email: z.string().email(),
  topadmin_mobile: z.string().min(7),
  password: z.string().min(8).optional(),
});

export async function GET() {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admins = await prisma.topadmin.findMany({
    where: { deleted_at: null },
    select: {
      topadmin_id: true,
      topadmin_name: true,
      topadmin_username: true,
      topadmin_email: true,
      topadmin_mobile: true,
      topadmin_suspended: true,
      created_at: true,
      updated_at: true,
    },
    orderBy: { created_at: "asc" },
  });
  return NextResponse.json({ admins });
}

export async function POST(req: Request) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;
  const plain = d.password || generatePassword(12);

  // Check uniqueness
  const existing = await prisma.topadmin.findFirst({
    where: {
      OR: [{ topadmin_username: d.topadmin_username }, { topadmin_email: d.topadmin_email }],
      deleted_at: null,
    },
  });
  if (existing) {
    const field = existing.topadmin_username === d.topadmin_username ? "username" : "email";
    return NextResponse.json({ error: `${field} already in use` }, { status: 409 });
  }

  const admin = await prisma.topadmin.create({
    data: {
      topadmin_name: d.topadmin_name,
      topadmin_username: d.topadmin_username,
      topadmin_email: d.topadmin_email,
      topadmin_mobile: d.topadmin_mobile,
      topadmin_password_hash: hashPassword(plain),
    },
  });

  await writeAuditLog(auth.session.userId, null, "insert", "topadmin", admin.topadmin_id, null, {
    topadmin_name: admin.topadmin_name,
    topadmin_username: admin.topadmin_username,
  });

  return NextResponse.json({
    ok: true,
    admin: {
      topadmin_id: admin.topadmin_id,
      topadmin_name: admin.topadmin_name,
      topadmin_username: admin.topadmin_username,
      topadmin_email: admin.topadmin_email,
    },
    credentials: { username: admin.topadmin_username, password: plain },
  }, { status: 201 });
}
