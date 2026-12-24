# Lanzamiento de QuiniFut en producción — runbook

**LANZADO el 2026-12-24.** Hecho: A1–A6, A8 (sin Paddle), A9, C1–C3. La vuelta atrás en Vercel es
`dpl_BWn7ykyz6YigpB4iYHkq52fQk3bQ` (última v1).

**Paddle live (A7), hecho:** 4 productos y precios, webhook nuevo con su secreto en Vercel, webhook de la v1 desactivado,
extracto `QUINIFUT`. **Falta** que Paddle apruebe el dominio quinifut.com; entonces: URL de pago por defecto →
`https://quinifut.com/checkout` y añadir en Vercel (Production) estas variables, que hasta entonces no se ponen para
que el botón de compra no aparezca y falle:

```
PADDLE_PRICE_V2_TEAM_20=pri_01mamhxxhy240ngv1jb2v7v112
PADDLE_PRICE_V2_TEAM_50=pri_01mamhxxzcqvspes64hmg6ag2h
PADDLE_PRICE_V2_TEAM_100=pri_01mamhxyccg4arbrgwnmqjjsze
PADDLE_PRICE_V2_TEAM_250=pri_01mamhxytdfs05305b1g1v6yq0
```

**Crons:** se ejecutan (sync cada minuto, comprobado el 24 a las 18:08 UTC).
**Google OAuth:** `NEXT_PUBLIC_SUPABASE_URL` usa el dominio base de Supabase; `auth.quinielamundial.es` ya no existe (Cloudflare 1014) y rompía todo el login. Las 1.411 URLs de `profiles.avatar_url` se pasaron al dominio base. Marca en revisión manual de Google desde el 24 de diciembre.
Falta también C4 (login real, compra real, Search Console) y borrar las variables viejas.

Producción = Supabase `yrdbjwyvojsmeajcrdli` (5.128 cuentas de la v1) + proyecto Vercel `quiniela-mundial`
(rama `main`). Hasta el paso C la v1 sigue sirviendo su página de cierre y no nota nada: el esquema `app` es
nuevo y las migraciones solo crean cosas en él.

## A. Preparación (no visible para los usuarios)

### A1. Copia de seguridad
Supabase Pro hace copia diaria; comprobar en *Database → Backups* que existe la de hoy antes de migrar.
Los workflows de backup a R2 (`backup-db`, `backup-storage`) están desactivados a mano desde el 14 de octubre de 2026.

### A2. Entorno local de lanzamiento
`.env.launch` (cubierto por `.env*` en `.gitignore`), con valores de **producción** copiados de
`.env.prod.backup` y de los recursos nuevos:

```
DATABASE_URL=…            # pooler transacción de producción
DATABASE_DIRECT_URL=…     # pooler sesión de producción (migraciones)
API_FOOTBALL_KEY=…        # la misma clave
R2_ACCOUNT_ID=…  R2_ACCESS_KEY_ID=…  R2_SECRET_ACCESS_KEY=…
R2_DATA_BUCKET=quinifut-data
NEXT_PUBLIC_DATA_BASE_URL=https://data.quinifut.com
```

Los scripts se lanzan con `pnpm tsx --env-file=.env.launch …` (los alias `pnpm db:v2:*` cargan `.env.local`,
que es staging: **no usarlos para producción**). `drizzle.config.ts` no pisa variables ya definidas, así que
para migrar basta con exportarlas en la shell.

### A3. R2 de producción (Cloudflare, sin coste nuevo: mismo plan que staging)
1. Bucket `quinifut-data`, dominio personalizado `data.quinifut.com` (la regla de caché de `data*.quinifut.com`
   ya lo cubre).
2. Token de API con escritura solo en ese bucket → `R2_*` de `.env.launch` y de Vercel producción.

### A4. Migraciones 0031 y 0032
Revisadas: solo `CREATE` en el esquema `app` y claves foráneas hacia `public.profiles`; ningún `DROP` ni
`ALTER` sobre tablas de `public`. Producción tiene aplicadas hasta la 0030.

```bash
set -a; . ./.env.launch; set +a
pnpm db:migrate
psql "$DATABASE_DIRECT_URL" -f supabase/setup-v2.sql        # RLS del esquema app
psql "$DATABASE_DIRECT_URL" -c "select count(*) from drizzle.__drizzle_migrations"   # 32 (30 + 2)
```

### A5. Temporada y escudos
```bash
pnpm tsx --env-file=.env.launch scripts/v2/seed-season.ts liga-mx apertura-2026
pnpm tsx --env-file=.env.launch scripts/v2/seed-season.ts liga-mx clausura-2027   # la vigente: 153 partidos, desde el 9-ene
pnpm tsx --env-file=.env.launch scripts/v2/import-crests.ts   # escudos HD → R2 de producción (~20 min por el límite de TheSportsDB)
pnpm tsx --env-file=.env.launch scripts/v2/check-coverage.ts  # 100 % de partidos mapeados
```
Clausura 2027 ya publicado y probado en staging; el cron diario (`/api/v2/cron/seed`) recoge los cambios de horario.

