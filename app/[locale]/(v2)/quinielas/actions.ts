"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/guards";
import { rateLimit } from "@/lib/ratelimit";
import { escapeHTML } from "@/lib/telegram/notify";
import { notifyV2After } from "@/lib/telegram/events";
import { createPool, joinPool, type PoolError } from "@/lib/v2/pools";
import { myPicks, savePicks } from "@/lib/v2/predictions";
import type { PickInput } from "@/lib/v2/rules";

export type ActionState = { error?: string; message?: string };

const ERRORS: Record<PoolError | "rate_limited", string> = {
  invalid_name: "El nombre debe tener entre 3 y 60 caracteres.",
  money_or_prize: "QuiniFut no permite premios ni dinero en las quinielas. Cambia el nombre.",
  season_closed: "Ese torneo ya no admite quinielas nuevas.",
  not_found: "No encontramos ninguna quiniela con ese código.",
  full: "La quiniela está llena. Pide a quien la creó que amplíe el plan.",
  rate_limited: "Demasiados intentos. Espera un momento.",
};

export async function createPoolAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireUser();
  if (!(await rateLimit(`v2:create:${me.id}`, 10, 3600_000)).ok) return { error: ERRORS.rate_limited };
  const mode = form.get("mode") === "solo_ganador" ? "solo_ganador" : "marcador";
  const deadlineMode = form.get("deadlineMode") === "per_round" ? "per_round" : "per_match";
  const r = await createPool(me.id, {
    name: String(form.get("name") ?? ""),
    seasonId: Number(form.get("seasonId")),
    mode,
    deadlineMode,
  });
  if (!r.ok) return { error: ERRORS[r.error] };
  notifyV2After("league.new", [
    "🏆 <b>QuiniFut · quiniela nueva</b>",
    `<b>${escapeHTML(String(form.get("name")).trim())}</b> · #${r.poolId} · ${mode}`,
    `👤 <code>${escapeHTML(me.email ?? me.id)}</code>`,
  ]);
  redirect(`/quinielas/${r.poolId}?bienvenida=creada`);
}

export async function joinPoolAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireUser();
  // Limita la fuerza bruta de códigos.
  if (!(await rateLimit(`v2:join:${me.id}`, 20, 3600_000)).ok) return { error: ERRORS.rate_limited };
  const r = await joinPool(me.id, String(form.get("code") ?? ""));
  if (!r.ok) return { error: ERRORS[r.error] };
  redirect(`/quinielas/${r.poolId}?bienvenida=1`);
}

export async function savePicksAction(poolId: number, picks: PickInput[]): Promise<ActionState> {
  const me = await requireUser();
  if (!(await rateLimit(`v2:picks:${me.id}`, 60, 60_000)).ok) return { error: ERRORS.rate_limited };
  const r = await savePicks(poolId, me.id, picks.slice(0, 50));
  revalidatePath(`/quinielas/${poolId}`);
  if (r.saved === 0 && r.rejected > 0) return { error: "Esos partidos ya están cerrados." };
  return { message: r.rejected ? `Guardados ${r.saved}. ${r.rejected} ya estaban cerrados.` : `Guardados ${r.saved} pronósticos.` };
}

/** Copia mis pronósticos de otra quiniela (mismo modo) a esta; solo partidos abiertos y sin pronóstico aquí. */
export async function importPicksAction(poolId: number, fromPoolId: number, matchIds: number[]): Promise<ActionState> {
  const me = await requireUser();
  if (!(await rateLimit(`v2:picks:${me.id}`, 60, 60_000)).ok) return { error: ERRORS.rate_limited };
  const [src, mine] = await Promise.all([myPicks(fromPoolId, me.id, matchIds.slice(0, 50)), myPicks(poolId, me.id, matchIds.slice(0, 50))]);
  const have = new Set(mine.map((p) => p.matchId));
  const picks = src
    .filter((p) => !have.has(p.matchId))
    .map((p) => (p.outcome ? { matchId: p.matchId, outcome: p.outcome as "H" | "D" | "A" } : { matchId: p.matchId, home: p.homeScore ?? 0, away: p.awayScore ?? 0 }));
  if (!picks.length) return { error: "No hay pronósticos que copiar." };
  const r = await savePicks(poolId, me.id, picks);
  revalidatePath(`/quinielas/${poolId}`);
  return r.saved ? { message: `Copiados ${r.saved} pronósticos.` } : { error: "Esos partidos ya están cerrados." };
}
