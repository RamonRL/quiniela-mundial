CREATE TABLE "app"."user_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"favorite_team_id" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "app"."pool_leaderboard" ADD COLUMN "prev_rank" integer;--> statement-breakpoint
ALTER TABLE "app"."teams" ADD COLUMN "crest_path" text;--> statement-breakpoint
ALTER TABLE "app"."user_settings" ADD CONSTRAINT "user_settings_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app"."user_settings" ADD CONSTRAINT "user_settings_favorite_team_id_teams_id_fk" FOREIGN KEY ("favorite_team_id") REFERENCES "app"."teams"("id") ON DELETE set null ON UPDATE no action;