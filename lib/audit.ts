import { prisma } from "./db";

export async function writeAuditLog(
  topadminId: number,
  clientsId: number | null,
  action: string,
  tableName: string,
  recordId: number,
  oldValues: object | null,
  newValues: object | null
) {
  try {
    await prisma.adminAuditLog.create({
      data: {
        topadmin_id: topadminId,
        action_log: action,
        table_name_log: tableName,
        record_id: recordId,
        old_values: oldValues as any,
        new_values: newValues as any,
      },
    });
  } catch (e) {
    console.error("Audit log write failed:", e);
  }
}
