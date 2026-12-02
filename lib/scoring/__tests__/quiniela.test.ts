import { describe, expect, it } from "vitest";
import { outcomeOf, scorePick, type Pick, type Score } from "../quiniela";

const s = (home: number, away: number): Score => ({ home, away });

describe("outcomeOf", () => {
  it("local, empate, visitante", () => {
    expect(outcomeOf(s(2, 1))).toBe("H");
    expect(outcomeOf(s(1, 1))).toBe("D");
    expect(outcomeOf(s(0, 3))).toBe("A");
  });
});

describe("modo marcador", () => {
  const cases: [string, Pick, Score, number, string | null][] = [
    ["exacto", s(2, 1), s(2, 1), 5, "exact"],
    ["empate exacto 0-0", s(0, 0), s(0, 0), 5, "exact"],
    ["ganador + goles del local", s(2, 0), s(2, 1), 3, "outcome_team"],
    ["ganador + goles del visitante", s(3, 1), s(2, 1), 3, "outcome_team"],
    ["empate no exacto (no hay 'un equipo')", s(1, 1), s(2, 2), 2, "outcome"],
    ["ganador + acierta los 0 del visitante", s(3, 0), s(1, 0), 3, "outcome_team"],
    ["solo ganador sin goles", s(3, 1), s(2, 0), 2, "outcome"],
    ["goles de un equipo, ganador fallado", s(2, 3), s(2, 1), 1, "team"],
    ["nada", s(0, 2), s(3, 1), 0, null],
  ];
  it.each(cases)("%s", (_name, pick, result, points, tier) => {
    const r = scorePick("marcador", pick, result);
    expect(r?.points ?? 0).toBe(points);
    expect(r?.tier ?? null).toBe(tier);
    expect(r?.exact ?? false).toBe(tier === "exact");
  });

  it("un pick 1X2 no puntúa en modo marcador", () => {
    expect(scorePick("marcador", { outcome: "H" }, s(1, 0))).toBeNull();
  });
});

describe("modo solo_ganador", () => {
  it("acierta L/E/V con pick 1X2", () => {
    expect(scorePick("solo_ganador", { outcome: "D" }, s(1, 1))?.points).toBe(1);
    expect(scorePick("solo_ganador", { outcome: "A" }, s(0, 2))?.points).toBe(1);
  });
  it("falla", () => {
    expect(scorePick("solo_ganador", { outcome: "H" }, s(1, 1))).toBeNull();
  });
  it("nunca es exacto ni da más de 1 punto aunque el marcador coincida", () => {
    expect(scorePick("solo_ganador", s(2, 1), s(2, 1))).toEqual({ points: 1, tier: "solo_correct", exact: false });
  });
});
