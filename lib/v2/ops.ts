/**
 * Operación de QuiniFut (admin /gestion y MCP de operación). Solo servidor;
 * quien llama comprueba requireAdmin() y audita. Consultas agregadas y con
 * límite: el admin no debe pesar sobre la BD.
 */
import { and, desc, eq, gte, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { appSettings, auditLog, commercialLeads, profiles } from "@/lib/db/schema";
import { chatMessages, competitions, entitlements, matches, paymentEvents, poolMembers, pools, seasons } from "@/lib/db/schema-v2";
import { sendTelegramMessage, escapeHTML } from "@/lib/telegram/notify";
import { isTelegramEventEnabled } from "@/lib/telegram/settings";
import { deleteAccount } from "./account";
import { rebuildLeaderboards } from "./scoring";

// ───────────── Salud del sync ─────────────

export type SyncHealth = {
  lastRunAt: string;
  lastOkAt: string | null;
  lastError: string | null;
  failures: number;
  durationMs: number;
  report: unknown;
};
const HEALTH_KEY = "v2.sync.health";
const ALERT_AFTER = 3;

/** Registra cada pasada del cron (1 upsert/min) y avisa por Telegram al 3.er fallo seguido. */
export async function recordSyncRun(run: { ok: boolean; durationMs: number; report?: unknown; error?: string }) {
  const prev = await syncHealth();
  const failures = run.ok ? 0 : (prev?.failures ?? 0) + 1;
  const now = new Date().toISOString();
  const value: SyncHealth = {
    lastRunAt: now,
    lastOkAt: run.ok ? now : (prev?.lastOkAt ?? null),
    lastError: run.ok ? null : (run.error ?? "error"),
    failures,
    durationMs: run.durationMs,
    report: run.report ?? null,
  };
  await db
    .insert(appSettings)
    .values({ key: HEALTH_KEY, valueJson: value })
    .onConflictDoUpdate({ target: appSettings.key, set: { valueJson: value, updatedAt: new Date() } });
  if (failures === ALERT_AFTER && (await isTelegramEventEnabled("server.error"))) {
    await sendTelegramMessage(`🚨 <b>QuiniFut · el sync falla</b>\n${ALERT_AFTER} pasadas seguidas con error.\n<code>${escapeHTML((run.error ?? "").slice(0, 300))}</code>`);
  }
}

export async function syncHealth(): Promise<SyncHealth | null> {
  const [row] = await db.select({ v: appSettings.valueJson }).from(appSettings).where(eq(appSettings.key, HEALTH_KEY));
  return (row?.v as SyncHealth) ?? null;
}

/** Uso diario de peticiones de API-Football (consultarlo no gasta peticiones). */
export async function providerQuota() {
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) return null;
  const r = await fetch("https://v3.football.api-sports.io/status", { headers: { "x-apisports-key": key }, cache: "no-store", signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (!r?.ok) return null;
  const d = (await r.json()) as { response?: { requests?: { current: number; limit_day: number }; subscription?: { plan: string; end: string } } };
  return d.response?.requests ? { used: d.response.requests.current, limit: d.response.requests.limit_day, plan: d.response.subscription?.plan ?? "" } : null;
}

/** Partidos que necesitan ojo: atascados en vivo (>3 h) o con resultado manual. */
export function matchAlerts() {
  return db
    .select({ id: matches.id, status: matches.status, kickoffAt: matches.kickoffAt, resultSource: matches.resultSource, lastSyncedAt: matches.lastSyncedAt })
    .from(matches)
    .where(or(and(eq(matches.status, "live"), sql`${matches.kickoffAt} < now() - interval '3 hours'`), and(eq(matches.resultSource, "manual"), sql`${matches.kickoffAt} > now() - interval '14 days'`)))
    .limit(20);
}

// ───────────── KPIs ─────────────

export async function kpis() {
  const [[u], [p], tiers, revenue, [picks]] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        today: sql<number>`(count(*) filter (where ${profiles.createdAt} > now() - interval '1 day'))::int`,
        week: sql<number>`(count(*) filter (where ${profiles.createdAt} > now() - interval '7 days'))::int`,
        dau: sql<number>`(count(*) filter (where ${profiles.lastSeenAt} > now() - interval '1 day'))::int`,
        wau: sql<number>`(count(*) filter (where ${profiles.lastSeenAt} > now() - interval '7 days'))::int`,
        banned: sql<number>`(count(*) filter (where ${profiles.bannedAt} is not null))::int`,
      })
      .from(profiles),
    db
      .select({
        total: sql<number>`count(*)::int`,
        week: sql<number>`(count(*) filter (where ${pools.createdAt} > now() - interval '7 days'))::int`,
        members: sql<number>`(select count(*)::int from app.pool_members)`,
      })
      .from(pools),
    db
      .select({ tier: entitlements.tier, n: sql<number>`count(distinct ${entitlements.poolId})::int` })
      .from(entitlements)
      .where(eq(entitlements.status, "active"))
      .groupBy(entitlements.tier),
    // Ingresos reales del mes: totales de las transacciones completadas de Paddle, por moneda.
    db.execute<{ currency: string; total: number; n: number }>(sql`
      select payload->'data'->'details'->'totals'->>'currency_code' as currency,
             sum((payload->'data'->'details'->'totals'->>'grand_total')::numeric / 100)::float as total,
             count(*)::int as n
      from app.payment_events
      where provider = 'paddle' and payload->>'event_type' = 'transaction.completed'
        and processed_at >= date_trunc('month', now())
      group by 1 order by 2 desc`),
    db.execute<{ week: number }>(sql`select count(*)::int as week from app.predictions where updated_at > now() - interval '7 days'`),
  ]);
  const paid = tiers.reduce((a, t) => a + t.n, 0);
  return { users: u, pools: { ...p, paid, conversion: p.total ? Math.round((paid / p.total) * 1000) / 10 : 0 }, tiers, revenue: [...revenue], picksWeek: picks.week };
}

