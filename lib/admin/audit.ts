import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema";

export async function logAdminAction(args: {
  /** null = acción sin sesión de usuario (p. ej. MCP de operación). */
  adminId: string | null;
  action: string;
  payload?: unknown;
}) {
  await db.insert(auditLog).values({
    adminId: args.adminId,
    action: args.action,
    payloadJson: (args.payload ?? null) as unknown,
  });
}
