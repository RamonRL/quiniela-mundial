/**
 * Chat de la quiniela. Solo miembros leen y escriben; el dueño/admins borran
 * (borrado suave). Solo servidor.
 */
import { and, asc, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { chatMessages, poolMembers } from "@/lib/db/schema-v2";

export const MAX_CHAT_LENGTH = 500;

async function membership(poolId: number, userId: string) {
  const [m] = await db
    .select({ role: poolMembers.role })
    .from(poolMembers)
    .where(and(eq(poolMembers.poolId, poolId), eq(poolMembers.userId, userId)));
  return m ?? null;
}

/** Últimos 50 mensajes, o los posteriores a `afterId` (polling incremental). */
export async function listMessages(poolId: number, userId: string, afterId = 0) {
  if (!(await membership(poolId, userId))) return null;
  const rows = await db
    .select({
      id: chatMessages.id,
      body: chatMessages.body,
      createdAt: chatMessages.createdAt,
      deleted: sql<boolean>`${chatMessages.deletedAt} is not null`,
      userId: chatMessages.userId,
      nickname: profiles.nickname,
      avatarUrl: profiles.avatarUrl,
    })
    .from(chatMessages)
    .innerJoin(profiles, eq(profiles.id, chatMessages.userId))
    .where(and(eq(chatMessages.poolId, poolId), afterId ? gt(chatMessages.id, afterId) : undefined))
    .orderBy(afterId ? asc(chatMessages.id) : desc(chatMessages.id))
    .limit(50);
  const ordered = afterId ? rows : rows.reverse();
  return ordered.map((m) => ({ ...m, body: m.deleted ? "" : m.body }));
}

export async function postMessage(poolId: number, userId: string, text: string): Promise<boolean> {
  const body = text.trim();
  if (!body || body.length > MAX_CHAT_LENGTH) return false;
  if (!(await membership(poolId, userId))) return false;
  await db.insert(chatMessages).values({ poolId, userId, body });
  return true;
}

export async function deleteMessage(poolId: number, userId: string, messageId: number): Promise<boolean> {
  const m = await membership(poolId, userId);
  if (!m) return false;
  // El autor puede borrar su mensaje; el dueño/admin, cualquiera.
  const own = m.role === "member" ? eq(chatMessages.userId, userId) : undefined;
  const r = await db
    .update(chatMessages)
    .set({ deletedAt: new Date(), deletedBy: userId })
    .where(and(eq(chatMessages.id, messageId), eq(chatMessages.poolId, poolId), isNull(chatMessages.deletedAt), own))
    .returning({ id: chatMessages.id });
  return r.length > 0;
}
