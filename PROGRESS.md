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
- [ ] Prueba en sombra con las semifinales del Apertura (tarea programada 3–6 dic; log en `%LOCALAPPDATA%\quinifut\sync-sombra.log`).

Pendiente (orden aproximado):
- [ ] Cron del sync en Vercel para la v2 (cuando se despliegue en producción).
- [ ] Shell definitivo (diseño de la v1 adaptado), onboarding/nickname, rebranding completo a QuiniFut.
- [ ] Páginas públicas cacheadas (calendario, tabla, jornada, partido) y SEO básico.
- [ ] Paddle con entitlements y precios.
- [ ] Textos legales nuevos, FAQ, auditoría de vocabulario en CI.
- [ ] Prueba de carga (ADR-001 §6), redirecciones 301 desde quinielamundial.es, archivo estático del Mundial.
