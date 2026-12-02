import { describe, expect, it } from "vitest";
import { containsMoneyOrPrize, effectiveTier, JOIN_CODE_LENGTH, newJoinCode, normalizeJoinCode, TIER_MEMBER_LIMIT, validatePick } from "../rules";

describe("tiers", () => {
  it("gratis hasta 10; el mayor entitlement activo manda", () => {
    expect(TIER_MEMBER_LIMIT[effectiveTier([])]).toBe(10);
    expect(effectiveTier(["team-50", "team-20"])).toBe("team-50");
    expect(TIER_MEMBER_LIMIT[effectiveTier(["enterprise", "team-250"])]).toBeNull();
  });
});

describe("códigos de invitación", () => {
  it("6 caracteres sin ambiguos, y se normaliza lo que teclea la gente", () => {
    const c = newJoinCode();
    expect(c).toHaveLength(JOIN_CODE_LENGTH);
    expect(c).not.toMatch(/[01OIL]/);
    expect(normalizeJoinCode(` ${c.slice(0, 3).toLowerCase()}-${c.slice(3)} `)).toBe(c);
    expect(normalizeJoinCode("ABC12O")).toBeNull(); // contiene 1 y O
    expect(normalizeJoinCode("ABCD")).toBeNull();
  });
});

describe("validatePick", () => {
  it("marcador: enteros 0..30", () => {
    expect(validatePick("marcador", { matchId: 1, home: 2, away: 0 })).toEqual({ matchId: 1, homeScore: 2, awayScore: 0, outcome: null });
    expect(validatePick("marcador", { matchId: 1, home: -1, away: 0 })).toBeNull();
    expect(validatePick("marcador", { matchId: 1, home: 1.5, away: 0 })).toBeNull();
    expect(validatePick("marcador", { matchId: 1, outcome: "H" })).toBeNull();
  });
  it("solo_ganador: H/D/A", () => {
    expect(validatePick("solo_ganador", { matchId: 3, outcome: "D" })).toEqual({ matchId: 3, homeScore: null, awayScore: null, outcome: "D" });
    expect(validatePick("solo_ganador", { matchId: 3, outcome: "X" })).toBeNull();
    expect(validatePick("solo_ganador", { matchId: 3, home: 1, away: 0 })).toBeNull();
  });
  it("matchId inválido", () => expect(validatePick("marcador", { matchId: 0, home: 1, away: 1 })).toBeNull());
});

describe("containsMoneyOrPrize (casos reales de la auditoría)", () => {
  it.each([
    "1st Place: 500$ 2nd Place: 300$ 3rd Place: 200$",
    "EL GANADOR RECIBE UN VALE EN AMAZON DE 300€",
    "Premio para el ganador",
    "Quiniela con bote de la oficina",
    "Se juegan 200 pesos",
  ])("rechaza: %s", (t) => expect(containsMoneyOrPrize(t)).toBe(true));
  it.each(["Quiniela de la oficina", "Los Valentinos de Marketing", "Liga MX con los primos"])("acepta: %s", (t) =>
    expect(containsMoneyOrPrize(t)).toBe(false),
  );
  it("falso positivo asumido: 'vale' como verbo se rechaza (el usuario reformula)", () =>
    expect(containsMoneyOrPrize("Grupo Vale la pena")).toBe(true));
});

describe("canUse (funciones por plan)", () => {
  it("gratis no tiene extras; 20 quita anuncios; 50 añade empresa; 100 añade logo", async () => {
    const { canUse } = await import("../rules");
    expect(canUse("free", "no_ads")).toBe(false);
    expect(canUse("team-20", "no_ads")).toBe(true);
    expect(canUse("team-20", "departments")).toBe(false);
    expect(["departments", "announcement", "csv_export"].every((f) => canUse("team-50", f as never))).toBe(true);
    expect(canUse("team-50", "branding")).toBe(false);
    expect(canUse("team-100", "branding")).toBe(true);
    expect(canUse("enterprise", "branding")).toBe(true);
  });
});
