import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireClientAuth } from "@/lib/apiAuth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await requireClientAuth(["CLIENT_ADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action") || "";
  const table = searchParams.get("table") || "";
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const perPage = 50;

  // Audit logs for this client's user accounts only
  const clientAccounts = await prisma.useraccount.findMany({
    where: { clients_id: auth.session.clientId!, deleted_at: null },
    select: { useraccount_id: true },
  });
  const accountIds = clientAccounts.map(a => a.useraccount_id);

  const where: Record<string, unknown> = {
    useraccount_id: { in: accountIds },
  };
  if (action) where.action_log = action;
  if (table) where.table_name_log = table;
  if (from || to) {
    where.created_at = {
      ...(from ? { gte: new Date(from + "T00:00:00") } : {}),
      ...(to ? { lte: new Date(to + "T23:59:59") } : {}),
    };
  }

  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { created_at: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
      include: {
        useraccount: { select: { useraccount_name: true, useraccount_un: true } },
      },
    }),
  ]);

  return NextResponse.json({
    logs,
    total,
    page,
    perPage,
    pages: Math.ceil(total / perPage),
  });
}
