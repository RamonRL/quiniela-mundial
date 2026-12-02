/**
 * Datos de arranque de competiciones y temporadas. `scripts/v2/seed-season.ts`
 * los vuelca a `app.competitions` / `app.seasons` (la BD es la fuente de
 * verdad después). Añadir una liga = añadir una entrada aquí.
 */
import type { ProviderRoundRule } from "@/lib/db/schema-v2";

/** Apertura/Clausura con fase regular + reclasificación + liguilla (Liga MX). */
function ligaMxRules(prefix: string): ProviderRoundRule[] {
  const ko = { stage: "liguilla", stageName: "Liguilla", stageKind: "knockout" as const, twoLegged: true };
  return [
    { match: `^${prefix} - (\\d+)$`, stage: "regular", stageName: "Fase regular", stageKind: "regular", round: "jornada-$1", name: "Jornada $1" },
    { match: `^${prefix} - (?:reclasificacion|play-offs)`, stage: "play-in", stageName: "Play-In", stageKind: "knockout", round: "play-in", name: "Play-In", order: 18 },
    { match: `^${prefix} - quarter-finals`, ...ko, round: "cuartos", name: "Cuartos de final", order: 19 },
    { match: `^${prefix} - semi-finals`, ...ko, round: "semifinales", name: "Semifinales", order: 20 },
    { match: `^${prefix} - final$`, ...ko, round: "final", name: "Final", order: 21 },
  ];
}

export type SeasonSeed = {
  slug: string;
  name: string;
  providerSeason: number;
  providerRounds: ProviderRoundRule[];
};

export type CompetitionSeed = {
  slug: string;
  name: string;
  shortName: string;
  countryCode: string;
  defaultTz: string;
  providerLeagueId: number;
  /** Solo tras verificar la cobertura en directo (docs/v2/PLAN.md). */
  enabled: boolean;
  seasons: SeasonSeed[];
};

export const COMPETITIONS: CompetitionSeed[] = [
  {
    slug: "liga-mx",
    name: "Liga MX",
    shortName: "Liga MX",
    countryCode: "MX",
    defaultTz: "America/Mexico_City",
    providerLeagueId: 262,
    enabled: true,
    seasons: [
      // Apertura 2026: para probar sync y UI con datos reales antes del Clausura.
      { slug: "apertura-2026", name: "Apertura 2026", providerSeason: 2026, providerRounds: ligaMxRules("Apertura") },
      { slug: "clausura-2027", name: "Clausura 2027", providerSeason: 2026, providerRounds: ligaMxRules("Clausura") },
    ],
  },
];
