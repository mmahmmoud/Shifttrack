import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { searchParams } = new URL(req.url);
  const site_id = searchParams.get("site_id");

  const positions = await prisma.position.findMany({
    where: {
      site: { clients_id: auth.session.clientId! },
      ...(site_id ? { sites_id: Number(site_id) } : {}),
    },
    include: {
      site: { select: { site_name: true } },
      _count: { select: { emp_pos: true, shifts: true } },
    },
    orderBy: { created_at: "desc" },
  });
  return NextResponse.json({ positions });
}

const PositionSchema = z.object({
  sites_id: z.number().int(),
  positions_name: z.string().min(1),
  positions_address: z.string().optional(),
  positions_long: z.number(),
  positions_lat: z.number(),
  postions_notes: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const parsed = PositionSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  // Verify site belongs to client
  const site = await prisma.site.findFirst({ where: { site_id: parsed.data.sites_id, clients_id: auth.session.clientId! } });
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  const position = await prisma.position.create({ data: parsed.data });
  return NextResponse.json({ ok: true, position }, { status: 201 });
}