// ───────────── Competiciones ─────────────

export function competitionsAdmin() {
  return db
    .select({
      id: competitions.id,
      slug: competitions.slug,
      name: competitions.name,
      enabled: competitions.enabled,
      seasons: sql<number>`(select count(*)::int from app.seasons s where s.competition_id = app.competitions.id)`,
      matches: sql<number>`(select count(*)::int from app.matches m join app.seasons s on s.id = m.season_id where s.competition_id = app.competitions.id)`,
      pools: sql<number>`(select count(*)::int from app.pools p join app.seasons s on s.id = p.season_id where s.competition_id = app.competitions.id)`,
    })
    .from(competitions)
    .orderBy(desc(competitions.enabled), competitions.name);
}

export async function setCompetitionEnabled(id: number, enabled: boolean) {
  await db.update(competitions).set({ enabled }).where(eq(competitions.id, id));
}

// ───────────── Quinielas ─────────────

export async function poolDetail(poolId: number) {
  const [pool] = await db
    .select({ pool: pools, season: seasons.name, competition: competitions.name })
    .from(pools)
    .innerJoin(seasons, eq(seasons.id, pools.seasonId))
    .innerJoin(competitions, eq(competitions.id, seasons.competitionId))
    .where(eq(pools.id, poolId));
  if (!pool) return null;
  const [members, ents] = await Promise.all([
    db
      .select({ userId: poolMembers.userId, role: poolMembers.role, nickname: profiles.nickname, email: profiles.email, joinedAt: poolMembers.joinedAt })
      .from(poolMembers)
      .innerJoin(profiles, eq(profiles.id, poolMembers.userId))
      .where(eq(poolMembers.poolId, poolId))
      .orderBy(poolMembers.joinedAt)
      .limit(300),
    db.select().from(entitlements).where(eq(entitlements.poolId, poolId)).orderBy(desc(entitlements.createdAt)),
  ]);
  return { ...pool, members, entitlements: ents };
}

/** Revoca (no borra) un pase: queda como reembolsado y deja de contar. */
export async function revokeEntitlement(id: number) {
  await db.update(entitlements).set({ status: "refunded", endsAt: new Date() }).where(eq(entitlements.id, id));
}

export async function adminRenamePool(poolId: number, name: string) {
  const n = name.trim().replace(/\s+/g, " ");
  if (n.length < 3 || n.length > 60) return false;
  await db.update(pools).set({ name: n }).where(eq(pools.id, poolId));
  return true;
}

/** Borra una quiniela abusiva (cascada: miembros, pronósticos, ledger, chat). */
export async function adminDeletePool(poolId: number) {
  await db.delete(pools).where(eq(pools.id, poolId));
}

