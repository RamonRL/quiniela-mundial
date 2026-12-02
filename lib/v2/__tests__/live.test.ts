import { describe, expect, it } from "vitest";
import { liveDiff, liveStateOf, mergeLive, needsRescore, shouldPoll, type LiveState } from "../live";
import { ledgerRows } from "@/lib/scoring/quiniela";
import type { AfFixtureFull } from "../provider-mapping";

const fx = (short: string, goals: [number | null, number | null], elapsed: number | null = null): AfFixtureFull => ({
  fixture: { id: 9, date: "2026-12-04T03:00:00+00:00", status: { short, elapsed } },
  league: { round: "Apertura - Semi-finals" },
  teams: { home: { id: 1 }, away: { id: 2 } },
  goals: { home: goals[0], away: goals[1] },
  score: { fulltime: { home: goals[0], away: goals[1] }, extratime: { home: null, away: null }, penalty: { home: null, away: null } },
});

const scheduled: LiveState = {
  status: "scheduled", homeScore: null, awayScore: null, homeScoreEt: null, awayScoreEt: null, homePens: null, awayPens: null, minute: null, phase: null,
};

describe("liveStateOf / liveDiff", () => {
  it("en juego: minuto y fase; al acabar se limpian", () => {
    expect(liveStateOf(fx("2H", [1, 0], 67))).toMatchObject({ status: "live", homeScore: 1, minute: 67, phase: "2H" });
    expect(liveStateOf(fx("FT", [1, 0], 90))).toMatchObject({ status: "finished", minute: null, phase: null });
  });
  it("sin cambios → null; gol → solo el campo que cambia", () => {
    const s = liveStateOf(fx("1H", [0, 0], 30));
    expect(liveDiff(s, s)).toBeNull();
    expect(liveDiff(s, liveStateOf(fx("1H", [0, 1], 31)))).toEqual({ awayScore: 1, minute: 31 });
  });
});

describe("needsRescore", () => {
  const live = liveStateOf(fx("2H", [1, 0], 80));
  const ft = liveStateOf(fx("FT", [1, 0], 90));
  it("gol en vivo no puntúa en BD (lo hace el cliente)", () => expect(needsRescore(scheduled, live)).toBe(false));
  it("al finalizar sí", () => expect(needsRescore(live, ft)).toBe(true));
  it("corrección de un resultado ya final sí", () => expect(needsRescore(ft, liveStateOf(fx("FT", [2, 0], 90)))).toBe(true));
  it("reversión de final a vivo sí (limpia puntos)", () => expect(needsRescore(ft, live)).toBe(true));
});

describe("ledgerRows", () => {
  it("puntúa cada quiniela con su modo e ignora pronósticos vacíos o fallados", () => {
    const rows = ledgerRows(9, { home: 2, away: 1 }, [
      { poolId: 1, userId: "a", mode: "marcador", homeScore: 2, awayScore: 1, outcome: null },
      { poolId: 1, userId: "b", mode: "marcador", homeScore: 0, awayScore: 3, outcome: null },
      { poolId: 2, userId: "a", mode: "solo_ganador", homeScore: null, awayScore: null, outcome: "H" },
      { poolId: 2, userId: "c", mode: "solo_ganador", homeScore: null, awayScore: null, outcome: null },
    ]);
    expect(rows).toEqual([
      { poolId: 1, userId: "a", matchId: 9, points: 5, tier: "exact", exact: true },
      { poolId: 2, userId: "a", matchId: 9, points: 1, tier: "solo_correct", exact: false },
    ]);
  });
});


describe("shouldPoll", () => {
  const k = "2026-12-04T03:00:00Z";
  const t = (iso: string) => new Date(iso).getTime();
  it("solo en la ventana del partido o si está en vivo", () => {
    expect(shouldPoll([{ kickoffAt: k, status: "scheduled" }], t("2026-12-04T01:00:00Z"))).toBe(false);
    expect(shouldPoll([{ kickoffAt: k, status: "scheduled" }], t("2026-12-04T02:50:00Z"))).toBe(true);
    expect(shouldPoll([{ kickoffAt: k, status: "live" }], t("2026-12-05T00:00:00Z"))).toBe(true);
    expect(shouldPoll([{ kickoffAt: k, status: "finished" }], t("2026-12-04T03:30:00Z"))).toBe(false);
  });
});

describe("mergeLive", () => {
  it("actualiza marcador, minuto y estado; deja intacto lo que no viene", () => {
    const rows = [
      { id: 1, status: "scheduled", minute: null, score: null, extra: "x" },
      { id: 2, status: "scheduled", minute: null, score: null, extra: "y" },
    ];
    const out = mergeLive(rows, [{ id: 1, status: "live", minute: 23, home: 1, away: 0 }]);
    expect(out[0]).toEqual({ id: 1, status: "live", minute: 23, score: { home: 1, away: 0 }, extra: "x" });
    expect(out[1]).toBe(rows[1]);
  });
});
