/**
 * Estadísticas de temporada y cruces de eliminatoria a partir del calendario
 * (puro, sin BD). Lo usan las páginas públicas de Liguilla y Estadísticas.
 */

export type SchedMatch = {
  id: number;
  status: string;
  kickoffAt: Date;
  roundSlug: string;
  roundName: string;
  leg: number | null;
  home: string | null;
  away: string | null;
  homeScore: number | null;
  awayScore: number | null;
};

const finished = (m: SchedMatch): m is SchedMatch & { home: string; away: string; homeScore: number; awayScore: number } =>
  m.status === "finished" && m.home != null && m.away != null && m.homeScore != null && m.awayScore != null;

export function seasonStats(ms: SchedMatch[]) {
  const done = ms.filter(finished);
  const goals = done.reduce((a, m) => a + m.homeScore + m.awayScore, 0);
  const homeWins = done.filter((m) => m.homeScore > m.awayScore).length;
  const awayWins = done.filter((m) => m.homeScore < m.awayScore).length;
  const draws = done.length - homeWins - awayWins;
  const byGoals = [...done].sort((a, b) => b.homeScore + b.awayScore - (a.homeScore + a.awayScore) || a.kickoffAt.getTime() - b.kickoffAt.getTime());
  const byMargin = [...done].sort((a, b) => Math.abs(b.homeScore - b.awayScore) - Math.abs(a.homeScore - a.awayScore) || a.kickoffAt.getTime() - b.kickoffAt.getTime());
  const pct = (n: number) => (done.length ? Math.round((n / done.length) * 100) : 0);
  return {
    played: done.length,
    total: ms.length,
    goals,
    avgGoals: done.length ? Math.round((goals / done.length) * 100) / 100 : 0,
    homeWinPct: pct(homeWins),
    drawPct: pct(draws),
    awayWinPct: pct(awayWins),
    zeroZero: done.filter((m) => m.homeScore + m.awayScore === 0).length,
    mostGoals: byGoals[0] ?? null,
    biggestWin: byMargin[0] && byMargin[0].homeScore !== byMargin[0].awayScore ? byMargin[0] : null,
  };
}

/** Cruces de eliminatoria: partidos agrupados por pareja de equipos (ida y vuelta) con global. */
export function knockoutTies(ms: SchedMatch[]) {
  const rounds = new Map<string, { slug: string; name: string; ties: Map<string, SchedMatch[]> }>();
  for (const m of ms) {
    if (m.roundSlug.startsWith("jornada-")) continue;
    const r = rounds.get(m.roundSlug) ?? { slug: m.roundSlug, name: m.roundName, ties: new Map() };
    const key = [m.home ?? `?${m.id}`, m.away ?? `?${m.id}`].sort().join("|");
    r.ties.set(key, [...(r.ties.get(key) ?? []), m]);
    rounds.set(m.roundSlug, r);
  }
  return [...rounds.values()].map((r) => ({
    slug: r.slug,
    name: r.name,
    ties: [...r.ties.values()].map((legs) => {
      legs.sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime());
      // Equipo A = local de la ida.
      const a = legs[0].home;
      const b = legs[0].away;
      let ga = 0;
      let gb = 0;
      let complete = true;
      for (const l of legs) {
        if (!finished(l)) {
          complete = false;
          continue;
        }
        ga += l.home === a ? l.homeScore : l.awayScore;
        gb += l.home === a ? l.awayScore : l.homeScore;
      }
      return { a, b, legs, aggregate: legs.some(finished) ? { a: ga, b: gb } : null, complete };
    }),
  }));
}
