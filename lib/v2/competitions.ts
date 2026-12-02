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

/**
 * Ligas de Centroamérica: el proveedor nombra las rondas de forma distinta
 * cada liga y cada año ("Apertura - 3", "Regular Season - 3", "Quarter-finals"
 * con o sin prefijo). Reglas tolerantes; verificar con check-coverage antes de
 * habilitar. ponytail: sin triangulares (Honduras 2025), añadir si vuelven.
 */
function centralRules(prefix: string): ProviderRoundRule[] {
  const opt = `^(?:${prefix} - )?`;
  const ko = { stage: "finales", stageName: "Fase final", stageKind: "knockout" as const };
  return [
    { match: `^(?:${prefix}|Regular Season) - (\\d+)$`, stage: "regular", stageName: "Fase regular", stageKind: "regular", round: "jornada-$1", name: "Jornada $1" },
    { match: `${opt}play.?offs`, ...ko, round: "repechaje", name: "Repechaje", order: 40 },
    { match: `${opt}quarter-finals`, ...ko, round: "cuartos", name: "Cuartos de final", order: 41 },
    { match: `${opt}semi-finals`, ...ko, round: "semifinales", name: "Semifinales", order: 42 },
    { match: `${opt}final$`, ...ko, round: "final", name: "Final", order: 43 },
  ];
}

/** Temporadas Apertura 2026 / Clausura 2027 (temporada del proveedor 2026, jul–may). */
function julyToMay(): SeasonSeed[] {
  return [
    { slug: "apertura-2026", name: "Apertura 2026", providerSeason: 2026, providerRounds: centralRules("Apertura") },
    { slug: "clausura-2027", name: "Clausura 2027", providerSeason: 2026, providerRounds: centralRules("Clausura") },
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
  // Centroamérica: deshabilitadas hasta verificar cobertura en directo por temporada.
  { slug: "liga-costa-rica", name: "Primera División de Costa Rica", shortName: "Costa Rica", countryCode: "CR", defaultTz: "America/Costa_Rica", providerLeagueId: 162, enabled: false, seasons: julyToMay() },
  { slug: "liga-guatemala", name: "Liga Nacional de Guatemala", shortName: "Guatemala", countryCode: "GT", defaultTz: "America/Guatemala", providerLeagueId: 339, enabled: false, seasons: julyToMay() },
  { slug: "liga-honduras", name: "Liga Nacional de Honduras", shortName: "Honduras", countryCode: "HN", defaultTz: "America/Tegucigalpa", providerLeagueId: 234, enabled: false, seasons: julyToMay() },
  { slug: "liga-el-salvador", name: "Primera División de El Salvador", shortName: "El Salvador", countryCode: "SV", defaultTz: "America/El_Salvador", providerLeagueId: 370, enabled: false, seasons: julyToMay() },
  {
    slug: "liga-panama",
    name: "Liga Panameña de Fútbol",
    shortName: "Panamá",
    countryCode: "PA",
    defaultTz: "America/Panama",
    providerLeagueId: 304,
    enabled: false,
    // Año natural: Apertura (ene–jun) y Clausura (jul–dic) en la misma temporada del proveedor.
    seasons: [
      { slug: "clausura-2026", name: "Clausura 2026", providerSeason: 2026, providerRounds: centralRules("Clausura") },
      { slug: "apertura-2027", name: "Apertura 2027", providerSeason: 2027, providerRounds: centralRules("Apertura") },
    ],
  },
];
