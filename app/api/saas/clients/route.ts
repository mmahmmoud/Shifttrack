import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { z } from "zod";

export async function GET(req: Request) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("q") || "";

  const clients = await prisma.client.findMany({
    where: {
      deleted_at: null,
      ...(search ? {
        OR: [
          { clients_name: { contains: search } },
          { clients_company: { contains: search } },
          { clients_email: { contains: search } },
        ],
      } : {}),
    },
    orderBy: { created_at: "desc" },
    include: {
      servicetype: { select: { servicetype_name: true } },
      city: { select: { city_name: true, country: { select: { country_name: true } } } },
      _count: { select: { employees: true, sites: true, user_accounts: true } },
    },
  });

  return NextResponse.json({ clients });
}

const CreateClientSchema = z.object({
  clients_name: z.string().min(2),
  clients_company: z.string().min(2),
  clients_email: z.string().email(),
  clients_mobile: z.string().min(6),
  clients_address: z.string().min(3),
  clients_max_users: z.number().int().min(1).default(10),
  servicetype_id: z.number().int().min(1),
  city_id: z.number().int().min(1),
  clients_timezone: z.string().optional(),
  clients_subscription_end_date: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = CreateClientSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const d = parsed.data;
  const client = await prisma.client.create({
    data: {
      ...d,
      clients_subscription_end_date: d.clients_subscription_end_date ? new Date(d.clients_subscription_end_date) : null,
    },
  });

  return NextResponse.json({ ok: true, client }, { status: 201 });
}
