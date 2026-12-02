/**
 * Sync en vivo v2: UNA llamada al proveedor por pasada (`/fixtures?ids=`),
 * actualiza solo lo que cambia, puntúa los partidos que finalizan y publica
 * `live.json` por temporada. Barato si no hay partidos en ventana.
 */
import { and, eq, gte, inArray, isNotNull, lte, ne, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { competitions, matches, seasons } from "@/lib/db/schema-v2";
import { afFetch } from "@/lib/sports/api-football";
import { liveDiff, liveStateOf, needsRescore, type LiveState } from "./live";
import type { AfFixtureFull } from "./provider-mapping";
import { LIVE_CACHE, publishJson } from "./publish";
import { rescoreMatch } from "./scoring";

const BEFORE_MS = 15 * 60_000; // empieza a mirar 15' antes del inicio
const AFTER_MS = 3.5 * 3600_000; // y hasta 3h30 después (prórroga, retrasos)
const LIVE_JSON_WINDOW_MS = 12 * 3600_000;

export type SyncReport = { candidates: number; changed: number; rescored: number; published: number };

export async function syncLive(now = new Date()): Promise<SyncReport> {
  const candidates = await db
    .select()
    .from(matches)
    .where(
      and(
        isNotNull(matches.providerFixtureId),
        eq(matches.resultSource, "auto"),
        ne(matches.status, "finished"),
        ne(matches.status, "cancelled"),
        or(
          and(gte(matches.kickoffAt, new Date(now.getTime() - AFTER_MS)), lte(matches.kickoffAt, new Date(now.getTime() + BEFORE_MS))),
          eq(matches.status, "live"),
        ),
      ),
    );
  const report: SyncReport = { candidates: candidates.length, changed: 0, rescored: 0, published: 0 };
  if (!candidates.length) return report;

  const fixtures: AfFixtureFull[] = [];
  for (let i = 0; i < candidates.length; i += 20) {
    const ids = candidates.slice(i, i + 20).map((m) => m.providerFixtureId).join("-");
    fixtures.push(...(await afFetch<AfFixtureFull[]>("/fixtures", { ids })));
  }
  const byFixture = new Map(fixtures.map((f) => [f.fixture.id, f]));

  const touchedSeasons = new Set<number>();
  for (const m of candidates) {
    const f = byFixture.get(m.providerFixtureId!);
    if (!f) continue;
    const current: LiveState = {
      status: m.status, homeScore: m.homeScore, awayScore: m.awayScore, homeScoreEt: m.homeScoreEt, awayScoreEt: m.awayScoreEt,
      homePens: m.homePens, awayPens: m.awayPens, minute: m.minute, phase: m.phase,
    };
    const next = liveStateOf(f);
    const patch = liveDiff(current, next);
    if (!patch) continue;
    await db.update(matches).set({ ...patch, lastSyncedAt: now }).where(eq(matches.id, m.id));
    report.changed++;
    touchedSeasons.add(m.seasonId);
    if (needsRescore(current, next)) {
      await rescoreMatch(m.id);
      report.rescored++;
    }
  }

  for (const seasonId of touchedSeasons) {
    if (await publishLive(seasonId, now)) report.published++;
  }
  return report;
}

/** `/v1/{comp}/{season}/live.json`: partidos de ±12h (en vivo y del día). */
export async function publishLive(seasonId: number, now = new Date()) {
  const [s] = await db
    .select({ season: seasons.slug, comp: competitions.slug })
    .from(seasons)
    .innerJoin(competitions, eq(competitions.id, seasons.competitionId))
    .where(eq(seasons.id, seasonId));
  const rows = await db
    .select({
      id: matches.id, status: matches.status, kickoffAt: matches.kickoffAt, minute: matches.minute, phase: matches.phase,
      home: matches.homeScore, away: matches.awayScore, homePens: matches.homePens, awayPens: matches.awayPens,
    })
    .from(matches)
    .where(
      and(
        eq(matches.seasonId, seasonId),
        or(
          inArray(matches.status, ["live"]),
          and(gte(matches.kickoffAt, new Date(now.getTime() - LIVE_JSON_WINDOW_MS)), lte(matches.kickoffAt, new Date(now.getTime() + LIVE_JSON_WINDOW_MS))),
        ),
      ),
    );
  return publishJson(`v1/${s.comp}/${s.season}/live.json`, { updatedAt: now.toISOString(), matches: rows }, LIVE_CACHE);
}
