import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const cid = Number(id);
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action") || "";
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const topadmin_id = searchParams.get("topadmin_id");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = 25;

  const where: any = {
    record_id: cid,
    table_name_log: { in: ["clients", "client_feature_assignments"] },
    ...(action ? { action_log: action } : {}),
    ...(from ? { created_at: { gte: new Date(from) } } : {}),
    ...(to ? { created_at: { ...(from ? { gte: new Date(from) } : {}), lte: new Date(to + "T23:59:59") } } : {}),
    ...(topadmin_id ? { topadmin_id: Number(topadmin_id) } : {}),
  };

  const [total, logs] = await Promise.all([
    prisma.adminAuditLog.count({ where }),
    prisma.adminAuditLog.findMany({
      where,
      orderBy: { created_at: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { topadmin: { select: { topadmin_name: true, topadmin_email: true } } },
    }),
  ]);

  return NextResponse.json({ logs, total, page, pages: Math.ceil(total / limit) });
}
