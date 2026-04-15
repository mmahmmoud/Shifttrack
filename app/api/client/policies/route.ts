import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

export async function GET() {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const policies = await prisma.clientPolicy.findMany({
    where: { clients_id: auth.session.clientId! },
    orderBy: { effective_from: "desc" },
  });
  return NextResponse.json({ policies });
}

const PolicySchema = z.object({
  policy_name: z.string().optional(),
  effective_from: z.string(),
  effective_to: z.string().optional(),
  late_grace_minutes: z.number().int().min(0).default(0),
  early_leave_grace_minutes: z.number().int().min(0).default(0),
  overtime_allowed: z.boolean().default(true),
  overtime_minimum_minutes: z.number().int().min(0).default(0),
  break_paid: z.boolean().default(true),
  break_minutes: z.number().int().min(0).default(0),
  auto_checkin_after_minutes: z.number().int().nullable().optional(),
  auto_checkout_after_minutes: z.number().int().nullable().optional(),
  missing_checkin_action: z.enum(["absent","auto_checkin","ignore"]).default("absent"),
  missing_checkout_action: z.enum(["auto_checkout","ignore","penalty"]).default("auto_checkout"),
});

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const parsed = PolicySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  const d = parsed.data;
  const policy = await prisma.clientPolicy.create({
    data: {
      clients_id: auth.session.clientId!,
      ...d,
      effective_from: new Date(d.effective_from),
      effective_to: d.effective_to ? new Date(d.effective_to) : null,
    },
  });
  return NextResponse.json({ ok: true, policy }, { status: 201 });
}
