# QuiniFut v2 — Estado

Última actualización: 2026-12-02. Rama `v2`. El estado final del Mundial está en el tag `mundial-2026`.
Plan y decisiones: [`docs/v2/PLAN.md`](docs/v2/PLAN.md).

## Fase 0 — Preparación ✅
- Tag `mundial-2026`, rama `v2`, plan y ADR-001…004, SEO.md, PUBLICIDAD.md.
- Decisiones D1–D9 tomadas (pronósticos por quiniela, reglas fijas; precios en USD: gratis 10, 19,99/44,99/89,99/179,99; login igual que la v1).
- Supabase producción reactivado y pasado a **Pro** (5.128 cuentas intactas). Auditoría "apuestas" de la BD hecha (PUBLICIDAD.md §2).
- **Staging**: proyecto Supabase `quinifut-staging` (espejo del esquema de producción + esquema `app`), variables de Vercel solo para previews de `v2`, `.env.local` → staging (producción en `.env.prod.backup`).
- **Dominio** `quinifut.com` registrado (Vercel) con DNS en Cloudflare. `data-staging.quinifut.com` → bucket R2 `quinifut-data-staging` con caché de Cloudflare (regla de caché para `data*.quinifut.com`).
- API-Football (plan de pago) verificado para las 6 ligas (ADR-002 §5).
- MCP conectados: Vercel, Supabase (producción solo lectura; staging con escritura), Sentry, Cloudflare, Paddle (live solo lectura y sandbox).

## Fase 1 — MVP web Liga MX (en curso)
Hecho:
- [x] Esquema v2 `app` (`lib/db/schema-v2.ts`, migración 0031) + RLS (`supabase/setup-v2.sql`), aplicado en staging.
- [x] Motor de puntuación de los dos modos (`lib/scoring/quiniela.ts`).
- [x] Carga genérica de temporadas (`pnpm db:v2:seed-season liga-mx apertura-2026`). Apertura 2026 en staging; **Clausura 2027 aún no publicado** por el proveedor.
- [x] Sync en vivo (`lib/v2/sync.ts`, `pnpm db:v2:sync`): una llamada al proveedor por pasada, puntuación al finalizar y ranking materializado set-based, `live.json` en R2.
- [x] Quinielas: crear, unirse (código/enlace, tope por tier), pronósticos con cierre en SQL.
- [x] Directo en la pantalla de jornada: polling de `live.json` (CDN, ETag) + puntos provisionales en cliente.
- [x] Sesión validada en local con `getClaims()` (ES256) y pool de BD de 5 por instancia.
- [x] Pantallas mínimas `/quinielas`, `/quinielas/[id]`, `/quinielas/[id]/jornada/[slug]`, `/i/[código]`.
- [x] Shell QuiniFut (sidebar/barra móvil), apodo obligatorio, /cuenta con eliminar cuenta.
- [x] Calendario y tabla públicos por competición (ISR; tabla calculada, coincide con el proveedor).
- [x] Landing `/` y `/quiniela-liga-mx`, login sin assets del Mundial, entrada a `/quinielas` (safeNext).
- [x] Pagos: Paddle sandbox (Pase 20/50/100/250, USD + MXN), entitlements idempotentes, /quinielas/[id]/plan, webhook v2.
- [x] Textos legales y FAQ (BORRADOR pendiente de abogado) + auditoría de vocabulario en CI.
- [x] Pronósticos del grupo visibles al cerrar cada partido (nunca se envían los abiertos).
- [x] Crons de producción: sync cada minuto y refresco diario del calendario.
- [x] API `PUT /api/v2/pools/:id/picks` y escenarios k6 (`loadtest/`).
- [x] Logos QuiniFut procesados (`scripts/v2/process-logos.py`), iconos y OG.
- [x] Prueba de carga "gol": 3.300 req/s, 0 errores, 99,99 % caché, frescura p95 18 s. "Cierre de jornada" preliminar: 20/s sin pérdidas (docs/v2/loadtest/).
- [x] Email: Cloudflare Email Routing en quinifut.com (falta verificar destino) y dominio verificado en Resend.
- [ ] Prueba en sombra con las semifinales del Apertura (tarea programada 3–6 dic; log en `%LOCALAPPDATA%\quinifut\sync-sombra.log`).

Pendiente (orden aproximado):
- [ ] Vercel: la cuenta está en Hobby (sin crons por minuto, sin uso comercial) → Pro o disparador externo para el sync.
- [ ] SMTP de Supabase con Resend (staging y producción).
- [ ] Cierre de jornada a 50–500 guardados/s (subir límite de verificaciones de Auth en staging).
- [ ] Revisión legal de los textos; marcar `LEGAL_REVIEWED = true`.
- [ ] Clausura 2027 cuando el proveedor lo publique (el cron diario lo recogerá).
- [ ] Lanzamiento: merge a `main`, quinifut.com → Vercel, 301 desde quinielamundial.es, archivo estático del Mundial, precios live en Paddle.
- [ ] Durante el torneo: chat de liga, departamentos, anuncio fijado, export CSV, patrocinadores, OG dinámicas, sitemaps.
