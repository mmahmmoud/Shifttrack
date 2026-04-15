import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

export async function GET() {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const cid = auth.session.clientId!;
  const sites = await prisma.site.findMany({
    where: { clients_id: cid },
    orderBy: { created_at: "desc" },
    include: { _count: { select: { positions: true } } },
  });
  return NextResponse.json({ sites });
}

const SiteSchema = z.object({
  site_name: z.string().min(1),
  site_address: z.string().optional(),
  site_country: z.string().optional(),
  site_city: z.string().optional(),
  site_phone: z.string().optional(),
  site_email: z.string().email().optional().or(z.literal("")),
  site_lat: z.number().optional(),
  site_long: z.number().optional(),
  site_radius: z.number().optional(),
  site_sdate: z.string().optional(),
  site_edate: z.string().optional(),
  site_break_paid: z.boolean().optional(),
  site_break_minutes: z.number().int().optional(),
  site_notes: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const parsed = SiteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  const d = parsed.data;
  const site = await prisma.site.create({
    data: {
      clients_id: auth.session.clientId!,
      site_name: d.site_name,
      site_address: d.site_address,
      site_country: d.site_country,
      site_city: d.site_city,
      site_phone: d.site_phone,
      site_email: d.site_email || null,
      site_lat: d.site_lat ?? 0,
      site_long: d.site_long ?? 0,
      site_radius: d.site_radius ? d.site_radius : 100,
      site_sdate: d.site_sdate ? new Date(d.site_sdate) : null,
      site_edate: d.site_edate ? new Date(d.site_edate) : null,
      site_break_paid: d.site_break_paid ?? true,
      site_break_minutes: d.site_break_minutes ?? 0,
      site_notes: d.site_notes,
    },
  });
  return NextResponse.json({ ok: true, site }, { status: 201 });
}
