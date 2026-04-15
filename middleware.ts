import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Middleware runs on every matched route.
 * Responsibilities:
 *   1. Add production security headers (CSP, HSTS, X-Frame, etc.)
 *   2. In-memory rate limiting on the login endpoint
 *   3. Block requests to cron endpoints from non-internal callers
 */

// ── Simple in-memory rate limiter ────────────────────────────────────────────
// Works per-instance (single container). For multi-replica deployments,
// replace with a Redis-backed counter (ioredis / Upstash).
const RATE_LIMIT_MAP = new Map<string, { count: number; resetAt: number }>();
const LOGIN_WINDOW_MS = 60_000;   // 1 minute window
const LOGIN_MAX_ATTEMPTS = 10;    // max 10 login attempts per IP per minute

function rateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = RATE_LIMIT_MAP.get(key);

  if (!entry || now > entry.resetAt) {
    RATE_LIMIT_MAP.set(key, { count: 1, resetAt: now + windowMs });
    return false; // not limited
  }

  entry.count++;
  if (entry.count > maxRequests) return true; // limited
  return false;
}

// Prune stale entries every ~5 minutes so the map doesn't grow unbounded
let lastPrune = Date.now();
function maybePrune() {
  const now = Date.now();
  if (now - lastPrune < 5 * 60_000) return;
  lastPrune = now;
  for (const [key, entry] of RATE_LIMIT_MAP) {
    if (now > entry.resetAt) RATE_LIMIT_MAP.delete(key);
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

// ── Security headers ──────────────────────────────────────────────────────────
const SECURITY_HEADERS: Record<string, string> = {
  "X-DNS-Prefetch-Control": "on",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(self), payment=()",
  // HSTS: 1 year, include subdomains — only in production
  ...(process.env.NODE_ENV === "production"
    ? { "Strict-Transport-Security": "max-age=31536000; includeSubDomains" }
    : {}),
};

function addSecurityHeaders(res: NextResponse): NextResponse {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(k, v);
  }
  return res;
}

// ── Middleware ────────────────────────────────────────────────────────────────
export function middleware(req: NextRequest) {
  maybePrune();
  const { pathname } = req.nextUrl;

  // 1. Block cron routes from external callers (no CRON_SECRET set = open dev mode)
  if (pathname.startsWith("/api/cron/")) {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
      const auth = req.headers.get("authorization");
      if (auth !== `Bearer ${cronSecret}`) {
        return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }
    }
  }

  // 2. Rate-limit the login endpoint
  if (pathname === "/api/auth/login" && req.method === "POST") {
    const ip = getClientIp(req);
    const limited = rateLimit(`login:${ip}`, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);
    if (limited) {
      return new NextResponse(
        JSON.stringify({ error: "Too many login attempts. Please wait a minute." }),
        { status: 429, headers: { "Content-Type": "application/json", "Retry-After": "60" } }
      );
    }
  }

  const res = NextResponse.next();
  return addSecurityHeaders(res);
}

export const config = {
  matcher: [
    // Apply to all API routes and page routes, but not to Next.js internals or static files
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp)).*)",
  ],
};
