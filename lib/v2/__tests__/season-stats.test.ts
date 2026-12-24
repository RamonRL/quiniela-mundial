import { describe, expect, it } from "vitest";
import { goalsByRound, nextGames, teamForm, knockoutTies, seasonStats, type SchedMatch } from "../season-stats";

const m = (id: number, round: string, home: string, away: string, hs: number | null, as: number | null, day: number): SchedMatch => ({
  id,
  status: hs == null ? "scheduled" : "finished",
  kickoffAt: new Date(Date.UTC(2026, 11, day)),
  roundSlug: round,
  roundName: round,
  leg: null,
  home,
  away,
  homeScore: hs,
  awayScore: as,
});

describe("seasonStats", () => {
  const ms = [m(1, "jornada-1", "A", "B", 2, 1, 1), m(2, "jornada-1", "C", "D", 0, 0, 1), m(3, "jornada-2", "B", "C", 0, 4, 8), m(4, "jornada-2", "D", "A", null, null, 9)];
  it("cuenta goles, medias y porcentajes solo de partidos terminados", () => {
    expect(seasonStats(ms)).toMatchObject({ played: 3, total: 4, goals: 7, avgGoals: 2.33, homeWinPct: 33, drawPct: 33, awayWinPct: 33, zeroZero: 1 });
  });
  it("partido con más goles y mayor goleada", () => {
    const s = seasonStats(ms);
    expect(s.mostGoals?.id).toBe(3);
    expect(s.biggestWin?.id).toBe(3);
  });
  it("sin partidos jugados no divide por cero", () => {
    expect(seasonStats([])).toMatchObject({ played: 0, avgGoals: 0, homeWinPct: 0, mostGoals: null, biggestWin: null });
  });
});

describe("knockoutTies", () => {
  it("agrupa ida y vuelta y suma el global desde el local de la ida", () => {
    const [r] = knockoutTies([m(1, "semifinales", "Toluca", "Cruz Azul", 2, 1, 3), m(2, "semifinales", "Cruz Azul", "Toluca", 1, 1, 6), m(9, "jornada-17", "X", "Y", 1, 0, 1)]);
    expect(r.slug).toBe("semifinales");
    expect(r.ties).toHaveLength(1);
    expect(r.ties[0]).toMatchObject({ a: "Toluca", b: "Cruz Azul", aggregate: { a: 3, b: 2 }, complete: true });
  });
  it("cruce a medias: global parcial y no completo", () => {
    const [r] = knockoutTies([m(1, "final", "A", "B", 0, 1, 10), m(2, "final", "B", "A", null, null, 14)]);
    expect(r.ties[0]).toMatchObject({ aggregate: { a: 0, b: 1 }, complete: false });
  });
});

it("con solo la ida cargada no pasa nadie", () => {
  expect(knockoutTies([{ ...m(1, "final", "A", "B", 2, 0, 1), leg: 1 }])[0].ties[0]).toMatchObject({ complete: false, winner: null });
});

describe("quién pasa en un cruce empatado", () => {
  const legs = [m(1, "semifinales", "A", "B", 1, 0, 1), m(2, "semifinales", "B", "A", 1, 0, 4)];
  it("por penales", () => {
    expect(knockoutTies([legs[0], { ...legs[1], homeScoreEt: 0, awayScoreEt: 0, homePens: 4, awayPens: 5 }])[0].ties[0].winner).toBe("A");
  });
  it("por prórroga", () => {
    expect(knockoutTies([legs[0], { ...legs[1], homeScoreEt: 1, awayScoreEt: 0 }])[0].ties[0].winner).toBe("B");
  });
  it("por posición en la tabla: el que juega la ronda siguiente", () => {
    expect(knockoutTies([...legs, m(3, "final", "C", "B", null, null, 9)])[0].ties[0].winner).toBe("B");
    expect(knockoutTies(legs)[0].ties[0].winner).toBeNull();
  });
});

describe("racha, próximo partido y goles por jornada", () => {
  const ms = [m(3, "jornada-2", "B", "A", 0, 4, 8), m(1, "jornada-1", "A", "B", 1, 1, 1), m(5, "jornada-4", "C", "A", null, null, 20), m(4, "jornada-3", "A", "C", null, null, 15)];
  it("ordena por fecha y mira cada partido desde su equipo", () => {
    expect(teamForm(ms).get("A")?.map((g) => g.result)).toEqual(["E", "G"]);
    expect(teamForm(ms, 1).get("B")).toMatchObject([{ result: "P", own: 0, rival: 4, opponent: "A", home: true }]);
  });
  it("próximo partido y goles", () => {
    expect(nextGames(ms).get("A")?.id).toBe(4);
    expect(goalsByRound(ms).map((r) => r.goals)).toEqual([4, 2]);
  });
});
