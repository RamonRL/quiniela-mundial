# QuiniFut v2 — Estado

Última actualización: 2026-12-25. Rama `v2`. El estado final del Mundial está en el tag `mundial-2026`.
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
- [x] **Prueba de carga superada** (docs/v2/loadtest/): gol 3.300 req/s (0 errores, 99,99 % caché, frescura p95 18 s); cierre de jornada 500 guardados/s (0 errores, 0 pérdidas, p95 228 ms); final de partido 200.000 pronósticos en ~20 s. Guardado en 1 consulta y pool de 2 conexiones/instancia.
- [x] Email: reenvío @quinifut.com → Gmail (Cloudflare) y Resend verificado; staging envía desde noreply@quinifut.com con plantillas QuiniFut. Producción: `scripts/v2/launch-auth-config.ts --yes` al lanzar.
- [x] Funciones de pago: anuncio fijado, departamentos, export CSV, logo de empresa (Pase 100); chat de la quiniela (polling); admin de operación (hoy `/gestion`: resultado manual, tier manual).
- [x] SEO: páginas públicas de jornada y partido (JSON-LD SportsEvent, URL canónica con 308), sitemap y robots de QuiniFut.
- [x] Avisos de Telegram: quiniela nueva y pase activado (reutiliza `lib/telegram`; no-op sin `TELEGRAM_*`).
- [x] Centroamérica configurada y **deshabilitada** (CR, GT, HN, SV, PA): 100 % de fixtures mapeados en staging. Para habilitar: verificar cobertura en directo de la temporada y poner `enabled: true`.
- [x] **Rework visual** (docs/v2/PLAN-VISUAL.md, fases V1–V8 y V10): shell, escudos HD en R2, pronosticar y paso a paso, portada con marcador en vivo, ranking con podio y perfil, onboarding/tutorial/instalar con la mascota, ajustes premium, chat, páginas públicas (Liguilla, estadísticas, ficha de partido en vivo), OG con escudos, imagen «mi jornada», landing, admin `/gestion` y MCP de operación (`/api/admin/mcp`).
- [x] Fix de BD: semáforo de consultas (Supavisor colgaba con más consultas que conexiones). Caché por quiniela del ranking y la actividad. Navegación a 200 páginas/s con p95 523 ms (docs/v2/loadtest/2026-12-03-navegacion.md).
- [ ] Prueba en sombra con las semifinales del Apertura (tarea programada 3–6 dic; log en `%LOCALAPPDATA%\quinifut\sync-sombra.log`).

Pendiente (orden aproximado):
- [ ] Revisión legal de los textos; marcar `LEGAL_REVIEWED = true`.
- [x] Clausura 2027 cargado (153 partidos, desde el 9-ene).
- [x] Código de la v1 retirado (rutas, APIs, scripts, idiomas en/fr/pt); restos de Paddle y Telegram limpios.
- [x] Archivo estático del Mundial generado (`docs/v2/ARCHIVO-MUNDIAL.md`) y 301 de quinielamundial.es en `next.config.ts`. Publicado en mundial.quinifut.com.
- [x] JS móvil más ligero (Sentry sin trazas en navegador, Replay diferido, fuentes recortadas).
- [x] Política de cookies lista para AdSense (`ADS_ENABLED`), fiel a la etiqueta de Google Ads actual.
- [x] Runbook de producción revisado: `docs/v2/LANZAMIENTO.md` (migraciones 0031/0032, RLS, temporada, escudos, R2, Paddle live, variables, dominios, Auth).
- [x] **Lanzado el 2026-12-24** en quinifut.com (BD, R2, escudos, Clausura 2027, Auth, dominios, 301, archivo del Mundial).
- [ ] Paddle live: pases y webhook creados; falta que Paddle apruebe quinifut.com y activar los precios (LANZAMIENTO.md).
- [x] Novedades en la portada (`/gestion/novedades`).
- [ ] Patrocinadores por quiniela (tabla `pool_sponsors` sin UI): falta decidir en qué pase.
- [x] **Segundo rework visual** (publicado en quinifut.com el 2026-12-25; versión anterior para volver atrás: `ecdcde0`): todas las pantallas rehechas; pronosticar con autoguardado (cola única por persona y quiniela, sobrevive sin red y a la sesión caducada), chat instantáneo, 404 y errores propios. Revisión independiente: 10 fallos, los 10 corregidos.
- [x] Calendario, tabla, Liguilla y estadísticas ahora sí salen de caché (faltaba `generateStaticParams`: se generaban en cada visita).
- [x] Carga del rework en el preview (3 sesiones de prueba, 200 páginas/s con sesión + 100/s públicas): p95 450–470 ms, 0 fallos con sesión. En frío se agotaban las 200 conexiones de Supavisor (11 % de fallos): ahora se reintenta (`retryWhenPoolerFull`) y la misma prueba en frío da 0. Con picos mayores hará falta un plan de cómputo superior en Supabase.
- [ ] Lighthouse móvil ≥ 90: en el mismo equipo, producción 52–61 y la rama 82–92 en local, 72–82 en el preview. JS común 137 → 105 KB; Sentry y la etiqueta de Google se cargan bajo demanda. Queda el LCP simulado (3,2–3,8 s; objetivo < 2,5 s).
- [ ] Crónicas y previas automáticas + moderación con la API de Claude: necesita `ANTHROPIC_API_KEY`.
- [ ] Variables para el lanzamiento: lista completa en LANZAMIENTO.md §A8 (`ADMIN_EMAILS` ya existe en Vercel).
- [ ] Fase 3 apps nativas (ADR-003): necesita cuenta Apple Developer / Google Play y un Mac para compilar iOS.
