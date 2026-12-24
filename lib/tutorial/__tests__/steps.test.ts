import { describe, expect, it } from "vitest";
import { shouldAutoStart, tutorialSteps } from "../steps";

const fresh = { path: "/quinielas/7", seenAt: null, seenHere: false, startedNow: false };

describe("shouldAutoStart", () => {
  it("arranca la primera vez en la portada de la quiniela", () => {
    expect(shouldAutoStart(fresh)).toBe(true);
    expect(shouldAutoStart({ ...fresh, seenAt: "2026-06-10T00:00:00Z" })).toBe(true); // tour de la v1
  });
  it("no se repite: ni al volver a la portada, ni en otra sesión, ni en otro dispositivo", () => {
    expect(shouldAutoStart({ ...fresh, startedNow: true })).toBe(false);
    expect(shouldAutoStart({ ...fresh, seenHere: true })).toBe(false);
    expect(shouldAutoStart({ ...fresh, seenAt: "2026-12-24T00:00:00Z" })).toBe(false);
  });
  it("no salta en otras pantallas", () => {
    for (const path of ["/quinielas", "/quinielas/7/jornada/jornada-1", "/cuenta"]) expect(shouldAutoStart({ ...fresh, path })).toBe(false);
  });
});

it("el tour cabe en cuatro pasos y explica el modo de la quiniela", () => {
  expect(tutorialSteps(7, "marcador")).toHaveLength(4);
  expect(tutorialSteps(7, "solo_ganador")[2].body).toContain("1 punto");
});
