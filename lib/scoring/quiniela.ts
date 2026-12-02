/**
 * Puntuación v2 (QuiniFut). Pura: se usa igual en el servidor (puntos
 * definitivos) y en el navegador (puntos provisionales en directo).
 * Solo cuenta el marcador a los 90' (+ añadido). Reglas fijas para toda la
 * app (decisión D1, docs/v2/PLAN.md).
 */

export type Mode = "marcador" | "solo_ganador";
export type Outcome = "H" | "D" | "A";
export type Score = { home: number; away: number };
export type Pick = Score | { outcome: Outcome };

export const POINTS = {
  exact: 5, // marcador exacto
  outcome_team: 3, // ganador/empate + goles de un equipo
  outcome: 2, // ganador/empate
  team: 1, // goles de un equipo, sin acertar ganador
  solo_correct: 1, // solo_ganador: L/E/V correcto
} as const;

export type Tier = keyof typeof POINTS;
export type Scored = { points: number; tier: Tier; exact: boolean };

export function outcomeOf({ home, away }: Score): Outcome {
  return home > away ? "H" : home < away ? "A" : "D";
}

/** Puntos de un pronóstico frente a un marcador. `null` = 0 puntos. */
export function scorePick(mode: Mode, pick: Pick, result: Score): Scored | null {
  const predicted = "outcome" in pick ? pick.outcome : outcomeOf(pick);
  const outcomeOk = predicted === outcomeOf(result);

  if (mode === "solo_ganador") {
    return outcomeOk ? { points: POINTS.solo_correct, tier: "solo_correct", exact: false } : null;
  }
  if ("outcome" in pick) return null; // pick de otro modo: no puntúa

  const exact = pick.home === result.home && pick.away === result.away;
  const oneTeam = !exact && (pick.home === result.home || pick.away === result.away);
  const tier: Tier | null = exact
    ? "exact"
    : outcomeOk && oneTeam
      ? "outcome_team"
      : outcomeOk
        ? "outcome"
        : oneTeam
          ? "team"
          : null;
  return tier ? { points: POINTS[tier], tier, exact } : null;
}

export type PredRow = { poolId: number; userId: string; mode: Mode; homeScore: number | null; awayScore: number | null; outcome: string | null };

/** Filas de ledger de un partido finalizado. Puro (testeado). */
export function ledgerRows(matchId: number, result: { home: number; away: number }, preds: PredRow[]) {
  return preds.flatMap((p) => {
    const pick =
      p.outcome != null
        ? { outcome: p.outcome as Outcome }
        : p.homeScore != null && p.awayScore != null
          ? { home: p.homeScore, away: p.awayScore }
          : null;
    const scored = pick && scorePick(p.mode, pick, result);
    return scored ? [{ poolId: p.poolId, userId: p.userId, matchId, points: scored.points, tier: scored.tier, exact: scored.exact }] : [];
  });
}
