import { describe, expect, it } from "vitest";
import { COMPETITIONS } from "../competitions";
import { assignLegs, mapRound, mapStatus, scoreAt90, slugify, tieKey, type AfFixtureFull } from "../provider-mapping";

const rules = COMPETITIONS[0].seasons.find((s) => s.slug === "clausura-2027")!.providerRounds;

describe("mapRound (Liga MX Clausura, nombres reales del proveedor)", () => {
  it("jornada regular", () => {
    expect(mapRound("Clausura - 7", rules)).toMatchObject({ stage: "regular", round: "jornada-7", roundName: "Jornada 7", roundOrder: 7, stageOrder: 0 });
  });
  it("reclasificación con y sin tilde, y Play-offs, van al Play-In", () => {
    for (const r of ["Clausura - Reclasificacion", "Apertura - Reclasificación".replace("Apertura", "Clausura"), "Clausura - Play-offs"]) {
      expect(mapRound(r, rules)).toMatchObject({ stage: "play-in", round: "play-in", roundOrder: 18 });
    }
  });
  it("liguilla a doble partido", () => {
    expect(mapRound("Clausura - Quarter-finals", rules)).toMatchObject({ stage: "liguilla", round: "cuartos", twoLegged: true, stageOrder: 2 });
    expect(mapRound("Clausura - Final", rules)).toMatchObject({ round: "final", roundOrder: 21 });
  });
  it("no mezcla torneos ni inventa rondas", () => {
    expect(mapRound("Apertura - 3", rules)).toBeNull();
    expect(mapRound("Clausura - Something else", rules)).toBeNull();
  });
});

describe("mapStatus", () => {
  it.each([
    ["NS", "scheduled"], ["1H", "live"], ["HT", "live"], ["FT", "finished"], ["PEN", "finished"],
    ["PST", "postponed"], ["CANC", "cancelled"],
  ])("%s → %s", (short, expected) => expect(mapStatus(short)).toBe(expected));
});

const fx = (short: string, goals: [number, number], fulltime: [number, number]): AfFixtureFull => ({
  fixture: { id: 1, date: "2027-01-10T02:00:00+00:00", status: { short, elapsed: 90 } },
  league: { round: "Clausura - Final" },
  teams: { home: { id: 10 }, away: { id: 20 } },
  goals: { home: goals[0], away: goals[1] },
  score: { fulltime: { home: fulltime[0], away: fulltime[1] }, extratime: { home: null, away: null }, penalty: { home: null, away: null } },
});

describe("scoreAt90", () => {
  it("en juego normal usa goals", () => expect(scoreAt90(fx("2H", [1, 0], [0, 0]))).toEqual({ home: 1, away: 0 }));
  it("con prórroga usa el marcador de los 90'", () => {
    expect(scoreAt90(fx("AET", [2, 1], [1, 1]))).toEqual({ home: 1, away: 1 });
    expect(scoreAt90(fx("ET", [2, 1], [1, 1]))).toEqual({ home: 1, away: 1 });
  });
});

describe("ida y vuelta", () => {
  it("tieKey no depende de quién es local", () => expect(tieKey(20, 10)).toBe(tieKey(10, 20)));
  it("asigna ida/vuelta por fecha dentro de cada eliminatoria", () => {
    const legs = assignLegs([
      { id: 2, tie: "1-2", date: "2027-05-10" },
      { id: 1, tie: "1-2", date: "2027-05-07" },
      { id: 3, tie: "3-4", date: "2027-05-08" },
    ]);
    expect([legs.get(1), legs.get(2), legs.get(3)]).toEqual([1, 2, 1]);
  });
});

it("slugify", () => expect(slugify("Querétaro FC")).toBe("queretaro-fc"));

describe("mapRound (Centroamérica, nombres reales del proveedor)", () => {
  const rulesOf = (comp: string, season: string) => COMPETITIONS.find((c) => c.slug === comp)!.seasons.find((s) => s.slug === season)!.providerRounds;
  it("jornadas con prefijo o 'Regular Season'", () => {
    expect(mapRound("Apertura - 12", rulesOf("liga-costa-rica", "apertura-2026"))).toMatchObject({ round: "jornada-12", roundOrder: 12 });
    expect(mapRound("Regular Season - 3", rulesOf("liga-guatemala", "apertura-2026"))).toMatchObject({ round: "jornada-3" });
  });
  it("finales con y sin prefijo, sin cruzar torneos", () => {
    const ap = rulesOf("liga-el-salvador", "apertura-2026");
    expect(mapRound("Quarter-finals", ap)).toMatchObject({ round: "cuartos", stage: "finales" });
    expect(mapRound("Apertura - Semi-finals", ap)).toMatchObject({ round: "semifinales" });
    expect(mapRound("Apertura - Final", ap)).toMatchObject({ round: "final" });
    expect(mapRound("Clausura - Final", ap)).toBeNull();
    expect(mapRound("Apertura - 3", rulesOf("liga-panama", "clausura-2026"))).toBeNull();
    expect(mapRound("Clausura - Play Offs", rulesOf("liga-costa-rica", "clausura-2027"))).toMatchObject({ round: "repechaje" });
  });
});
