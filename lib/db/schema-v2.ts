/**
 * Esquema v2 (QuiniFut) — competiciones genéricas. Vive en el esquema Postgres
 * `app` para convivir con las tablas del Mundial (`public`) hasta archivarlas.
 * Ver docs/v2/ADR-002-modelo-de-datos.md.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { profiles } from "./schema";

export const app = pgSchema("app");

const ts = (name: string) => timestamp(name, { withTimezone: true });

export const seasonStatus = app.enum("season_status", ["upcoming", "active", "finished"]);
export const stageKind = app.enum("stage_kind", ["regular", "group", "knockout", "playoff_group", "final"]);
export const matchStatusV2 = app.enum("match_status", [
  "scheduled",
  "live",
  "finished",
  "postponed",
  "cancelled",
]);
export const poolMode = app.enum("pool_mode", ["marcador", "solo_ganador"]);
export const deadlineMode = app.enum("deadline_mode", ["per_match", "per_round"]);
export const poolRole = app.enum("pool_role", ["owner", "admin", "member"]);
export const poolTier = app.enum("pool_tier", ["free", "team-20", "team-50", "team-100", "team-250", "enterprise"]);
export const entitlementSource = app.enum("entitlement_source", [
  "paddle",
  "app_store",
  "play_store",
  "invoice",
  "manual",
]);
export const entitlementStatus = app.enum("entitlement_status", ["active", "refunded", "expired"]);

// ───────────────────────── competición ─────────────────────────

export const competitions = app.table("competitions", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  countryCode: char("country_code", { length: 2 }).notNull(),
  defaultTz: text("default_tz").notNull(),
  provider: text("provider").notNull().default("api-football"),
  providerLeagueId: integer("provider_league_id").notNull(),
  enabled: boolean("enabled").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** Regla de mapeo de rondas del proveedor → fase/jornada (ver ADR-002 §5). */
export type ProviderRoundRule = {
  match: string; // regex, se evalúa sin mayúsculas ni tildes
  stage: string; // slug de la fase
  stageName: string;
  stageKind: (typeof stageKind.enumValues)[number];
  twoLegged?: boolean;
  round: string; // slug de la jornada; admite $1
  name: string; // nombre visible; admite $1
  order?: number; // orden de la jornada si no hay $1 numérico
};

export const seasons = app.table(
  "seasons",
  {
    id: serial("id").primaryKey(),
    competitionId: integer("competition_id")
      .notNull()
      .references(() => competitions.id),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    providerSeason: integer("provider_season").notNull(),
    providerRounds: jsonb("provider_rounds").$type<ProviderRoundRule[]>().notNull(),
    status: seasonStatus("status").notNull().default("upcoming"),
    startsOn: text("starts_on"),
    endsOn: text("ends_on"),
  },
  (t) => [unique("seasons_comp_slug").on(t.competitionId, t.slug)],
);

export const stages = app.table(
  "stages",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    kind: stageKind("kind").notNull(),
    twoLegged: boolean("two_legged").notNull().default(false),
    orderIndex: smallint("order_index").notNull(),
  },
  (t) => [unique("stages_season_slug").on(t.seasonId, t.slug)],
);

export const rounds = app.table(
  "rounds",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    stageId: integer("stage_id")
      .notNull()
      .references(() => stages.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    orderIndex: smallint("order_index").notNull(),
  },
  (t) => [unique("rounds_season_slug").on(t.seasonId, t.slug)],
);

export const teams = app.table("teams", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  colorPrimary: text("color_primary").notNull().default("#1f2937"),
  colorSecondary: text("color_secondary").notNull().default("#f9fafb"),
  countryCode: char("country_code", { length: 2 }),
  providerTeamId: integer("provider_team_id").unique(),
  /** Ruta del escudo en R2 sin tamaño ni extensión: `crests/{id}` → `{base}/crests/{id}-{64|128|256}.webp`. */
  crestPath: text("crest_path"),
});

