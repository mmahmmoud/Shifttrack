import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";
import { z } from "zod";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN", "CLIENT_STAFF"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { searchParams } = new URL(req.url);
  const position_id = searchParams.get("position_id");

  const shifts = await prisma.shift.findMany({
    where: {
      position: { site: { clients_id: auth.session.clientId! } },
      ...(position_id ? { positions_id: Number(position_id) } : {}),
    },
    include: { position: { include: { site: { select: { site_name: true } } } } },
    orderBy: { created_at: "desc" },
  });
  return NextResponse.json({ shifts });
}

const ShiftSchema = z.object({
  positions_id: z.number().int(),
  shift_name: z.string().optional(),
  shift_start: z.string(), // "HH:MM:SS"
  shift_end: z.string(),
  shift_duration_minutes: z.number().int().min(1),
  shift_break_minutes: z.number().int().min(0).default(0),
  shift_late_permission: z.number().int().min(0).default(0),
  shift_notes: z.string().optional(),
});

function timeToDate(t: string) {
  // Store as 1970-01-01 HH:MM:SS
  return new Date(`1970-01-01T${t}Z`);
}

export async function POST(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await req.json().catch(() => null);
  const parsed = ShiftSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid data" }, { status: 400 });

  const pos = await prisma.position.findFirst({ where: { positions_id: parsed.data.positions_id, site: { clients_id: auth.session.clientId! } } });
  if (!pos) return NextResponse.json({ error: "Position not found" }, { status: 404 });

  const { shift_start, shift_end, ...rest } = parsed.data;
  const shift = await prisma.shift.create({
    data: { ...rest, shift_start: timeToDate(shift_start), shift_end: timeToDate(shift_end) },
  });
  return NextResponse.json({ ok: true, shift }, { status: 201 });
}
