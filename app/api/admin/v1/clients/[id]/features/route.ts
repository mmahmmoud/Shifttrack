import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { writeAuditLog } from "@/lib/audit";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const cid = Number(id);

  const [allFeatures, assignments] = await Promise.all([
    prisma.clientFeature.findMany({ orderBy: { cfeatures_id: "asc" } }),
    prisma.clientFeatureAssignment.findMany({ where: { clients_id: cid } }),
  ]);

  const enabledIds = new Set(assignments.map(a => a.cfeatures_id));
  const features = allFeatures.map(f => ({ ...f, enabled: enabledIds.has(f.cfeatures_id) }));

  return NextResponse.json({ features });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const cid = Number(id);
  const { feature_ids } = await req.json().catch(() => ({ feature_ids: [] }));

  if (!Array.isArray(feature_ids)) {
    return NextResponse.json({ error: "feature_ids must be an array" }, { status: 400 });
  }

  const current = await prisma.clientFeatureAssignment.findMany({ where: { clients_id: cid } });
  const currentIds = new Set(current.map(c => c.cfeatures_id));
  const newIds = new Set(feature_ids.map(Number));

  const toAdd = [...newIds].filter(id => !currentIds.has(id));
  const toRemove = [...currentIds].filter(id => !newIds.has(id));

  await prisma.$transaction([
    ...(toAdd.length > 0 ? [prisma.clientFeatureAssignment.createMany({
      data: toAdd.map(fid => ({ clients_id: cid, cfeatures_id: fid })),
    })] : []),
    ...(toRemove.length > 0 ? [prisma.clientFeatureAssignment.deleteMany({
      where: { clients_id: cid, cfeatures_id: { in: toRemove } },
    })] : []),
  ]);

  // Log each change separately
  for (const fid of toAdd) {
    await writeAuditLog(auth.session.userId, cid, "insert", "client_feature_assignments", cid, null, { cfeatures_id: fid, action: "feature_added" });
  }
  for (const fid of toRemove) {
    await writeAuditLog(auth.session.userId, cid, "delete", "client_feature_assignments", cid, { cfeatures_id: fid, action: "feature_removed" }, null);
  }

  return NextResponse.json({ ok: true, added: toAdd.length, removed: toRemove.length });
}
