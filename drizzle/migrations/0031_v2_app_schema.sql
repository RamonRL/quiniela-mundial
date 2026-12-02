CREATE SCHEMA "app";
--> statement-breakpoint
CREATE TYPE "app"."deadline_mode" AS ENUM('per_match', 'per_round');--> statement-breakpoint
CREATE TYPE "app"."entitlement_source" AS ENUM('paddle', 'app_store', 'play_store', 'invoice', 'manual');--> statement-breakpoint
CREATE TYPE "app"."entitlement_status" AS ENUM('active', 'refunded', 'expired');--> statement-breakpoint
CREATE TYPE "app"."match_status" AS ENUM('scheduled', 'live', 'finished', 'postponed', 'cancelled');--> statement-breakpoint
CREATE TYPE "app"."pool_mode" AS ENUM('marcador', 'solo_ganador');--> statement-breakpoint
CREATE TYPE "app"."pool_role" AS ENUM('owner', 'admin', 'member');--> statement-breakpoint
CREATE TYPE "app"."pool_tier" AS ENUM('free', 'team-20', 'team-50', 'team-100', 'team-250', 'enterprise');--> statement-breakpoint
CREATE TYPE "app"."season_status" AS ENUM('upcoming', 'active', 'finished');--> statement-breakpoint
CREATE TYPE "app"."stage_kind" AS ENUM('regular', 'group', 'knockout', 'playoff_group', 'final');--> statement-breakpoint
CREATE TABLE "app"."chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"pool_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"deleted_by" uuid
);
--> statement-breakpoint
CREATE TABLE "app"."competitions" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"country_code" char(2) NOT NULL,
	"default_tz" text NOT NULL,
	"provider" text DEFAULT 'api-football' NOT NULL,
	"provider_league_id" integer NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "competitions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "app"."entitlements" (
	"id" serial PRIMARY KEY NOT NULL,
	"pool_id" integer,
	"user_id" uuid,
	"tier" "app"."pool_tier" NOT NULL,
	"source" "app"."entitlement_source" NOT NULL,
	"external_id" text NOT NULL,
	"season_id" integer,
	"status" "app"."entitlement_status" DEFAULT 'active' NOT NULL,
	"starts_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone,
	"legacy_league_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "entitlements_source_ext" UNIQUE("source","external_id")
);
--> statement-breakpoint
CREATE TABLE "app"."matches" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer NOT NULL,
	"stage_id" integer NOT NULL,
	"round_id" integer NOT NULL,
	"leg" smallint,
	"tie_key" text,
	"home_team_id" integer,
	"away_team_id" integer,
	"kickoff_at" timestamp with time zone NOT NULL,
	"status" "app"."match_status" DEFAULT 'scheduled' NOT NULL,
	"home_score" smallint,
	"away_score" smallint,
	"home_score_et" smallint,
	"away_score_et" smallint,
	"home_pens" smallint,
	"away_pens" smallint,
	"minute" smallint,
	"phase" text,
	"provider_fixture_id" integer,
	"result_source" text DEFAULT 'auto' NOT NULL,
	"last_synced_at" timestamp with time zone,
	CONSTRAINT "matches_provider_fixture_id_unique" UNIQUE("provider_fixture_id")
);
--> statement-breakpoint
CREATE TABLE "app"."payment_events" (
	"provider" text NOT NULL,
	"event_id" text NOT NULL,
	"payload" jsonb NOT NULL,
	"processed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_events_provider_event_id_pk" PRIMARY KEY("provider","event_id")
);
--> statement-breakpoint
CREATE TABLE "app"."points_ledger" (
	"pool_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"match_id" integer NOT NULL,
	"points" smallint NOT NULL,
	"tier" text NOT NULL,
	"exact" boolean DEFAULT false NOT NULL,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "points_ledger_pool_id_user_id_match_id_pk" PRIMARY KEY("pool_id","user_id","match_id")
);
--> statement-breakpoint
CREATE TABLE "app"."pool_departments" (
	"id" serial PRIMARY KEY NOT NULL,
	"pool_id" integer NOT NULL,
	"name" text NOT NULL,
	"emoji" text,
	"color" text,
	CONSTRAINT "pool_departments_name" UNIQUE("pool_id","name")
);
--> statement-breakpoint
CREATE TABLE "app"."pool_leaderboard" (
	"pool_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"exact_count" integer DEFAULT 0 NOT NULL,
	"hit_count" integer DEFAULT 0 NOT NULL,
	"rank" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pool_leaderboard_pool_id_user_id_pk" PRIMARY KEY("pool_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "app"."pool_members" (
	"pool_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "app"."pool_role" DEFAULT 'member' NOT NULL,
	"department_id" integer,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pool_members_pool_id_user_id_pk" PRIMARY KEY("pool_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "app"."pool_sponsors" (
	"id" serial PRIMARY KEY NOT NULL,
	"pool_id" integer NOT NULL,
	"image_url" text NOT NULL,
	"storage_path" text NOT NULL,
	"alt" text,
	"link_url" text,
	"order_index" smallint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app"."pools" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"season_id" integer NOT NULL,
	"mode" "app"."pool_mode" NOT NULL,
	"deadline_mode" "app"."deadline_mode" DEFAULT 'per_match' NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"owner_id" uuid NOT NULL,
	"invite_token" text NOT NULL,
	"join_code" text NOT NULL,
	"logo_url" text,
	"brand_logo_url" text,
	"brand_logo_light_url" text,
	"announcement" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pools_invite_token_unique" UNIQUE("invite_token"),
	CONSTRAINT "pools_join_code_unique" UNIQUE("join_code")
);
--> statement-breakpoint
CREATE TABLE "app"."predictions" (
	"pool_id" integer NOT NULL,
	"user_id" uuid NOT NULL,
	"match_id" integer NOT NULL,
	"home_score" smallint,
	"away_score" smallint,
	"outcome" char(1),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "predictions_pool_id_user_id_match_id_pk" PRIMARY KEY("pool_id","user_id","match_id"),
	CONSTRAINT "predictions_shape" CHECK ((outcome is null and home_score between 0 and 30 and away_score between 0 and 30)
          or (outcome in ('H','D','A') and home_score is null and away_score is null))
);
--> statement-breakpoint
CREATE TABLE "app"."rounds" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer NOT NULL,
	"stage_id" integer NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"order_index" smallint NOT NULL,
	CONSTRAINT "rounds_season_slug" UNIQUE("season_id","slug")
);
--> statement-breakpoint
CREATE TABLE "app"."seasons" (
	"id" serial PRIMARY KEY NOT NULL,
	"competition_id" integer NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"provider_season" integer NOT NULL,
	"provider_rounds" jsonb NOT NULL,
	"status" "app"."season_status" DEFAULT 'upcoming' NOT NULL,
	"starts_on" text,
	"ends_on" text,
	CONSTRAINT "seasons_comp_slug" UNIQUE("competition_id","slug")
);
--> statement-breakpoint
CREATE TABLE "app"."stages" (
	"id" serial PRIMARY KEY NOT NULL,
	"season_id" integer NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"kind" "app"."stage_kind" NOT NULL,
	"two_legged" boolean DEFAULT false NOT NULL,
	"order_index" smallint NOT NULL,
	CONSTRAINT "stages_season_slug" UNIQUE("season_id","slug")
);
--> statement-breakpoint
CREATE TABLE "app"."standings" (
	"season_id" integer NOT NULL,
	"stage_id" integer NOT NULL,
	"group_label" text DEFAULT '' NOT NULL,
	"team_id" integer NOT NULL,
	"position" smallint NOT NULL,
	"played" smallint DEFAULT 0 NOT NULL,
	"won" smallint DEFAULT 0 NOT NULL,
	"drawn" smallint DEFAULT 0 NOT NULL,
	"lost" smallint DEFAULT 0 NOT NULL,
	"goals_for" smallint DEFAULT 0 NOT NULL,
	"goals_against" smallint DEFAULT 0 NOT NULL,
	"points" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "standings_season_id_stage_id_group_label_team_id_pk" PRIMARY KEY("season_id","stage_id","group_label","team_id")
);
--> statement-breakpoint
CREATE TABLE "app"."team_aliases" (
	"team_id" integer NOT NULL,
	"alias" text NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "team_aliases_source_alias_pk" PRIMARY KEY("source","alias")
);
--> statement-breakpoint
CREATE TABLE "app"."teams" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"color_primary" text DEFAULT '#1f2937' NOT NULL,
	"color_secondary" text DEFAULT '#f9fafb' NOT NULL,
	"country_code" char(2),
	"provider_team_id" integer,
	CONSTRAINT "teams_slug_unique" UNIQUE("slug"),
	CONSTRAINT "teams_provider_team_id_unique" UNIQUE("provider_team_id")
);
--> statement-breakpoint
ALTER TABLE "app"."chat_messages" ADD CONSTRAINT "chat_messages_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."chat_messages" ADD CONSTRAINT "chat_messages_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."chat_messages" ADD CONSTRAINT "chat_messages_deleted_by_profiles_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."entitlements" ADD CONSTRAINT "entitlements_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."entitlements" ADD CONSTRAINT "entitlements_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."entitlements" ADD CONSTRAINT "entitlements_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "app"."seasons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."matches" ADD CONSTRAINT "matches_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "app"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."matches" ADD CONSTRAINT "matches_stage_id_stages_id_fk" FOREIGN KEY ("stage_id") REFERENCES "app"."stages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."matches" ADD CONSTRAINT "matches_round_id_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "app"."rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."matches" ADD CONSTRAINT "matches_home_team_id_teams_id_fk" FOREIGN KEY ("home_team_id") REFERENCES "app"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."matches" ADD CONSTRAINT "matches_away_team_id_teams_id_fk" FOREIGN KEY ("away_team_id") REFERENCES "app"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."points_ledger" ADD CONSTRAINT "points_ledger_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."points_ledger" ADD CONSTRAINT "points_ledger_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."points_ledger" ADD CONSTRAINT "points_ledger_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "app"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pool_departments" ADD CONSTRAINT "pool_departments_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pool_leaderboard" ADD CONSTRAINT "pool_leaderboard_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pool_leaderboard" ADD CONSTRAINT "pool_leaderboard_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pool_members" ADD CONSTRAINT "pool_members_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pool_members" ADD CONSTRAINT "pool_members_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pool_members" ADD CONSTRAINT "pool_members_department_id_pool_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "app"."pool_departments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pool_sponsors" ADD CONSTRAINT "pool_sponsors_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pools" ADD CONSTRAINT "pools_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "app"."seasons"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."pools" ADD CONSTRAINT "pools_owner_id_profiles_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."predictions" ADD CONSTRAINT "predictions_pool_id_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "app"."pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."predictions" ADD CONSTRAINT "predictions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."predictions" ADD CONSTRAINT "predictions_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "app"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."rounds" ADD CONSTRAINT "rounds_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "app"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."rounds" ADD CONSTRAINT "rounds_stage_id_stages_id_fk" FOREIGN KEY ("stage_id") REFERENCES "app"."stages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."seasons" ADD CONSTRAINT "seasons_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "app"."competitions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."stages" ADD CONSTRAINT "stages_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "app"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."standings" ADD CONSTRAINT "standings_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "app"."seasons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."standings" ADD CONSTRAINT "standings_stage_id_stages_id_fk" FOREIGN KEY ("stage_id") REFERENCES "app"."stages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."standings" ADD CONSTRAINT "standings_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "app"."teams"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."team_aliases" ADD CONSTRAINT "team_aliases_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "app"."teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_messages_pool_idx" ON "app"."chat_messages" USING btree ("pool_id","created_at");--> statement-breakpoint
CREATE INDEX "entitlements_pool_idx" ON "app"."entitlements" USING btree ("pool_id");--> statement-breakpoint
CREATE INDEX "matches_season_kickoff_idx" ON "app"."matches" USING btree ("season_id","kickoff_at");--> statement-breakpoint
CREATE INDEX "matches_round_idx" ON "app"."matches" USING btree ("round_id");--> statement-breakpoint
CREATE INDEX "matches_live_idx" ON "app"."matches" USING btree ("status") WHERE status = 'live';--> statement-breakpoint
CREATE INDEX "points_ledger_match_idx" ON "app"."points_ledger" USING btree ("match_id");--> statement-breakpoint
CREATE INDEX "pool_leaderboard_rank_idx" ON "app"."pool_leaderboard" USING btree ("pool_id","rank");--> statement-breakpoint
CREATE INDEX "pool_members_user_idx" ON "app"."pool_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "pool_sponsors_pool_idx" ON "app"."pool_sponsors" USING btree ("pool_id","order_index");--> statement-breakpoint
CREATE INDEX "pools_season_idx" ON "app"."pools" USING btree ("season_id");--> statement-breakpoint
CREATE INDEX "predictions_match_idx" ON "app"."predictions" USING btree ("match_id");