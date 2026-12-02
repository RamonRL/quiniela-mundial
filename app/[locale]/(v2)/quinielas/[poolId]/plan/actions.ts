"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guards";
import { getPaddleClient } from "@/lib/paddle";
import { rateLimit } from "@/lib/ratelimit";
import { applyPaddleTxn, paddlePriceForTier, type PaddleTxn } from "@/lib/v2/entitlements";
import { getPoolForMember } from "@/lib/v2/pools";
import { TIER_MEMBER_LIMIT, type Tier } from "@/lib/v2/rules";

const UPGRADABLE: Tier[] = ["team-20", "team-50", "team-100", "team-250"];

/**
 * Crea la transacción EN EL SERVIDOR con la quiniela en custom_data: el
 * navegador solo recibe el id y no puede cambiar a qué quiniela se aplica.
 */
export async function startUpgradeAction(poolId: number, tier: Tier): Promise<{ txnId?: string; error?: string }> {
  const me = await requireUser();
  if (!(await rateLimit(`v2:upgrade:${me.id}`, 10, 600_000)).ok) return { error: "Demasiados intentos. Espera un momento." };
  const p = await getPoolForMember(me.id, poolId);
  if (!p || (p.role !== "owner" && p.role !== "admin")) return { error: "Solo quien administra la quiniela puede ampliarla." };
  const current = TIER_MEMBER_LIMIT[p.tier];
  if (!UPGRADABLE.includes(tier) || (current != null && TIER_MEMBER_LIMIT[tier]! <= current)) return { error: "Ese plan no amplía tu quiniela." };
  const priceId = paddlePriceForTier(tier);
  const paddle = getPaddleClient();
  if (!priceId || !paddle) return { error: "Los pagos no están disponibles ahora mismo." };
  const txn = await paddle.transactions.create({
    items: [{ priceId, quantity: 1 }],
    customData: { app: "quinifut-v2", poolId, userId: me.id },
  });
  return { txnId: txn.id };
}

/** Al cerrar el checkout: consulta la transacción a Paddle y aplica el plan (idempotente; el webhook hace lo mismo). */
export async function confirmUpgradeAction(poolId: number, txnId: string): Promise<{ ok: boolean }> {
  const me = await requireUser();
  const paddle = getPaddleClient();
  if (!paddle || !/^txn_[a-z0-9]+$/.test(txnId)) return { ok: false };
  const txn = await paddle.transactions.get(txnId);
  const cd = (txn.customData ?? {}) as { poolId?: unknown; userId?: unknown };
  if (Number(cd.poolId) !== poolId || cd.userId !== me.id) return { ok: false };
  const ok = await applyPaddleTxn(txn as unknown as PaddleTxn);
  revalidatePath(`/quinielas/${poolId}`);
  return { ok };
}
