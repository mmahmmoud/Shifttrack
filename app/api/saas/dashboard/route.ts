import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";

export async function GET() {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const [totalClients, activeClients, totalEmployees, totalSites, recentClients] = await Promise.all([
    prisma.client.count({ where: { deleted_at: null } }),
    prisma.client.count({ where: { clients_status: "active", clients_suspended: false, deleted_at: null } }),
    prisma.employee.count({ where: { deleted_at: null, employee_suspended: false } }),
    prisma.site.count({ where: { site_suspended: false } }),
    prisma.client.findMany({
      where: { deleted_at: null },
      orderBy: { created_at: "desc" },
      take: 10,
      select: {
        clients_id: true, clients_name: true, clients_company: true,
        clients_status: true, clients_email: true, clients_subscription_end_date: true,
        created_at: true,
        _count: { select: { employees: true, sites: true } },
      },
    }),
  ]);

  return NextResponse.json({ totalClients, activeClients, totalEmployees, totalSites, recentClients });
}
