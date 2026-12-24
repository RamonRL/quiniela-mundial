# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

QuiniFut (quinifut.com): quinielas de Liga MX (y Centroamérica, deshabilitada) para grupos y empresas. Each pool predicts every match of a round (score or winner-only mode); points come from real results synced from API-Football. Formerly "Quiniela Mundial 2026" (archived at tag `mundial-2026`).

## v2 (QuiniFut) — live since 2026-12-24 (`main` = production)

The repo is being turned into **QuiniFut** (Liga MX + Centroamérica). Plan and decisions: `docs/v2/PLAN.md` and ADRs in `docs/v2/`; status in `PROGRESS.md`. The v1 code has been removed (only `lib/db/schema.ts` stays declared). Launch runbook and pending steps: `docs/v2/LANZAMIENTO.md`.

- **Schema**: v2 tables live in the Postgres schema `app` (`lib/db/schema-v2.ts`). `lib/db/schema.ts` (v1, `public`) stays declared so drizzle-kit never generates DROPs. Use `pnpm db:generate` + `pnpm db:migrate` (never `db:push`: production is shared with the v1 archive). Check every generated migration has no DROP/ALTER on `public`.
- **Environments**: `.env.local` points to **staging** (`quinifut-staging`). Never point local at production (`.env.prod.backup`). Vercel preview vars for branch `v2` → staging + Paddle sandbox; production-only vars are not exposed to previews.
- **Domain code**: `lib/v2/` (pools, predictions, sync, scoring persistence, provider mapping, R2 publishing). Pure logic has Vitest tests and must not import `@/lib/db`.
- **Scoring**: `lib/scoring/quiniela.ts` (fixed rules, 90' score). Same function runs on server (ledger) and client (provisional points).
- **Live data**: never `router.refresh()` per event. The sync publishes JSON to R2 (`data-staging.quinifut.com` / `data.quinifut.com`, cached by Cloudflare); clients poll it.
- **Scripts**: `pnpm db:v2:seed-season <comp> <season>`, `pnpm db:v2:sync [--once|--until ISO]`, `scripts/v2/check-coverage.ts`.
- **Content rule**: no betting/prize vocabulary anywhere (`docs/v2/PUBLICIDAD.md`); user texts go through `containsMoneyOrPrize`.
- **Drizzle raw SQL gotcha**: don't pass `Date` objects inside raw `sql\`\`` templates (postgres.js fails); use column operators (`gte`, `lte`) or `.toISOString()`.
- **BD y Supavisor**: `lib/db/index.ts` limita las consultas en vuelo a `max` con un semáforo. Sin él, más consultas simultáneas que conexiones se quedan colgadas para siempre con Supavisor en modo transacción. No lo quites ni subas `max` sin repetir `loadtest/navigate.js`.
- **Caché por quiniela**: ranking y actividad van por `cachedPerPool` (`lib/v2/pool-cache.ts`, 30 s, tag `pool:<id>`); `rebuildLeaderboards` y `joinPool` invalidan. Lo que sea igual para todos los miembros, por ahí.
- **Pronósticos en el cliente**: siempre por `useMyPicks` (`components/v2/use-picks.ts`), una sola cola por persona y quiniela con lo pendiente en localStorage. No crees otra `PickQueue`: dos colas se pisan.
- **Páginas públicas en caché**: con segmentos dinámicos, `revalidate` solo no basta; hace falta `generateStaticParams`. Comprueba con `curl -I` que no devuelvan `no-store`. Lo que cambia con sesión se decide en cliente (`in-data-[in]:`).
- **Peso**: en páginas públicas no importes de `components/v2/shell.tsx` (arrastra todo el menú). Sentry se carga bajo demanda (`instrumentation-client.ts`), no lo importes en componentes cliente.
- **UI v2**: `components/v2/*` (shell, `Crest`, `Mascot`, ranking, hero, winner-picker…). Escudos: `teams.crest_path` → WebP en R2 (`pnpm db:v2:crests`). Textos en español (es-MX), sin detección de idioma; los componentes cliente solo reciben los namespaces de `CLIENT_NAMESPACES` (`app/[locale]/layout.tsx`).
- **Admin v2**: `/gestion` (no el `/admin` de la v1) y MCP de operación en `/api/admin/mcp` (token `MCP_ADMIN_TOKEN`). Acciones auditadas.
- **Drizzle subquery gotcha**: in single-table selects `${table.col}` renders UNQUALIFIED (`"id"`); inside a raw correlated subquery it binds to the inner table. Write the qualified name (`app.pools.id`). Also computed fields have no alias: order by position (`sql`4 desc``).

## Commands

```bash
pnpm dev               # dev server (Turbopack)
pnpm build             # production build
pnpm typecheck         # tsc --noEmit
pnpm lint              # ESLint
pnpm test              # Vitest
pnpm audit:vocabulary  # no betting/prize words in texts (CI)

pnpm db:generate       # SQL migration from schema changes (check: no DROP/ALTER on public)
pnpm db:migrate        # apply pending migrations (never db:push)
pnpm db:v2:seed-season liga-mx apertura-2026
pnpm db:v2:sync [--once|--until ISO]
pnpm db:v2:crests [--all]
```

The `db:v2:*` aliases load `.env.local` (staging). For production use `pnpm tsx --env-file=.env.launch …` (LANZAMIENTO.md).

## Architecture

### Routes (`app/[locale]/`, next-intl, only `es`, no prefix)
- `(v2)/` — authenticated app: `/quinielas`, `/quinielas/[poolId]` (home, jornada, ranking, jugador, chat, ajustes, plan), `/cuenta`, `/i/[code]`.
- `(v2-public)/` — landing, `/quiniela-liga-mx`, legal, FAQ and per-competition public pages (`/[competition]/calendario|tabla|jornada|partido|liguilla|estadisticas`), ISR.
- `(gestion)/gestion` — admin v2. `(auth)/` — login (email OTP, 6–8 digits).
- `app/api/v2/*` — picks, Paddle webhook, crons (`vercel.json`: sync every minute, seed daily), share image. `app/api/admin/mcp` — MCP.
- `lib/supabase/middleware.ts` — public paths and session check (`getClaims()`, fail-open). `next.config.ts` — 301s from quinielamundial.es (Mundial content → static archive).

### Auth & roles
`lib/auth/guards.ts`: `getCurrentUser()` (creates `profiles` row, syncs role from `ADMIN_EMAILS`), `requireUser()`, `requireAdmin()` (→ `/quinielas` if not admin). Identity lives in `public.profiles` (shared with v1); everything else in schema `app`.

### Database
`lib/db/index.ts`: one `postgres` client on `globalThis`, Drizzle `casing: "snake_case"`, query semaphore (see above). `DATABASE_URL` = transaction pooler (runtime), `DATABASE_DIRECT_URL` = session pooler (migrations). Drizzle queries bypass RLS; `supabase/setup-v2.sql` locks `app` for anon/authenticated.

### Server Actions pattern
Each mutating page directory has an `actions.ts` (`"use server"`): guard first, DB work via `lib/v2/*`, typed result. Admin actions write to `audit_log` via `lib/admin/audit.ts`.

### Path alias
`@/` resolves to the repository root (`tsconfig.json`, `vitest.config.ts`).

### Supabase clients
`createSupabaseServerClient()` (Server Components / Actions / Route Handlers), `createSupabaseServiceClient()` (service role: Storage uploads, admin). No browser client: the app talks to Supabase only from the server.
