import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

// Slugify company name to slogin
function toSlogin(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
}

// ─── GET: paginated client list with filters ───
export async function GET(req: Request) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const status = searchParams.get("status") || ""; // empty = all except archived
  const servicetype_id = searchParams.get("servicetype_id");
  const city_id = searchParams.get("city_id");
  const sort = searchParams.get("sort") || "created_at";
  const order = searchParams.get("order") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || 25)));

  const allowedSorts: Record<string, any> = {
    created_at: { created_at: order },
    clients_company: { clients_company: order },
    clients_status: { clients_status: order },
    clients_subscription_end_date: { clients_subscription_end_date: order },
    clients_max_users: { clients_max_users: order },
  };
  const orderBy = allowedSorts[sort] || { created_at: "desc" };

  // Status filter: default excludes archived
  const statusFilter =
    status === "archived" ? { clients_status: "archived" as const } :
    status ? { clients_status: status as any } :
    { clients_status: { not: "archived" as const } };

  const where: any = {
    deleted_at: null,
    ...statusFilter,
    ...(q ? {
      OR: [
        { clients_name: { contains: q } },
        { clients_company: { contains: q } },
        { clients_email: { contains: q } },
      ],
    } : {}),
    ...(servicetype_id ? { servicetype_id: Number(servicetype_id) } : {}),
    ...(city_id ? { city_id: Number(city_id) } : {}),
  };

  const [total, clients] = await Promise.all([
    prisma.client.count({ where }),
    prisma.client.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        servicetype: { select: { servicetype_name: true } },
        city: { select: { city_name: true, country: { select: { country_name: true } } } },
        _count: { select: { employees: true, user_accounts: { where: { deleted_at: null } }, sites: true } },
      },
    }),
  ]);

  return NextResponse.json({
    clients, total, page, limit,
    pages: Math.ceil(total / limit),
  });
}

// ─── POST: create client ───
const CreateClientSchema = z.object({
  clients_company: z.string().min(1).max(255),
  clients_name: z.string().min(1).max(255),
  clients_email: z.string().email().max(255),
  clients_mobile: z.string().min(7).max(50),
  clients_tel: z.string().max(50).optional().nullable(),
  clients_address: z.string().min(1).max(255),
  clients_slogin: z.string().regex(/^[a-z0-9-]*$/).max(50).optional().nullable(),
  clients_logo: z.string().optional().nullable(),
  servicetype_id: z.number().int().min(1),
  city_id: z.number().int().min(1),
  clients_timezone: z.string().min(1),
  clients_max_users: z.number().int().min(1),
  clients_subscription_end_date: z.string(),
  clients_data_delete_after: z.string().optional().nullable(),
  clients_status: z.enum(["active", "suspended"]).default("active"),
  feature_ids: z.array(z.number().int()).optional().default([]),
});

export async function POST(req: Request) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = CreateClientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const d = parsed.data;

  // Check email uniqueness
  const emailExists = await prisma.client.findFirst({ where: { clients_email: d.clients_email, deleted_at: null } });
  if (emailExists) return NextResponse.json({ error: "This email is already registered to another client." }, { status: 409 });

  // Generate or validate slogin
  let slogin = d.clients_slogin?.trim() || toSlogin(d.clients_company);
  if (!slogin) slogin = `client-${Date.now()}`;
  const sloginExists = await prisma.client.findFirst({ where: { clients_slogin: slogin, deleted_at: null } });
  if (sloginExists) return NextResponse.json({ error: "This subdomain is already taken. Try another." }, { status: 409 });

  // Validate subscription end date is in future
  const endDate = new Date(d.clients_subscription_end_date);
  if (endDate <= new Date()) return NextResponse.json({ error: "Subscription end date must be in the future." }, { status: 400 });

  // Validate city belongs to a real country
  const city = await prisma.city.findUnique({ where: { city_id: d.city_id } });
  if (!city) return NextResponse.json({ error: "Please select a valid city." }, { status: 400 });

  const client = await prisma.client.create({
    data: {
      clients_company: d.clients_company,
      clients_name: d.clients_name,
      clients_email: d.clients_email,
      clients_mobile: d.clients_mobile,
      clients_tel: d.clients_tel || null,
      clients_address: d.clients_address,
      clients_slogin: slogin,
      clients_logo: d.clients_logo || null,
      servicetype_id: d.servicetype_id,
      city_id: d.city_id,
      clients_timezone: d.clients_timezone,
      clients_max_users: d.clients_max_users,
      clients_subscription_end_date: endDate,
      clients_data_delete_after: d.clients_data_delete_after ? new Date(d.clients_data_delete_after) : null,
      clients_status: d.clients_status as any,
      clients_suspended: d.clients_status === "suspended",
    },
  });

  // Create feature assignments
  if (d.feature_ids.length > 0) {
    await prisma.clientFeatureAssignment.createMany({
      data: d.feature_ids.map(fid => ({ clients_id: client.clients_id, cfeatures_id: fid })),
    });
  }

  // Write audit log
  await writeAuditLog(auth.session.userId, null, "insert", "clients", client.clients_id, null, client);

  return NextResponse.json({ ok: true, client }, { status: 201 });
}
