import { describe, expect, it } from "vitest";
import { computeStandings } from "../standings";

const m = (homeTeamId: number, awayTeamId: number, homeScore: number, awayScore: number) => ({ homeTeamId, awayTeamId, homeScore, awayScore });

describe("computeStandings", () => {
  it("3/1/0 puntos y estadísticas", () => {
    const [first, , last] = computeStandings([1, 2, 3], [m(1, 2, 2, 0), m(2, 3, 1, 1), m(3, 1, 0, 1)]);
    expect(first).toMatchObject({ teamId: 1, position: 1, played: 2, won: 2, points: 6, goalsFor: 3, goalsAgainst: 0 });
    // 2 y 3 empatan a 1 pt; 3 tiene mejor diferencia (-1 vs -2).
    expect(last).toMatchObject({ teamId: 2, position: 3, drawn: 1, lost: 1, points: 1 });
  });
  it("desempata por diferencia y luego goles a favor", () => {
    // 1 y 2 empatan a 3 pts; 2 tiene mejor diferencia.
    const t = computeStandings([1, 2, 3, 4], [m(1, 3, 1, 0), m(2, 4, 3, 0), m(3, 4, 0, 0)]);
    expect(t.map((r) => r.teamId).slice(0, 2)).toEqual([2, 1]);
    // misma diferencia (+1): gana quien marcó más
    const u = computeStandings([5, 6, 7, 8], [m(5, 7, 1, 0), m(6, 8, 3, 2)]);
    expect(u[0].teamId).toBe(6);
  });
  it("equipos sin partidos aparecen con 0", () => {
    expect(computeStandings([9], [])).toEqual([{ teamId: 9, position: 1, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]);
  });
});
