/**
 * Reglas puras de quinielas v2 (sin BD): tiers, códigos y validación de
 * pronósticos. Ver docs/v2/ADR-004 §5.
 */
import { randomBytes, randomInt } from "node:crypto";
import type { Mode } from "@/lib/scoring/quiniela";

export type Tier = "free" | "team-20" | "team-50" | "team-100" | "team-250" | "enterprise";

export const TIER_MEMBER_LIMIT: Record<Tier, number | null> = {
  free: 10,
  "team-20": 20,
  "team-50": 50,
  "team-100": 100,
  "team-250": 250,
  enterprise: null,
};

const TIER_ORDER: Tier[] = ["free", "team-20", "team-50", "team-100", "team-250", "enterprise"];

/** Tier efectivo = el mayor de los entitlements activos. */
export function effectiveTier(active: Tier[]): Tier {
  return active.reduce<Tier>((best, t) => (TIER_ORDER.indexOf(t) > TIER_ORDER.indexOf(best) ? t : best), "free");
}

/** Sin caracteres ambiguos (0/O, 1/I/L) para dictarlo en voz alta. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const JOIN_CODE_LENGTH = 6;

export function newJoinCode(): string {
  return Array.from({ length: JOIN_CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

export const newInviteToken = () => randomBytes(16).toString("base64url");

export function normalizeJoinCode(input: string): string | null {
  const code = input.trim().toUpperCase().replace(/[\s-]/g, "");
  return code.length === JOIN_CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : null;
}

export type PickInput = { matchId: number; home?: number | null; away?: number | null; outcome?: string | null };
export type ValidPick = { matchId: number; homeScore: number | null; awayScore: number | null; outcome: "H" | "D" | "A" | null };

/** Valida un pronóstico según el modo de la quiniela. `null` = inválido. */
export function validatePick(mode: Mode, p: PickInput): ValidPick | null {
  if (!Number.isInteger(p.matchId) || p.matchId <= 0) return null;
  if (mode === "solo_ganador") {
    return p.outcome === "H" || p.outcome === "D" || p.outcome === "A"
      ? { matchId: p.matchId, homeScore: null, awayScore: null, outcome: p.outcome }
      : null;
  }
  const ok = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 30;
  return ok(p.home) && ok(p.away) ? { matchId: p.matchId, homeScore: p.home!, awayScore: p.away!, outcome: null } : null;
}

/**
 * Textos de usuario visibles (nombre, anuncio): QuiniFut no permite premios ni
 * dinero (docs/v2/PUBLICIDAD.md). Devuelve true si hay que rechazarlo.
 */
const MONEY_OR_PRIZE =
  /(\$|€|£|\bmxn\b|\busd\b|\beur(os?)?\b|\bpesos?\b|\bd[oó]lares?\b|premio|\bvales?\b|\bbote\b|\bpozo\b|apuest|apost|\bcuota|\bmomio|casino|loter[ií]a|jackpot|dinero)/i;
export const containsMoneyOrPrize = (text: string) => MONEY_OR_PRIZE.test(text.normalize("NFC"));

// ───────────── Pagos (ADR-004) ─────────────

const PAID: Tier[] = ["team-20", "team-50", "team-100", "team-250"];

/** Subconjunto de la transacción de Paddle (SDK, camelCase) que usamos. */
export type PaddleTxn = {
  id: string;
  status: string;
  customData: unknown;
  items: { price: { id: string; customData: unknown } | null }[];
};

export type EntitlementRow = { poolId: number; userId: string | null; tier: Tier; externalId: string };

/** Pura: qué entitlement concede una transacción. `null` si no aplica. */
export function entitlementFromTxn(txn: PaddleTxn): EntitlementRow | null {
  if (txn.status !== "completed" && txn.status !== "paid") return null;
  const cd = (txn.customData ?? {}) as { poolId?: unknown; userId?: unknown; app?: unknown };
  const poolId = Number(cd.poolId);
  if (cd.app !== "quinifut-v2" || !Number.isInteger(poolId) || poolId <= 0) return null;
  const tier = txn.items
    .map((i) => (i.price?.customData as { tier?: string } | null)?.tier)
    .find((t): t is Tier => PAID.includes(t as Tier));
  if (!tier) return null;
  return { poolId, userId: typeof cd.userId === "string" ? cd.userId : null, tier, externalId: txn.id };
}

// ───────────── Funciones por plan (página /plan, ADR-004 §5) ─────────────

export type Feature = "no_ads" | "departments" | "announcement" | "csv_export" | "branding";

const FEATURE_MIN_TIER: Record<Feature, Tier> = {
  no_ads: "team-20",
  departments: "team-50",
  announcement: "team-50",
  csv_export: "team-50",
  branding: "team-100",
};

export function canUse(tier: Tier, feature: Feature): boolean {
  return TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(FEATURE_MIN_TIER[feature]);
}

/** Tipo real de una imagen por sus primeros bytes (no fiarse del navegador). */
export function sniffImage(bytes: Uint8Array): "png" | "jpeg" | "webp" | null {
  const b = (i: number) => bytes[i];
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return "png";
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return "jpeg";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "webp";
  return null;
}
