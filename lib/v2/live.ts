/**
 * Estado en vivo de un partido a partir del fixture del proveedor. Puro.
 */
import { mapStatus, scoreAt90, type AfFixtureFull, type MatchStatusV2 } from "./provider-mapping";

export type LiveState = {
  status: MatchStatusV2;
  homeScore: number | null;
  awayScore: number | null;
  homeScoreEt: number | null;
  awayScoreEt: number | null;
  homePens: number | null;
  awayPens: number | null;
  minute: number | null;
  phase: string | null;
};

export function liveStateOf(f: AfFixtureFull): LiveState {
  const status = mapStatus(f.fixture.status.short);
  const s90 = scoreAt90(f);
  const live = status === "live";
  return {
    status,
    homeScore: s90.home,
    awayScore: s90.away,
    homeScoreEt: f.score.extratime.home,
    awayScoreEt: f.score.extratime.away,
    homePens: f.score.penalty.home,
    awayPens: f.score.penalty.away,
    minute: live ? f.fixture.status.elapsed : null,
    phase: live ? f.fixture.status.short : null,
  };
}

const KEYS: (keyof LiveState)[] = [
  "status", "homeScore", "awayScore", "homeScoreEt", "awayScoreEt", "homePens", "awayPens", "minute", "phase",
];

/** Campos que cambian (o null si nada cambió). */
export function liveDiff(current: LiveState, next: LiveState): Partial<LiveState> | null {
  const patch: Partial<LiveState> = {};
  for (const k of KEYS) if (current[k] !== next[k]) Object.assign(patch, { [k]: next[k] });
  return Object.keys(patch).length ? patch : null;
}

/** ¿El cambio afecta a la puntuación definitiva? */
export function needsRescore(current: LiveState, next: LiveState): boolean {
  const finishedNow = next.status === "finished";
  const wasFinished = current.status === "finished";
  if (finishedNow !== wasFinished) return true; // finaliza o se revierte
  return finishedNow && (current.homeScore !== next.homeScore || current.awayScore !== next.awayScore);
}