### A6. Supabase Storage
Bucket público `pools` (logos de quiniela, Pase 100) en producción, igual que en staging.

### A7. Paddle live
1. Crear en Paddle live los 4 productos/precios (Pase 20/50/100/250, USD + MXN) igual que en sandbox.
2. Webhook live → `https://quinifut.com/api/v2/paddle/webhook` (eventos `transaction.completed` y `transaction.paid`), secreto en
   `PADDLE_WEBHOOK_SECRET`. Quitar el webhook de la v1.

### A8. Variables de Vercel (entorno Production)
Añadir: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_DATA_BUCKET`,
`NEXT_PUBLIC_DATA_BASE_URL`, `NEXT_PUBLIC_SITE_URL=https://quinifut.com`, `PADDLE_PRICE_V2_TEAM_20/50/100/250`
(ids live), `PADDLE_WEBHOOK_SECRET` (el del webhook nuevo), `MCP_ADMIN_TOKEN` (generar uno nuevo).
Ya existen: `ADMIN_EMAILS`, `DATABASE_URL`, Supabase, `API_FOOTBALL_KEY`, `CRON_SECRET`, `TELEGRAM_*`,
`RESEND_API_KEY`, `PADDLE_API_KEY`/`NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` (live).
Opcionales: `ANTHROPIC_API_KEY` (crónicas/moderación, cuando se decida), `NEXT_PUBLIC_ADSENSE_*` (PUBLICIDAD.md §8).
Sobran tras el lanzamiento (borrar): `PADDLE_PRICE_TEAM_*`, `NEXT_PUBLIC_APP_NAME`,
`NEXT_PUBLIC_TOURNAMENT_KICKOFF_AT`, `SENTRY_DASHBOARD_URL`.

### A9. Archivo del Mundial
Publicar `archive/mundial-2026` en `mundial.quinifut.com` (ver `ARCHIVO-MUNDIAL.md`). Debe estar arriba antes de
C3, porque las redirecciones de quinielamundial.es apuntan ahí.

## B. Ensayo
Desplegar la rama `v2` como *preview* con las variables de producción **no** es posible (las de producción no
llegan a previews, a propósito). El ensayo real es staging, ya validado (carga, sombra de semifinales). Antes de C:
revisar el log de la sombra (`%LOCALAPPDATA%\quinifut\sync-sombra.log`).

## C. Día del lanzamiento (visible)
1. **Merge `v2` → `main`** (PR). Vercel despliega producción; los crons de `vercel.json` (sync cada minuto, seed
   diario) empiezan a correr contra producción.
2. **Dominios en Vercel**: `quinifut.com` y `www.quinifut.com` al proyecto (DNS en Cloudflare, registro
   CNAME/A que indique Vercel, sin proxy naranja). `quinielamundial.es` se queda en el proyecto: `next.config.ts`
   lo redirige con 301 (contenido del Mundial → archivo, resto → quinifut.com).
3. **Auth**: `pnpm tsx --env-file=.env.launch scripts/v2/launch-auth-config.ts --yes` (remitente
   noreply@quinifut.com, plantillas QuiniFut, site_url y redirect URLs). Requiere `SUPABASE_ACCESS_TOKEN` de una
   cuenta con acceso a producción y `RESEND_API_KEY`. Fija también el código de 6 dígitos (como staging) y guarda antes la configuración anterior en `auth-config-backup-*.json`.
4. **Comprobaciones**: login con código; crear quiniela, unirse por enlace, pronosticar; `data.quinifut.com/…/live.json`
   responde; `/gestion` → Sync en verde; compra de un Pase con tarjeta real y reembolso desde Paddle; Search
   Console con el sitemap nuevo.

## D. Después
- Exportar y, **solo con aprobación**, borrar las tablas del Mundial en `public` (el esquema sigue declarado en
  `lib/db/schema.ts` para que drizzle-kit no genere DROPs).
- Revisión legal → `LEGAL_REVIEWED = true`.
- Desactivar la tarea programada de crónicas automáticas de la v1 y los comandos `.claude/commands/*-qm`
  (apuntan a scripts borrados).

## Marcha atrás
- Antes de C: nada que deshacer para los usuarios; el esquema `app` puede quedarse.
- Tras C1: *Instant Rollback* en Vercel al último despliegue de la v1 (página de cierre). Los datos de `app` no
  molestan a la v1.
- Tras C3: el script deja la configuración de Auth anterior en `auth-config-backup-*.json`; se restaura con un `PATCH /v1/projects/<ref>/config/auth` con ese contenido.
