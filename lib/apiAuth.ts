import { getSession, SessionRole } from "./session";

type AuthResult =
  | { ok: true; session: NonNullable<Awaited<ReturnType<typeof getSession>>> }
  | { ok: false; error: string; status: number };

export async function requireAuth(allowedRoles: SessionRole[]): Promise<AuthResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Not authenticated", status: 401 };
  if (!allowedRoles.includes(session.role)) {
    return { ok: false, error: "Forbidden", status: 403 };
  }
  return { ok: true, session };
}

export async function requireClientAuth(allowedRoles: SessionRole[]): Promise<AuthResult> {
  const result = await requireAuth(allowedRoles);
  if (!result.ok) return result;
  if (!result.session.clientId) {
    return { ok: false, error: "No client context", status: 400 };
  }
  return result;
}
