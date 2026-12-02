/**
 * Entitlements v2 (ADR-004): el tier de una quiniela se activa igual venga de
 * Paddle, App Store, Play Store o factura. Escritura idempotente por
 * (source, external_id).
 */
import { db } from "@/lib/db";
import { entitlements } from "@/lib/db/schema-v2";
import { notifyV2After } from "@/lib/telegram/events";
import { entitlementFromTxn, type PaddleTxn, type Tier } from "./rules";

export type { PaddleTxn };

/** Id de precio de Paddle por tier (env por entorno: sandbox en previews, live en producción). */
export function paddlePriceForTier(tier: Tier): string | null {
  const key = `PADDLE_PRICE_V2_${tier.replace("-", "_").toUpperCase()}`;
  return process.env[key] ?? null;
}

/** Aplica la transacción (idempotente). Devuelve true si concede algo. */
export async function applyPaddleTxn(txn: PaddleTxn): Promise<boolean> {
  const row = entitlementFromTxn(txn);
  if (!row) return false;
  const inserted = await db
    .insert(entitlements)
    .values({ poolId: row.poolId, userId: row.userId, tier: row.tier, source: "paddle", externalId: row.externalId })
    .onConflictDoNothing({ target: [entitlements.source, entitlements.externalId] })
    .returning({ id: entitlements.id });
  if (inserted.length) notifyV2After("paddle.order", [`✅ <b>QuiniFut · ${row.tier} activado</b>`, `Quiniela #${row.poolId}`, `<code>${row.externalId}</code>`]);
  return true;
}