export const teamAliases = app.table(
  "team_aliases",
  {
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    alias: text("alias").notNull(),
    source: text("source").notNull(),
  },
  (t) => [primaryKey({ columns: [t.source, t.alias] })],
);

export const matches = app.table(
  "matches",
  {
    id: serial("id").primaryKey(),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    stageId: integer("stage_id")
      .notNull()
      .references(() => stages.id, { onDelete: "cascade" }),
    roundId: integer("round_id")
      .notNull()
      .references(() => rounds.id, { onDelete: "cascade" }),
    leg: smallint("leg"),
    tieKey: text("tie_key"),
    homeTeamId: integer("home_team_id").references(() => teams.id),
    awayTeamId: integer("away_team_id").references(() => teams.id),
    kickoffAt: ts("kickoff_at").notNull(),
    status: matchStatusV2("status").notNull().default("scheduled"),
    // Marcador a los 90' (+ añadido): es lo que se puntúa.
    homeScore: smallint("home_score"),
    awayScore: smallint("away_score"),
    // Informativo (no puntúa).
    homeScoreEt: smallint("home_score_et"),
    awayScoreEt: smallint("away_score_et"),
    homePens: smallint("home_pens"),
    awayPens: smallint("away_pens"),
    minute: smallint("minute"),
    phase: text("phase"),
    providerFixtureId: integer("provider_fixture_id").unique(),
    resultSource: text("result_source").notNull().default("auto"),
    lastSyncedAt: ts("last_synced_at"),
  },
  (t) => [
    index("matches_season_kickoff_idx").on(t.seasonId, t.kickoffAt),
    index("matches_round_idx").on(t.roundId),
    index("matches_live_idx").on(t.status).where(sql`status = 'live'`),
  ],
);

export const standings = app.table(
  "standings",
  {
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id, { onDelete: "cascade" }),
    stageId: integer("stage_id")
      .notNull()
      .references(() => stages.id, { onDelete: "cascade" }),
    groupLabel: text("group_label").notNull().default(""),
    teamId: integer("team_id")
      .notNull()
      .references(() => teams.id),
    position: smallint("position").notNull(),
    played: smallint("played").notNull().default(0),
    won: smallint("won").notNull().default(0),
    drawn: smallint("drawn").notNull().default(0),
    lost: smallint("lost").notNull().default(0),
    goalsFor: smallint("goals_for").notNull().default(0),
    goalsAgainst: smallint("goals_against").notNull().default(0),
    points: smallint("points").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.seasonId, t.stageId, t.groupLabel, t.teamId] })],
);

// ───────────────────────── quinielas ─────────────────────────

export const pools = app.table(
  "pools",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    seasonId: integer("season_id")
      .notNull()
      .references(() => seasons.id),
    mode: poolMode("mode").notNull(),
    deadlineMode: deadlineMode("deadline_mode").notNull().default("per_match"),
    isPublic: boolean("is_public").notNull().default(false),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => profiles.id),
    inviteToken: text("invite_token").notNull().unique(),
    joinCode: text("join_code").notNull().unique(),
    logoUrl: text("logo_url"),
    brandLogoUrl: text("brand_logo_url"),
    brandLogoLightUrl: text("brand_logo_light_url"),
    announcement: text("announcement"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("pools_season_idx").on(t.seasonId)],
);

