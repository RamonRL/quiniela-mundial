# ADR-002 — Modelo de datos genérico de competiciones

Estado: **propuesto** · 2026-12-02 · D1 decidida: pronósticos **por quiniela**, reglas **fijas para toda la app**

## 1. Contexto

El esquema v1 (`lib/db/schema.ts`) asume un único torneo: `matchStage` es un enum fijo (`group, r32 … final`), `groups`/`group_standings` son los 12 grupos del Mundial, hay 6 tablas de predicción con clave `(userId, leagueId, …)` y `scoring_rules` mezcla reglas de grupos, bracket, bota de oro y especiales. Añadir Liga MX en ese esquema exigiría código nuevo en cada capa.

## 2. Decisión

1. Las tablas v2 viven en un **esquema Postgres nuevo, `app`** (`pgSchema("app")` en Drizzle). Así conviven con las del Mundial en `public` sin colisiones de nombre (`matches`, `teams`, `points_ledger`, `chat_messages`…) y el archivo del Mundial sigue funcionando hasta que decidamos retirarlo (D5). **No se borra nada de `public` en la Fase 1.**
2. Se **reutiliza `public.profiles`** (misma PK que `auth.users`), así que los usuarios existentes entran con su cuenta sin migración.
3. La estructura de una competición se describe con **datos**: competición → temporada → fase → jornada → partido, y el mapeo al proveedor va en configuración JSON por temporada.
4. Se puntúa **solo el resultado al final del tiempo reglamentario (90' + añadido)**, sin prórroga ni penaltis, en ambos modos. Es el estándar de las quinielas mexicanas, simplifica las reglas y evita el caso "empate → penaltis" de la v1. *Si quieres puntuar prórroga o penaltis en finales, dímelo.*

## 3. Esquema

```text
app.competitions        id, slug ('liga-mx'), name, short_name, country_code ('MX'),
                        default_tz ('America/Mexico_City'), provider ('api-football'),
                        provider_league_id (262), enabled bool, created_at
app.seasons             id, competition_id, slug ('clausura-2027'), name ('Clausura 2027'),
                        provider_season (2026), status ('upcoming'|'active'|'finished'),
                        starts_on, ends_on,
                        provider_rounds_json                           -- ver §5
app.stages              id, season_id, slug ('regular','play-in','liguilla'), name,
                        kind ('regular'|'group'|'knockout'|'playoff_group'|'final'),
                        two_legged bool, order_index
app.rounds              id, season_id, stage_id, slug ('jornada-1','cuartos-ida'),
                        name, order_index        -- cierre por jornada = min(kickoff_at) de sus partidos
app.teams               id, slug ('america'), name, short_name ('AME'),
                        color_primary, color_secondary,               -- avatar genérico, SIN logos
                        country_code, provider_team_id unique
app.team_aliases        team_id, alias, source  ('api-football'|'manual'), unique(source, alias)
app.matches             id, season_id, stage_id, round_id, leg (1|2|null), tie_key (ida/vuelta),
                        home_team_id, away_team_id (nullable hasta definir cruces),
                        kickoff_at, status ('scheduled'|'live'|'finished'|'postponed'|'cancelled'),
                        home_score, away_score,                       -- 90'
                        home_score_et, away_score_et, home_pens, away_pens,  -- informativo
                        minute, phase, provider_fixture_id unique,
                        result_source ('auto'|'manual'), last_synced_at
app.standings           season_id, stage_id, group_label (nullable), team_id, position,
                        played, won, drawn, lost, goals_for, goals_against, points,
                        PK(season_id, stage_id, group_label, team_id)

app.pools               id, name, season_id, mode ('marcador'|'solo_ganador'),
                        is_public bool default false, owner_id → profiles,
                        invite_token unique, join_code unique, logo_url, brand_logo_url,
                        brand_logo_light_url, announcement, created_at,
                        deadline_mode ('per_match'|'per_round')       -- elegido al crear, inmutable
app.pool_members        pool_id, user_id, role ('owner'|'admin'|'member'), department_id,
                        joined_at, PK(pool_id, user_id)
app.pool_departments    id, pool_id, name, emoji, color, unique(pool_id, name)
app.pool_sponsors       id, pool_id, image_url, storage_path, alt, link_url, order_index

app.predictions         pool_id, user_id, match_id,
                        home_score smallint null, away_score smallint null,   -- modo marcador
                        outcome char(1) null check in ('H','D','A'),          -- modo solo_ganador
                        updated_at,
                        PK(pool_id, user_id, match_id)
app.points_ledger       pool_id, user_id, match_id, points, tier text, exact bool,
                        computed_at, PK(pool_id, user_id, match_id)          -- idempotente
app.pool_leaderboard    pool_id, user_id, points, exact_count, hit_count, predicted_count,
                        rank, updated_at, PK(pool_id, user_id)               -- materializado

app.entitlements        ver ADR-004
app.payment_events      provider, event_id, payload, processed_at, unique(provider, event_id)
app.chat_messages       id, pool_id, user_id, body, created_at, deleted_at, deleted_by
```

Índices principales: `matches(season_id, kickoff_at)`, `matches(status) where status='live'`, `predictions(match_id)` (para el scoring), `pool_members(user_id)`, `pool_leaderboard(pool_id, rank)`.

Se mantienen en `public` (adaptadas cuando haga falta): `profiles`, `audit_log`, `rate_limits`, `backup_runs`, `patch_notes`, `commercial_leads`, `pending_payments` (flujo de factura), `app_settings`. Cambios en `profiles`: `league_id` deja de usarse (la quiniela activa se guarda en una cookie o en una columna nueva, `active_pool_id`), y se añaden `deleted_at` (borrado de cuenta) y `locale`.

**Se retiran de la v2** (quedan en `public` para el archivo): `leagues`, `league_*`, `groups`, `group_standings`, `teams`, `players`, `matchdays`, `matches`, `match_scorers`, `pending_scorers`, `pred_*`, `special_predictions`, `scoring_rules`, `points_ledger`, `chat_messages`, `news_articles`, `minigame_scores`.

### Reglas de puntuación
**Fijas para toda la app** (D1): sin tabla `scoring_rules` editable ni ajustes por quiniela. Constantes en código (`lib/scoring/defaults.ts`). Un cambio de reglas = deploy + `recomputeAll` (script).

| Modo | Acierto | Puntos |
|---|---|---|
| marcador | Marcador exacto | 5 |
| marcador | Ganador/empate + goles de un equipo | 3 |
| marcador | Ganador/empate | 2 |
| marcador | Goles de un equipo | 1 |
| solo_ganador | L/E/V correcto | 1 |

*(Son los tiers de grupos de la v1. En solo_ganador propongo 1 punto en lugar de 3: con un único tipo de acierto el valor absoluto da igual, y 1 se lee mejor ("aciertos"). Confírmalo.)*

## 4. D1 — Pronósticos por quiniela (decidido)

- Cada pronóstico pertenece a `(pool, user, match)`, como en la v1. Si estás en 3 quinielas, pronosticas en cada una. La UI ofrece **"copiar mis pronósticos de otra quiniela"** para la jornada: un `INSERT … SELECT` de un solo clic, sin coste de servidor apreciable.
- Reglas iguales en todas las quinielas. Lo único configurable por quiniela, al crearla, es el **modo** (`marcador`/`solo_ganador`) y el **cierre** (`per_match`: hasta el inicio de cada partido; `per_round`: hasta el primer partido de la jornada). El cierre se comprueba en el `UPSERT` (SQL), no en el cliente.
- Coste: el scoring de un partido escribe 1 fila por membresía que pronosticó, no por usuario. Con 200k membresías activas son ~200k filas en lotes. Está dentro de lo que mide la prueba de carga (ADR-001 §6).
- Entrar tarde: se empieza con 0 en esa quiniela. Lo pasado no se puede pronosticar.

## 5. Añadir una liga = configuración

`seasons.provider_rounds_json` describe cómo mapear los nombres de ronda de API-Football a fases y jornadas. Ojo: **en API-Football la "season" es el año de inicio** (Liga MX `season=2026` incluye Apertura 2026 **y** Clausura 2027), y las rondas se llaman `"Clausura - 1"`, etc.

```json
{
  "rounds": [
    { "match": "^Clausura - (\\d+)$",      "stage": "regular",  "round": "jornada-$1", "name": "Jornada $1" },
    { "match": "^Clausura - Play-In",       "stage": "play-in",  "round": "play-in",    "name": "Play-In" },
    { "match": "^Clausura - Quarter-finals","stage": "liguilla", "round": "cuartos",    "name": "Cuartos de final" },
    { "match": "^Clausura - Semi-finals",   "stage": "liguilla", "round": "semis",      "name": "Semifinales" },
    { "match": "^Clausura - Final",         "stage": "liguilla", "round": "final",      "name": "Final" }
  ]
}
```

(Los nombres exactos se sacan de `/fixtures/rounds?league=262&season=2026` durante la Fase 0.)

Script genérico `scripts/v2/seed-season.ts --competition liga-mx --season clausura-2027`:
1. Lee la configuración de `competitions` y `seasons`.
2. `/teams` → upsert de `teams` por `provider_team_id` (con colores por defecto editables en el admin).
3. `/fixtures` → cada fixture cuya ronda casa con alguna regla → upsert de `stages`, `rounds` y `matches` por `provider_fixture_id`. Las rondas que no casan se reportan y se ignoran.
4. Es idempotente y se puede volver a ejecutar cuando el proveedor publica la liguilla o reprograma partidos. El sync diario lo hace solo.

Formatos cubiertos: liga + liguilla con ida y vuelta (`two_legged`, `leg`, `tie_key`), play-in, cuadrangulares o triangulares (`kind='playoff_group'` + `group_label` en standings), grupos (Honduras) y gran final entre campeones (otra `stage`). **Para el MVP solo se puntúa partido a partido**, así que el formato solo afecta a la presentación (agrupar por fase/jornada y mostrar el global de una eliminatoria).

**Verificado 2026-12-02** (`scripts/v2/check-coverage.ts`):

| Liga | ID | Temporada del proveedor | Cobertura |
|---|---|---|---|
| Liga MX | 262 | Año de inicio: `2024` = Apertura 2024 + Clausura 2025 | eventos, alineaciones, estadísticas, standings |
| Costa Rica · Primera División | 162 | Año de inicio (Apertura + Clausura) | eventos, alineaciones, standings |
| Guatemala · Liga Nacional | 339 | Año de inicio | eventos, alineaciones, **sin standings** (se calcula la tabla nosotros) |
| Honduras · Liga Nacional | 234 | Año de inicio (a confirmar) | eventos, alineaciones, standings |
| El Salvador · Primera División | 370 | (a confirmar) | eventos, **sin alineaciones**, standings |
| Panamá · LPF | 304 | **Año natural** (`2026` = ene–dic 2026) | eventos, alineaciones, standings |

Por eso `provider_season` es configuración por temporada: en Panamá el Clausura 2027 será la temporada `2027` del proveedor; en Liga MX, la `2026`.

Nombres de ronda reales (Liga MX 2024): `Clausura - 1…17`, `Clausura - Reclasificacion` (sin tilde en Clausura, con tilde en Apertura), `Clausura - Play-offs`, `Clausura - Quarter-finals`, `Clausura - Semi-finals`, `Clausura - Final`. Costa Rica: `… - Semi-finals`, `… - Finals`, `… - Gran Final`. **El mapeo se hace sin distinguir mayúsculas ni tildes**, y las rondas sin regla se reportan. La fiabilidad en directo (marcador y minuto a tiempo) se mide en sombra durante la liguilla, con el plan de pago activo.

## 6. Migración de datos de la v1

| Dato | Acción |
|---|---|
| `auth.users` + `public.profiles` | **Nada**: mismo proyecto y mismas filas. Se añaden columnas sin borrar. Los usuarios entran igual. |
| Ligas, membresías, pronósticos, ledger, chat y noticias del Mundial | No se migran. Se quedan en `public` → snapshot estático (D5) → export a R2 → borrado cuando lo apruebes |
| Histórico de pagos (`leagues.paid_*`, `pending_payments`, transacciones de Paddle) | Se copia a `app.entitlements` con `status='expired'`, `pool_id=null` y `legacy_league_id`, para atención al cliente y métricas. La fuente de verdad sigue siendo Paddle. |
| Tiers de las ligas del Mundial | No se transfieren (eran pases del torneo). **Propuesta**: un cupón de Paddle de bienvenida para quienes pagaron en la v1. *Decisión de negocio tuya.* |
| Usuarios baneados (`banned_at`) | Se mantienen |

Migraciones con `drizzle-kit generate` (no `push`) desde el primer día de la v2, porque es una BD de producción compartida con el archivo.

## 7. Consecuencias
- Se eliminan unas 25 tablas del camino de la v2 y gran parte de `lib/` (bracket, grupos, especiales, jugadores, noticias, minijuegos).
- `lib/scoring` queda en 2 funciones puras + defaults + tests, usadas igual en el servidor y en el cliente.
- La seguridad a nivel de fila (RLS) del esquema `app` se escribe de nuevo en `supabase/setup-v2.sql`, como defensa en profundidad y para los canales privados del chat.
