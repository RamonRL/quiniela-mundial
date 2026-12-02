"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/guards";
import { logAdminAction } from "@/lib/admin/audit";
import { grantManualTier, releaseToAuto, setManualResult } from "@/lib/v2/admin";
import type { Tier } from "@/lib/v2/rules";

const TIERS: Tier[] = ["team-20", "team-50", "team-100", "team-250", "enterprise"];
const score = (v: FormDataEntryValue | null) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 30 ? n : null;
};

export async function manualResultAction(form: FormData) {
  const me = await requireAdmin();
  const matchId = Number(form.get("matchId"));
  const home = score(form.get("home"));
  const away = score(form.get("away"));
  if (!Number.isInteger(matchId) || home == null || away == null) return;
  const finished = form.get("finished") === "on";
  const r = await setManualResult(matchId, home, away, finished);
  await logAdminAction({ adminId: me.id, action: "v2.match.manual_result", payload: { matchId, home, away, finished, rescored: r } });
  revalidatePath("/admin/v2");
}

export async function releaseAction(form: FormData) {
  const me = await requireAdmin();
  const matchId = Number(form.get("matchId"));
  if (!Number.isInteger(matchId)) return;
  await releaseToAuto(matchId);
  await logAdminAction({ adminId: me.id, action: "v2.match.release_auto", payload: { matchId } });
  revalidatePath("/admin/v2");
}

export async function grantTierAction(form: FormData) {
  const me = await requireAdmin();
  const poolId = Number(form.get("poolId"));
  const tier = String(form.get("tier")) as Tier;
  const reference = String(form.get("reference") ?? "").trim();
  if (!Number.isInteger(poolId) || !TIERS.includes(tier) || reference.length < 3) return;
  await grantManualTier(poolId, tier, reference);
  await logAdminAction({ adminId: me.id, action: "v2.pool.grant_tier", payload: { poolId, tier, reference } });
  revalidatePath("/admin/v2");
}
