import { NextResponse } from "next/server";
const cookieName = process.env.COOKIE_NAME || "st_session";
export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(cookieName, "", { maxAge: 0, path: "/" });
  return res;
}
