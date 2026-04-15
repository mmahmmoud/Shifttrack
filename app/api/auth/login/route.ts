import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import { signToken } from "@/lib/jwt";

const cookieName = process.env.COOKIE_NAME || "st_session";

function isHttps(req: Request) {
  const proto = req.headers.get("x-forwarded-proto");
  return proto ? proto.split(",")[0].trim() === "https" : false;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const { username, password } = body || {};
  if (!username || !password) {
    return NextResponse.json({ error: "Missing credentials" }, { status: 400 });
  }

  const un = String(username).trim().toLowerCase();

  // 1. Try topadmin
  const topadmin = await prisma.topadmin.findFirst({
    where: { topadmin_username: un, topadmin_suspended: false, deleted_at: null },
  });
  if (topadmin) {
    const ok = await verifyPassword(password, topadmin.topadmin_password_hash);
    if (!ok) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

    const token = await signToken({
      userId: topadmin.topadmin_id,
      clientId: null,
      roleId: null,
      role: "TOPADMIN",
      username: topadmin.topadmin_username,
    });

    const res = NextResponse.json({ ok: true, redirect: "/saas/dashboard" });
    res.cookies.set(cookieName, token, {
      httpOnly: true, secure: isHttps(req), sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  // 2. Try useraccount (client admin/staff)
  const account = await prisma.useraccount.findFirst({
    where: { useraccount_un: un, deleted_at: null },
    include: { client: { select: { clients_id: true, clients_suspended: true, clients_status: true } }, role: true },
  });
  if (account) {
    if (account.client.clients_suspended || account.client.clients_status === "suspended") {
      return NextResponse.json({ error: "Account suspended" }, { status: 403 });
    }
    const ok = await verifyPassword(password, account.useraccount_pass_hash);
    if (!ok) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

    // Determine role label from role name
    const roleName = account.role.role_name.toUpperCase();
    const role = roleName.includes("ADMIN") ? "CLIENT_ADMIN" : "CLIENT_STAFF";

    const token = await signToken({
      userId: account.useraccount_id,
      clientId: account.clients_id,
      roleId: account.role_id,
      role,
      username: account.useraccount_un,
    });

    const res = NextResponse.json({ ok: true, redirect: "/dashboard" });
    res.cookies.set(cookieName, token, {
      httpOnly: true, secure: isHttps(req), sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  // 3. Try employee
  const employee = await prisma.employee.findFirst({
    where: { employee_un: un, employee_suspended: false, deleted_at: null },
    select: { employee_id: true, clients_id: true, employee_pass_hash: true, employee_un: true },
  });
  if (employee) {
    const ok = await verifyPassword(password, employee.employee_pass_hash);
    if (!ok) return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });

    const token = await signToken({
      userId: employee.employee_id,
      clientId: employee.clients_id,
      roleId: null,
      role: "EMPLOYEE",
      username: employee.employee_un,
    });

    const res = NextResponse.json({ ok: true, redirect: "/employee" });
    res.cookies.set(cookieName, token, {
      httpOnly: true, secure: isHttps(req), sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  }

  return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
}