// ───────────── Usuarios ─────────────

export function usersSearch(q: string) {
  const term = q.trim();
  return db
    .select({
      id: profiles.id,
      email: profiles.email,
      nickname: profiles.nickname,
      createdAt: profiles.createdAt,
      lastSeenAt: profiles.lastSeenAt,
      bannedAt: profiles.bannedAt,
      role: profiles.role,
      pools: sql<number>`(select count(*)::int from app.pool_members x where x.user_id = ${profiles.id})`,
    })
    .from(profiles)
    .where(term ? or(ilike(profiles.email, `%${term}%`), ilike(profiles.nickname, `%${term}%`)) : undefined)
    .orderBy(desc(profiles.createdAt))
    .limit(50);
}

export async function setBanned(userId: string, banned: boolean) {
  await db.update(profiles).set({ bannedAt: banned ? new Date() : null }).where(eq(profiles.id, userId));
}

export { deleteAccount as adminDeleteUser };

// ───────────── Chat ─────────────

export function recentChat(limit = 60) {
  return db
    .select({
      id: chatMessages.id,
      body: chatMessages.body,
      createdAt: chatMessages.createdAt,
      poolId: chatMessages.poolId,
      poolName: pools.name,
      userId: chatMessages.userId,
      nickname: profiles.nickname,
      bannedAt: profiles.bannedAt,
    })
    .from(chatMessages)
    .innerJoin(pools, eq(pools.id, chatMessages.poolId))
    .innerJoin(profiles, eq(profiles.id, chatMessages.userId))
    .where(isNull(chatMessages.deletedAt))
    .orderBy(desc(chatMessages.id))
    .limit(limit);
}

export async function adminDeleteMessage(id: number, adminId: string | null) {
  await db.update(chatMessages).set({ deletedAt: new Date(), deletedBy: adminId }).where(eq(chatMessages.id, id));
}

// ───────────── Pagos, leads, auditoría, sistema ─────────────

export function entitlementsList() {
  return db
    .select({ e: entitlements, poolName: pools.name })
    .from(entitlements)
    .leftJoin(pools, eq(pools.id, entitlements.poolId))
    .orderBy(desc(entitlements.createdAt))
    .limit(60);
}

export function paymentEventsList() {
  return db
    .select({
      eventId: paymentEvents.eventId,
      processedAt: paymentEvents.processedAt,
      type: sql<string>`${paymentEvents.payload}->>'event_type'`,
      txn: sql<string | null>`${paymentEvents.payload}->'data'->>'id'`,
      total: sql<string | null>`${paymentEvents.payload}->'data'->'details'->'totals'->>'grand_total'`,
      currency: sql<string | null>`${paymentEvents.payload}->'data'->'details'->'totals'->>'currency_code'`,
    })
    .from(paymentEvents)
    .orderBy(desc(paymentEvents.processedAt))
    .limit(40);
}

export function leadsList() {
  return db.select().from(commercialLeads).orderBy(desc(commercialLeads.createdAt)).limit(60);
}

export function auditList(limit = 80) {
  return db
    .select({ id: auditLog.id, action: auditLog.action, payload: auditLog.payloadJson, createdAt: auditLog.createdAt, admin: profiles.nickname })
    .from(auditLog)
    .leftJoin(profiles, eq(profiles.id, auditLog.adminId))
    .where(gte(auditLog.createdAt, sql`now() - interval '30 days'`))
    .orderBy(desc(auditLog.id))
    .limit(limit);
}

export async function systemInfo() {
  const [tables, [conn]] = await Promise.all([
    db.execute<{ name: string; size: string; rows: number }>(sql`
      select n.nspname || '.' || c.relname as name, pg_size_pretty(pg_total_relation_size(c.oid)) as size, c.reltuples::bigint as rows
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where c.relkind = 'r' and n.nspname in ('app', 'public')
      order by pg_total_relation_size(c.oid) desc limit 12`),
    db.execute<{ total: number; active: number }>(sql`select count(*)::int as total, (count(*) filter (where state = 'active'))::int as active from pg_stat_activity where datname = current_database()`),
  ]);
  return { tables: [...tables], connections: conn };
}

/** Tras cambios de membresía hechos desde el admin. */
export const refreshPoolRanking = (poolId: number) => rebuildLeaderboards([poolId]);
