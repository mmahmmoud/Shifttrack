import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";

export async function GET() {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const countries = await prisma.country.findMany({
    include: { cities: { orderBy: { city_name: "asc" } } },
    orderBy: { country_name: "asc" },
  });
  return NextResponse.json({ countries });
}
