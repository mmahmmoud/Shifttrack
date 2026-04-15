import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";

export async function GET() {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const features = await prisma.clientFeature.findMany({ orderBy: { cfeatures_id: "asc" } });
  return NextResponse.json({ features });
}