export const poolDepartments = app.table(
  "pool_departments",
  {
    id: serial("id").primaryKey(),
    poolId: integer("pool_id")
      .notNull()
      .references(() => pools.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    emoji: text("emoji"),
    color: text("color"),
  },
  (t) => [unique("pool_departments_name").on(t.poolId, t.name)],
);

export const poolMembers = app.table(
  "pool_members",
  {
    poolId: integer("pool_id")
      .notNull()
      .references(() => pools.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: poolRole("role").notNull().default("member"),
    departmentId: integer("department_id").references(() => poolDepartments.id, {
      onDelete: "set null",
    }),
    joinedAt: ts("joined_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.poolId, t.userId] }), index("pool_members_user_idx").on(t.userId)],
);

export const poolSponsors = app.table(
  "pool_sponsors",
  {
    id: serial("id").primaryKey(),
    poolId: integer("pool_id")
      .notNull()
      .references(() => pools.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    storagePath: text("storage_path").notNull(),
    alt: text("alt"),
    linkUrl: text("link_url"),
    orderIndex: smallint("order_index").notNull().default(0),
  },
  (t) => [index("pool_sponsors_pool_idx").on(t.poolId, t.orderIndex)],
);

// ───────────────────────── pronósticos y puntos ─────────────────────────

export const predictions = app.table(
  "predictions",
  {
    poolId: integer("pool_id")
      .notNull()
      .references(() => pools.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    matchId: integer("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    homeScore: smallint("home_score"),
    awayScore: smallint("away_score"),
    outcome: char("outcome", { length: 1 }),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.poolId, t.userId, t.matchId] }),
    index("predictions_match_idx").on(t.matchId),
    check(
      "predictions_shape",
      sql`(outcome is null and home_score between 0 and 30 and away_score between 0 and 30)
          or (outcome in ('H','D','A') and home_score is null and away_score is null)`,
    ),
  ],
);

export const pointsLedger = app.table(
  "points_ledger",
  {
    poolId: integer("pool_id")
      .notNull()
      .references(() => pools.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    matchId: integer("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    points: smallint("points").notNull(),
    tier: text("tier").notNull(),
    exact: boolean("exact").notNull().default(false),
    computedAt: ts("computed_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.poolId, t.userId, t.matchId] }), index("points_ledger_match_idx").on(t.matchId)],
);

export const poolLeaderboard = app.table(
  "pool_leaderboard",
  {
    poolId: integer("pool_id")
      .notNull()
      .references(() => pools.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    points: integer("points").notNull().default(0),
    exactCount: integer("exact_count").notNull().default(0),
    hitCount: integer("hit_count").notNull().default(0),
    rank: integer("rank").notNull(),
    /** Puesto antes del último partido puntuado (flechas ▲▼). */
    prevRank: integer("prev_rank"),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.poolId, t.userId] }), index("pool_leaderboard_rank_idx").on(t.poolId, t.rank)],
);

// ───────────────────────── pagos ─────────────────────────

export const entitlements = app.table(
  "entitlements",
  {
    id: serial("id").primaryKey(),
    poolId: integer("pool_id").references(() => pools.id, { onDelete: "set null" }),
    userId: uuid("user_id").references(() => profiles.id, { onDelete: "set null" }),
    tier: poolTier("tier").notNull(),
    source: entitlementSource("source").notNull(),
    externalId: text("external_id").notNull(),
    seasonId: integer("season_id").references(() => seasons.id),
    status: entitlementStatus("status").notNull().default("active"),
    startsAt: ts("starts_at").notNull().defaultNow(),
    endsAt: ts("ends_at"),
    legacyLeagueId: integer("legacy_league_id"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [unique("entitlements_source_ext").on(t.source, t.externalId), index("entitlements_pool_idx").on(t.poolId)],
);

export const paymentEvents = app.table(
  "payment_events",
  {
    provider: text("provider").notNull(),
    eventId: text("event_id").notNull(),
    payload: jsonb("payload").notNull(),
    processedAt: ts("processed_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.eventId] })],
);

export const chatMessages = app.table(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    poolId: integer("pool_id")
      .notNull()
      .references(() => pools.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
    deletedAt: ts("deleted_at"),
    deletedBy: uuid("deleted_by").references(() => profiles.id, { onDelete: "set null" }),
  },
  (t) => [index("chat_messages_pool_idx").on(t.poolId, t.createdAt)],
);

/** Preferencias de usuario de la v2 (profiles es de la v1 y no se altera). */
export const userSettings = app.table("user_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => profiles.id, { onDelete: "cascade" }),
  favoriteTeamId: integer("favorite_team_id").references(() => teams.id, { onDelete: "set null" }),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});
