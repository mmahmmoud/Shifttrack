import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

// ─── GET: full client detail ───
export async function GET(_req: Request, { params }: Params) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const client = await prisma.client.findFirst({
    where: { clients_id: Number(id), deleted_at: null },
    include: {
      servicetype: true,
      city: { include: { country: true } },
      feature_assignments: { include: { feature: true } },
      policies: { orderBy: { effective_from: "desc" }, take: 1 },
      _count: {
        select: {
          employees: { where: { deleted_at: null, employee_suspended: false } },
          user_accounts: { where: { deleted_at: null } },
          sites: true,
        },
      },
    },
  });

  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  return NextResponse.json({ client });
}

// ─── PUT: update all client fields ───
const UpdateSchema = z.object({
  clients_company: z.string().min(1).max(255).optional(),
  clients_name: z.string().min(1).max(255).optional(),
  clients_email: z.string().email().optional(),
  clients_mobile: z.string().min(7).optional(),
  clients_tel: z.string().optional().nullable(),
  clients_address: z.string().min(1).optional(),
  clients_slogin: z.string().regex(/^[a-z0-9-]*$/).optional().nullable(),
  clients_logo: z.string().optional().nullable(),
  servicetype_id: z.number().int().optional(),
  city_id: z.number().int().optional(),
  clients_timezone: z.string().optional(),
  clients_max_users: z.number().int().min(1).optional(),
  clients_subscription_end_date: z.string().optional(),
  clients_data_delete_after: z.string().optional().nullable(),
});

export async function PUT(req: Request, { params }: Params) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const cid = Number(id);

  const current = await prisma.client.findFirst({ where: { clients_id: cid, deleted_at: null } });
  if (!current) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const d = parsed.data;

  // Validate max_users not below current active user count
  if (d.clients_max_users !== undefined) {
    const activeUsers = await prisma.useraccount.count({ where: { clients_id: cid, deleted_at: null } });
    if (d.clients_max_users < activeUsers) {
      return NextResponse.json({
        error: `Cannot reduce below current active users (${activeUsers}). Suspend some accounts first.`
      }, { status: 400 });
    }
  }

  // Check email uniqueness if changed
  if (d.clients_email && d.clients_email !== current.clients_email) {
    const emailExists = await prisma.client.findFirst({ where: { clients_email: d.clients_email, deleted_at: null, clients_id: { not: cid } } });
    if (emailExists) return NextResponse.json({ error: "This email is already registered to another client." }, { status: 409 });
  }

  // Check slogin uniqueness if changed
  if (d.clients_slogin && d.clients_slogin !== current.clients_slogin) {
    const sloginExists = await prisma.client.findFirst({ where: { clients_slogin: d.clients_slogin, deleted_at: null, clients_id: { not: cid } } });
    if (sloginExists) return NextResponse.json({ error: "This subdomain is already taken. Try another." }, { status: 409 });
  }

  const updateData: any = {};
  if (d.clients_company !== undefined) updateData.clients_company = d.clients_company;
  if (d.clients_name !== undefined) updateData.clients_name = d.clients_name;
  if (d.clients_email !== undefined) updateData.clients_email = d.clients_email;
  if (d.clients_mobile !== undefined) updateData.clients_mobile = d.clients_mobile;
  if ("clients_tel" in d) updateData.clients_tel = d.clients_tel;
  if (d.clients_address !== undefined) updateData.clients_address = d.clients_address;
  if ("clients_slogin" in d) updateData.clients_slogin = d.clients_slogin;
  if ("clients_logo" in d) updateData.clients_logo = d.clients_logo;
  if (d.servicetype_id !== undefined) updateData.servicetype_id = d.servicetype_id;
  if (d.city_id !== undefined) updateData.city_id = d.city_id;
  if (d.clients_timezone !== undefined) updateData.clients_timezone = d.clients_timezone;
  if (d.clients_max_users !== undefined) updateData.clients_max_users = d.clients_max_users;
  if (d.clients_subscription_end_date) updateData.clients_subscription_end_date = new Date(d.clients_subscription_end_date);
  if ("clients_data_delete_after" in d) updateData.clients_data_delete_after = d.clients_data_delete_after ? new Date(d.clients_data_delete_after) : null;

  const updated = await prisma.client.update({ where: { clients_id: cid }, data: updateData });

  await writeAuditLog(auth.session.userId, cid, "update", "clients", cid, current, updated);

  return NextResponse.json({ ok: true, client: updated });
}

// ─── DELETE: soft delete (archive only) ───
export async function DELETE(_req: Request, { params }: Params) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const cid = Number(id);

  const client = await prisma.client.findFirst({ where: { clients_id: cid, deleted_at: null } });
  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  if (client.clients_status !== "archived") {
    return NextResponse.json({ error: "Only archived clients can be deleted." }, { status: 400 });
  }

  await prisma.client.update({ where: { clients_id: cid }, data: { deleted_at: new Date() } });
  await writeAuditLog(auth.session.userId, cid, "delete", "clients", cid, client, null);

  return NextResponse.json({ ok: true });
}
