import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { hashPassword, generatePassword } from "@/lib/auth";
import { Prisma } from "@prisma/client";
import { z } from "zod";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const cid = auth.session.clientId!;
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("q") || "";

  const employees = await prisma.employee.findMany({
    where: {
      clients_id: cid,
      deleted_at: null,
      ...(search ? {
        OR: [
          { employee_fname: { contains: search } },
          { employee_lname: { contains: search } },
          { employee_email: { contains: search } },
          { employee_un: { contains: search } },
        ],
      } : {}),
    },
    orderBy: { created_at: "desc" },
    include: {
      positions: {
        include: {
          position: { include: { site: { select: { site_name: true } } } },
        },
      },
    },
  });

  return NextResponse.json({ employees });
}

const CreateSchema = z.object({
  employee_fname: z.string().min(1),
  employee_lname: z.string().min(1),
  employee_gender: z.enum(["Male", "Female", "Other"]),
  employee_DOB: z.string(),
  employee_phone: z.string().min(6),
  employee_email: z.string().email(),
  employee_country: z.string().min(1),
  employee_city: z.string().min(1),
  employee_address: z.string().min(1),
  employee_un: z.string().min(3),
  employee_start_date: z.string(),
  employee_notes: z.string().optional(),
  password: z.string().min(6).optional(),
});

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const cid = auth.session.clientId!;
  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data", details: parsed.error.flatten() }, { status: 400 });

  const d = parsed.data;
  const plainPassword = d.password || generatePassword(10);

  const client = await prisma.client.findUnique({ where: { clients_id: cid }, select: { clients_max_users: true } });
  const current = await prisma.employee.count({ where: { clients_id: cid, deleted_at: null } });
  if (client && current >= client.clients_max_users) {
    return NextResponse.json({ error: "Max employees reached. Contact your administrator." }, { status: 403 });
  }

  const existing = await prisma.employee.findFirst({ where: { OR: [{ employee_un: d.employee_un }, { employee_email: d.employee_email }] } });
  if (existing) return NextResponse.json({ error: "Username or email already in use" }, { status: 409 });

  const employee = await prisma.employee.create({
    data: {
      clients_id: cid,
      employee_fname: d.employee_fname,
      employee_lname: d.employee_lname,
      employee_gender: d.employee_gender,
      employee_DOB: new Date(d.employee_DOB),
      employee_phone: d.employee_phone,
      employee_email: d.employee_email,
      employee_country: d.employee_country,
      employee_city: d.employee_city,
      employee_address: d.employee_address,
      employee_un: d.employee_un,
      employee_pass_hash: hashPassword(plainPassword),
      employee_photo: "",
      employee_start_date: new Date(d.employee_start_date),
      employee_notes: d.employee_notes || null,
    },
  });

  try {
    await prisma.auditLog.create({
      data: {
        useraccount_id: auth.session.userId,
        action_log: "insert",
        table_name_log: "employee",
        record_id: employee.employee_id,
        old_values: Prisma.JsonNull,
        new_values: {
          employee_fname: employee.employee_fname,
          employee_lname: employee.employee_lname,
          employee_un: employee.employee_un,
        } as Prisma.InputJsonValue,
      },
    });
  } catch { /* non-critical */ }

  return NextResponse.json({ ok: true, employee, credentials: { username: d.employee_un, password: plainPassword } }, { status: 201 });
}