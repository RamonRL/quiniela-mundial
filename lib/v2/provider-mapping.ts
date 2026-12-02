/**
 * Mapeo PURO de datos de API-Football al modelo v2 (sin red ni BD).
 * Ver docs/v2/ADR-002-modelo-de-datos.md §5.
 */
import type { ProviderRoundRule } from "@/lib/db/schema-v2";

export type MatchStatusV2 = "scheduled" | "live" | "finished" | "postponed" | "cancelled";

/** Minúsculas y sin tildes: el proveedor mezcla "Reclasificación"/"Reclasificacion". */
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export const slugify = (s: string) =>
  normalize(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type MappedRound = {
  stage: string;
  stageName: string;
  stageKind: ProviderRoundRule["stageKind"];
  stageOrder: number;
  twoLegged: boolean;
  round: string;
  roundName: string;
  roundOrder: number;
};

/** Ronda del proveedor → fase/jornada según las reglas de la temporada. */
export function mapRound(providerRound: string, rules: ProviderRoundRule[]): MappedRound | null {
  const name = normalize(providerRound);
  const stageOrder = new Map<string, number>();
  for (const r of rules) if (!stageOrder.has(r.stage)) stageOrder.set(r.stage, stageOrder.size);

  for (const [i, rule] of rules.entries()) {
    // El patrón no se normaliza: \p{Diacritic} incluye "^" y borraría los anclajes.
    const m = name.match(new RegExp(rule.match, "i"));
    if (!m) continue;
    const sub = (t: string) => t.replace("$1", m[1] ?? "");
    const n = Number(m[1]);
    return {
      stage: rule.stage,
      stageName: rule.stageName,
      stageKind: rule.stageKind,
      stageOrder: stageOrder.get(rule.stage)!,
      twoLegged: rule.twoLegged ?? false,
      round: sub(rule.round),
      roundName: sub(rule.name),
      roundOrder: Number.isInteger(n) && m[1] ? n : (rule.order ?? 1000 + i),
    };
  }
  return null;
}

const LIVE = new Set(["1H", "HT", "2H", "ET", "BT", "P", "LIVE", "INT"]);
const FINISHED = new Set(["FT", "AET", "PEN"]);
const POSTPONED = new Set(["PST", "SUSP", "TBD"]);
const CANCELLED = new Set(["CANC", "ABD", "AWD", "WO"]);

export function mapStatus(short: string): MatchStatusV2 {
  if (FINISHED.has(short)) return "finished";
  if (LIVE.has(short)) return "live";
  if (POSTPONED.has(short)) return "postponed";
  if (CANCELLED.has(short)) return "cancelled";
  return "scheduled";
}

type Pair = { home: number | null; away: number | null };
export type AfFixtureFull = {
  fixture: { id: number; date: string; status: { short: string; elapsed: number | null } };
  league: { round: string };
  teams: { home: { id: number }; away: { id: number } };
  goals: Pair;
  score: { fulltime: Pair; extratime: Pair; penalty: Pair };
};

/**
 * Marcador que PUNTÚA (90' + añadido). Si el partido fue a prórroga o está en
 * ella, API-Football deja el de los 90' en `score.fulltime`; en otro caso el
 * marcador vigente es `goals`.
 */
export function scoreAt90(f: AfFixtureFull): Pair {
  const short = f.fixture.status.short;
  const pastNinety = ["ET", "BT", "P", "AET", "PEN"].includes(short);
  return pastNinety ? f.score.fulltime : f.goals;
}

/** Clave estable de una eliminatoria a doble partido (independiente de local/visitante). */
export const tieKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;

/**
 * Número de partido (ida=1, vuelta=2) de cada fixture en fases a doble
 * partido: por eliminatoria, en orden de fecha.
 */
export function assignLegs(items: { id: number; tie: string; date: string }[]): Map<number, number> {
  const byTie = new Map<string, { id: number; date: string }[]>();
  for (const it of items) byTie.set(it.tie, [...(byTie.get(it.tie) ?? []), it]);
  const legs = new Map<number, number>();
  for (const list of byTie.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date)).forEach((it, i) => legs.set(it.id, i + 1));
  }
  return legs;
}
