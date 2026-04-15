import { cookies } from "next/headers";
import { jwtVerify } from "jose";

export type SessionRole = "TOPADMIN" | "CLIENT_ADMIN" | "CLIENT_STAFF" | "EMPLOYEE";

export type SessionPayload = {
  userId: number;       // useraccount_id or topadmin_id or employee_id
  clientId: number | null; // clients_id (null for topadmin)
  roleId: number | null;   // role_id from roles table (null for topadmin/employee)
  role: SessionRole;
  username: string;
};

const cookieName = process.env.COOKIE_NAME || "st_session";

function getSecret() {
  return new TextEncoder().encode(process.env.JWT_SECRET || "dev_secret");
}

export async function getSession(): Promise<SessionPayload | null> {
  try {
    const store = await cookies();
    const token = store.get(cookieName)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"] });

    const userId = typeof payload.userId === "number" ? payload.userId : 0;
    const role = typeof payload.role === "string" ? (payload.role as SessionRole) : null;
    const clientId = typeof payload.clientId === "number" ? payload.clientId : null;
    const roleId = typeof payload.roleId === "number" ? payload.roleId : null;
    const username = typeof payload.username === "string" ? payload.username : "";

    if (!userId || !role) return null;
    return { userId, clientId, roleId, role, username };
  } catch {
    return null;
  }
}
