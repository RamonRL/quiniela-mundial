/**
 * Tabla general calculada a partir de los partidos (genérica para cualquier
 * liga; no depende de que el proveedor tenga standings). Pura.
 */

export type StandingRow = {
  teamId: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

type FinishedMatch = { homeTeamId: number; awayTeamId: number; homeScore: number; awayScore: number };

// ponytail: desempate por puntos, diferencia, goles a favor y equipo. Los
// criterios finos (enfrentamiento directo, fair play, desempate final) no se modelan;
// si una liga los necesita para un corte decisivo, añadir aquí.
export function computeStandings(teamIds: number[], matches: FinishedMatch[]): (StandingRow & { position: number })[] {
  const t = new Map<number, StandingRow>(
    teamIds.map((id) => [id, { teamId: id, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]),
  );
  const get = (id: number) => {
    if (!t.has(id)) t.set(id, { teamId: id, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    return t.get(id)!;
  };
  for (const m of matches) {
    const h = get(m.homeTeamId);
    const a = get(m.awayTeamId);
    h.played++; a.played++;
    h.goalsFor += m.homeScore; h.goalsAgainst += m.awayScore;
    a.goalsFor += m.awayScore; a.goalsAgainst += m.homeScore;
    if (m.homeScore > m.awayScore) { h.won++; a.lost++; h.points += 3; }
    else if (m.homeScore < m.awayScore) { a.won++; h.lost++; a.points += 3; }
    else { h.drawn++; a.drawn++; h.points++; a.points++; }
  }
  return [...t.values()]
    .sort(
      (x, y) =>
        y.points - x.points ||
        y.goalsFor - y.goalsAgainst - (x.goalsFor - x.goalsAgainst) ||
        y.goalsFor - x.goalsFor ||
        x.teamId - y.teamId,
    )
    .map((r, i) => ({ ...r, position: i + 1 }));
}
