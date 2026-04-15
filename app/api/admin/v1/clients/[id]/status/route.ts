import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/apiAuth";
import { writeAuditLog } from "@/lib/audit";
import { z } from "zod";

const StatusSchema = z.object({
  status: z.enum(["active", "grace", "suspended", "archived"]),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

// Valid state transitions per spec
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  active:    ["grace", "suspended", "archived"],
  grace:     ["active", "suspended", "archived"],
  suspended: ["active", "archived"],
  archived:  [], // final state
};

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(["TOPADMIN"]);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const cid = Number(id);

  const client = await prisma.client.findFirst({ where: { clients_id: cid, deleted_at: null } });
  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = StatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { status, reason, notes } = parsed.data;
  const currentStatus = client.clients_status as string;

  // Validate transition
  if (!ALLOWED_TRANSITIONS[currentStatus]?.includes(status)) {
    return NextResponse.json({ error: `Cannot transition from ${currentStatus} to ${status}.` }, { status: 400 });
  }

  // Suspend requires reason
  if (status === "suspended" && !reason) {
    return NextResponse.json({ error: "Please select a reason for suspension." }, { status: 400 });
  }

  // Archive requires suspended first
  if (status === "archived" && currentStatus !== "suspended") {
    return NextResponse.json({ error: "Client must be suspended before archiving." }, { status: 400 });
  }

  const updateData: any = {
    clients_status: status,
    clients_suspended: status === "suspended",
  };

  // Set deleted_at on archive
  if (status === "archived") {
    updateData.deleted_at = new Date();
  }

  await prisma.client.update({ where: { clients_id: cid }, data: updateData });

  await writeAuditLog(
    auth.session.userId, cid, "update", "clients", cid,
    { clients_status: currentStatus, clients_suspended: client.clients_suspended },
    { clients_status: status, clients_suspended: updateData.clients_suspended, reason, notes }
  );

  return NextResponse.json({ ok: true, status, message: `Client ${status} successfully.` });
}
