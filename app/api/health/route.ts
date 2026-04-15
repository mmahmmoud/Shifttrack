import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const start = Date.now();

  try {
    // Lightweight DB ping — count is fast and uses index
    await prisma.$queryRaw`SELECT 1`;
    const dbMs = Date.now() - start;

    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      db: { status: "ok", latencyMs: dbMs },
      version: process.env.npm_package_version ?? "unknown",
      node: process.version,
    });
  } catch (err) {
    console.error("[health] DB ping failed:", err);
    return NextResponse.json(
      {
        status: "degraded",
        timestamp: new Date().toISOString(),
        db: { status: "error", error: "Database unreachable" },
      },
      { status: 503 }
    );
  }
}
