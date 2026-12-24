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
  /** Goles de la prórroga (aparte de los 90') y penales. */
  homeScoreEt?: number | null;
  awayScoreEt?: number | null;
  homePens?: number | null;
  awayPens?: number | null;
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
  const list = [...rounds.values()];
  return list.map((r, i) => ({
    slug: r.slug,
    name: r.name,
    ties: [...r.ties.values()].map((legs) => {
      legs.sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime());
      // Equipo A = local de la ida.
      const a = legs[0].home;
      const b = legs[0].away;
      let ga = 0;
      let gb = 0;
      // Con solo la ida cargada falta la vuelta: nadie ha pasado todavía.
      let complete = !(legs.length === 1 && legs[0].leg === 1);
      for (const l of legs) {
        if (!finished(l)) {
          complete = false;
          continue;
        }
        ga += l.home === a ? l.homeScore : l.awayScore;
        gb += l.home === a ? l.awayScore : l.homeScore;
      }
      // Quién pasa: global, prórroga, penales y, si ni así (empate global con
      // ventaja por posición en la tabla), el que aparece en la ronda siguiente.
      const last = legs[legs.length - 1];
      const extra = (h?: number | null, v?: number | null) => (last.home === a ? 1 : -1) * ((h ?? 0) - (v ?? 0));
      const diff = ga - gb || extra(last.homeScoreEt, last.awayScoreEt) || extra(last.homePens, last.awayPens);
      const later = list.slice(i + 1).flatMap((x) => [...x.ties.values()].flat()).flatMap((m) => [m.home, m.away]);
      const winner = !complete ? null : diff ? (diff > 0 ? a : b) : (([a, b].find((t) => t && later.includes(t)) ?? null));
      return { a, b, legs, aggregate: legs.some(finished) ? { a: ga, b: gb } : null, complete, winner };
    }),
  }));
}

export type FormGame = { id: number; result: "G" | "E" | "P"; own: number; rival: number; opponent: string; home: boolean };

/** Últimos `n` partidos terminados de cada equipo, del más antiguo al más reciente. */
export function teamForm(ms: SchedMatch[], n = 5) {
  const form = new Map<string, FormGame[]>();
  const add = (team: string, g: FormGame) => form.set(team, [...(form.get(team) ?? []), g].slice(-n));
  const result = (own: number, rival: number) => (own > rival ? "G" : own < rival ? "P" : "E");
  for (const m of ms.filter(finished).sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime())) {
    add(m.home, { id: m.id, result: result(m.homeScore, m.awayScore), own: m.homeScore, rival: m.awayScore, opponent: m.away, home: true });
    add(m.away, { id: m.id, result: result(m.awayScore, m.homeScore), own: m.awayScore, rival: m.homeScore, opponent: m.home, home: false });
  }
  return form;
}

/** Próximo partido de cada equipo. */
export function nextGames<T extends SchedMatch>(ms: T[]) {
  const next = new Map<string, T>();
  for (const m of ms.filter((x) => x.status === "scheduled").sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime()))
    for (const t of [m.home, m.away]) if (t && !next.has(t)) next.set(t, m);
  return next;
}

/** Goles de cada jornada con partidos terminados, en orden de calendario. */
export function goalsByRound(ms: SchedMatch[]) {
  const rounds = new Map<string, { slug: string; name: string; goals: number; played: number }>();
  for (const m of ms.filter(finished)) {
    const r = rounds.get(m.roundSlug) ?? { slug: m.roundSlug, name: m.roundName, goals: 0, played: 0 };
    rounds.set(m.roundSlug, { ...r, goals: r.goals + m.homeScore + m.awayScore, played: r.played + 1 });
  }
  return [...rounds.values()];
}
