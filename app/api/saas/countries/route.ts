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

export async function POST(req: Request) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { country_name, city_name } = await req.json().catch(() => ({}));
  if (city_name && country_name) {
    // Add city to existing or new country
    let country = await prisma.country.findFirst({ where: { country_name } });
    if (!country) country = await prisma.country.create({ data: { country_name } });
    const city = await prisma.city.create({ data: { country_id: country.country_id, city_name } });
    return NextResponse.json({ ok: true, country, city });
  }
  if (country_name) {
    const country = await prisma.country.create({ data: { country_name } });
    return NextResponse.json({ ok: true, country });
  }
  return NextResponse.json({ error: "country_name required" }, { status: 400 });
}
