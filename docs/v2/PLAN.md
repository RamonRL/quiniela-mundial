# QuiniFut v2 — Plan

Estado: **borrador para revisión** · 2026-12-02 · No se ha implementado nada.

Documentos relacionados: [ADR-001 arquitectura](ADR-001-arquitectura-escalable.md) ·
[ADR-002 datos](ADR-002-modelo-de-datos.md) · [ADR-003 apps](ADR-003-apps-nativas.md) ·
[ADR-004 pagos](ADR-004-pagos.md) · [SEO](SEO.md) · [Publicidad](PUBLICIDAD.md)

---

## 0. Resumen en 10 líneas

1. Liga MX Clausura 2027 arranca previsiblemente el **8–9 ene 2027** (no oficial: el calendario se publica tras la final del Apertura 2026). Hoy es 2 dic: **~5 semanas, con Navidad en medio**. El MVP tiene que ser pequeño.
2. La v2 **no es una refactorización del Mundial: es un producto más simple**. Se reutilizan el shell visual, auth, ligas privadas (invitación/QR/código), Paddle, el sync con API-Football, el ledger idempotente y la infraestructura (Sentry, R2, Telegram, audit, rate limit). Se borra el resto (está a salvo en el tag `mundial-2026`).
3. **Arquitectura**: los datos compartidos (calendario, marcadores en vivo, tabla) se publican como **JSON estático en CDN** al cambiar; los clientes los consultan. Los usuarios conectados no generan ni consultas a la BD ni SSR. Ver ADR-001.
4. **Directo = polling a JSON en CDN cada ~15 s mientras haya partido en vivo**, no WebSockets. API-Football se consulta 1 vez/min, así que el push no aporta latencia real, y 50k conexiones WebSocket obligan a Supabase Enterprise o a un proveedor de pago. Puntos provisionales calculados en el navegador con `lib/scoring`.
5. **Plataforma MVP: Vercel + Supabase (los mismos proyectos)** + JSON en vivo servido desde **Cloudflare R2 + CDN** (ya hay cuenta R2 para backups). Cloudflare Workers para el front se reevalúa con datos reales tras el MVP.
6. **Modelo de datos genérico** (competición → temporada → fase → jornada → partido) en un esquema Postgres nuevo `app`, conviviendo con las tablas del Mundial hasta archivarlas. Ver ADR-002.
7. **Dos modos**: `marcador` y `solo_ganador`. Reglas simples por defecto; sin goleadores, bracket ni especiales.
8. Apps nativas con **Capacitor** (Fase 3), compras in-app con **RevenueCat** y entitlements únicos en BD.
9. Cumplimiento "no es apuestas" desde el día 1: vocabulario, footer, términos y landings limpias. AdSense/AdMob y la apelación a Google llegan en Fase 4, con la v2 ya publicada.
10. Decisiones tomadas en §6: pronósticos por quiniela con reglas fijas; gratis hasta 10 miembros; login igual que la v1.

---

## 1. Lo que encontré en el repo (v1)

| Área | Estado v1 | Destino v2 |
|---|---|---|
| Tablas del torneo | `groups`, `teams`, `players`, `matchdays`, `matches` con `matchStage` fijo (`group…final`), un único torneo global | Sustituidas por el modelo genérico (ADR-002) |
| Predicciones | 6 tablas, todas con clave `(userId, leagueId, …)` | Una tabla `predictions` |
| Modos | `completo` / `marcador` / `solo_ganador` (`lib/prediction-modes.ts`) | Solo `marcador` y `solo_ganador` |
| Scoring | Puro y testeado (`lib/scoring/*.ts`, 9 ficheros de test), pero con reglas de grupo/KO del Mundial | Se reaprovechan `match.ts` y `solo-ganador.ts` simplificados; se borran bracket/grupo/top-scorer/special |
| Persistencia | `recompute*ForAllUsers` con borrado e inserción en una transacción (ya es atómica y por lotes) | Se mantiene el patrón y se añaden totales materializados |
| Leaderboard | `SUM` agregado sobre `points_ledger` en cada visita, con `unstable_cache` 30 s | Lectura de una tabla de totales (ADR-001 §3.3) |
| Realtime | `RealtimeRefresher`: `postgres_changes` → `router.refresh()` (SSR completo por cliente) | Eliminado. Polling a JSON en CDN |
| Páginas | 47 ficheros con `force-dynamic`; las públicas tienen `revalidate` pero leen la BD | Públicas: ISR por tag o JSON estático; sin cookies |
| Middleware | `getUser()` (llamada de red a GoTrue) en cada ruta protegida | `getClaims()` local con claves asimétricas; las rutas públicas quedan fuera del matcher |
| Pool BD | `max: 25` por instancia | `max: 3–5` + pooler de transacciones (ADR-001 §3.5) |
| Sync | Cron 1/min → `syncLiveMatches` → `applyMatchUpdate` → `onMatchFinalized` (bracket, especiales…) | Mismo cron, orquestador mínimo + publicación de JSON |
| Tiers | free 20 / 50 / 100 / 250 / enterprise, precios en € | Se mantienen los tamaños y pasan a MXN/USD (ADR-004) |
| Pagos | Paddle (`lib/paddle.ts`, `paddle-upgrade.ts`, webhook). El tier vive en `leagues.tier` | Tabla `entitlements` independiente del proveedor |
| Riesgo publicitario | Noticia "Bota de Oro · Cuotas" con cuotas americanas, "Tus apuestas" en `es.json`, "premios" en el copy del anuncio fijado, "trofeo físico" en la solicitud a Paddle | Ver PUBLICIDAD.md §2 |

---

## 2. Alcance del MVP (Fase 1)

**Imprescindible para el 8 ene** (en este orden de prioridad):

1. Rebranding base a QuiniFut (constante única `lib/brand.ts`, manifest, metadatos, emails de auth, favicon y OG).
2. Modelo genérico y seed de Liga MX Clausura 2027 desde API-Football.
3. Crear quiniela (modo y tamaño) → invitar (enlace `/i/CODIGO`, QR, código) → unirse.
4. Pronosticar por jornada con cierre (por partido o por jornada) y ocultación de los pronósticos ajenos hasta el cierre.
5. Sync de resultados → puntos (ledger) → totales materializados → ranking de la quiniela.
6. Marcadores en directo y puntos provisionales en el cliente (JSON en CDN).
7. Calendario, resultados y tabla general públicos y cacheados.
8. Paddle con precios en MXN/USD y entitlements.
9. Términos, privacidad, cookies y aviso legal nuevos (marcados como pendientes de abogado), footer "no es apuestas" y FAQ.
10. Auditoría de vocabulario y bloqueo en CI (PUBLICIDAD.md §4).
11. Prueba de carga superada (ADR-001 §6).
12. Redirecciones 301 desde quinielamundial.es.

**Puede llegar durante el torneo** (enero–febrero): chat de liga, departamentos, logo corporativo, anuncio fijado, export CSV, patrocinadores, tutorial nuevo, páginas SEO de partido y jornada con OG dinámicas, sitemaps por temporada, Telegram ampliado.

**Fuera del MVP**: noticias (Fase 4), anuncios (Fase 4), apps (Fase 3), Centroamérica (Fase 2), multi-liga, en/fr/pt.

---

## 3. Fases

### Fase 0 — Preparación (2–6 dic)
- [ ] Confirmas las decisiones de §6.
- [ ] Tag `mundial-2026` en `main`; rama `v2`.
- [ ] **Verificar la cobertura de API-Football** (script `scripts/v2/check-coverage.ts`: `/leagues?id=…&season=…` → `coverage.fixtures.events`, `lineups`, `standings`; comparar `/fixtures?live=all` con la realidad). Liga MX está en plena liguilla del Apertura 2026: **se puede validar el sync en sombra con partidos reales este mes**.
- [ ] Decidir cómo archivar el Mundial (D5).
- [ ] Comprar quinifut.com (y .mx/.app si procede), configurar DNS y verificar el dominio en Supabase Auth (redirect URLs) y en el SMTP de los emails de login.
- [ ] Activar las claves JWT asimétricas en Supabase (necesarias para `getClaims()`; ver ADR-001 §3.5).

### Fase 1 — MVP web Liga MX (7 dic – 6 ene)
| Semana | Trabajo | Verificación |
|---|---|---|
| S1 (7–13 dic) | Esquema `app` (ADR-002), migración, seed de Liga MX desde API-Football, scoring de los 2 modos con tests, borrado del código del Mundial en `v2` | `pnpm test` con casos de los 2 modos; seed idempotente (ejecutarlo 2 veces da el mismo resultado) |
| S2 (14–20 dic) | Quinielas, membresías e invitación, pantalla de pronósticos con cierre, visibilidad, sync genérico, publicación de JSON y totales | Sync en sombra contra partidos reales de la liguilla del Apertura 2026 |
| S3 (21–27 dic) | Ranking, directo en cliente, páginas públicas cacheadas, Paddle MXN y entitlements, textos legales | Test e2e del flujo crear → invitar → pronosticar → puntuar en staging |
| S4 (28 dic – 3 ene) | Prueba de carga, auditoría de vocabulario, redirecciones 301, SEO básico, beta cerrada con usuarios reales | Informe de k6 en `docs/v2/loadtest/`; 0 hallazgos en la auditoría |
| S5 (4–6 ene) | Correcciones y lanzamiento. Email de anuncio (aparte) | Jornada 1 abierta ≥ 48 h antes del primer partido |

**Si el calendario aprieta**, se recorta por abajo de la lista de §2, nunca la prueba de carga ni lo legal.

### Fase 2 — Centroamérica (finales de enero)
Costa Rica, Guatemala, Honduras, El Salvador y Panamá como **configuración** (fila en `competitions` + seed), cada una solo si pasa la verificación de cobertura en directo. Hubs SEO por país, precios en USD.

### Fase 3 — Apps nativas (febrero–marzo)
Capacitor, push, universal/app links, Sign in with Apple (obligatorio: hay login con Google), borrado de cuenta, IAP vía RevenueCat, fichas de tienda y revisión. Ver ADR-003/004.

### Fase 4 — Crecimiento y monetización
Apelación a Google Ads y solicitud de AdSense (con la v2 publicada y auditada), CMP, anuncios en el plan gratuito, AdMob, noticias y contenido SEO, multi-liga y métodos de pago locales si los datos lo justifican.

---

## 4. Forma de trabajar
- Commits pequeños en `v2`; `pnpm typecheck && pnpm lint && pnpm test` en verde antes de cada commit (ya lo exige el CI de `.github/workflows`).
- Tests del scoring ampliados a los dos modos y a las fases de eliminación directa genéricas (ida/vuelta, empate→penaltis).
- Nada se borra de producción: las tablas del Mundial siguen en `public` hasta que D5 esté resuelta y la v2 validada.
- Al cerrar cada fase: `CLAUDE.md` y `PROGRESS.md` nuevos para la v2.

## 5. Riesgos
| Riesgo | Mitigación |
|---|---|
| Calendario del Clausura no oficial / cambia | Seed idempotente desde el proveedor; los cierres se derivan de `kickoff_at` y no se escriben a mano |
| Cobertura en vivo pobre en CA | Puerta de verificación por liga; fallback a resultado manual en el admin (ya existe `resultSource: manual`) |
| Falta de tiempo | MVP recortable (§2); chat y departamentos son post-lanzamiento |
| Google sigue clasificándonos como apuestas | Auditoría + vocabulario + landings limpias; **no crear cuentas nuevas** (PUBLICIDAD.md) |
| **Proyecto Supabase `quinielamundial` PAUSADO (plan Free) a 2026-12-02** | Restaurarlo ya (Free permite restaurar ~90 días después de la pausa). Último dump en R2: `db/quiniela-20261014-1430.dump` (37 MB, `pg_dump -Fc` completo, incluye `auth`). Pasar a Pro antes de la v2 |
| Rechazo de Apple por "web envuelta" | Funciones nativas reales (ADR-003); la web sigue siendo el canal principal |

## 6. Decisiones

| # | Decisión | Estado |
|---|---|---|
| **D1** | Pronósticos **por quiniela** (como en la v1). **Reglas de puntuación fijas para toda la app**: ninguna quiniela las puede cambiar. | ✅ Decidido 2026-12-02. Ver ADR-002 §4. |
| D2 | Tag `mundial-2026` + rama `v2` + merge el día del lanzamiento | ✅ |
| D3 | Gratis hasta **10**; Pases de **20 / 50 / 100 / 250** miembros a **19,99 / 44,99 / 89,99 / 179,99**; más de 250 → contacto | ✅ En **USD**, con overrides en MXN ($349/$799/$1,599/$3,199). Pase 20 = más miembros y sin anuncios (ADR-004 §5). |
| D4 | Login igual que la v1: **Google + email (enlace mágico y código OTP)** | ✅ En iOS obliga a añadir **Sign in with Apple** (ADR-003). |
| D5 | Archivo del Mundial = snapshot estático en R2; tablas del Mundial exportadas y borradas cuando lo apruebes | ✅ |
| D6 | Proyecto de Supabase de staging (pausable) | ✅ Coste aprobado |
| D7 | k6 OSS en VMs temporales | ✅ Coste aprobado |
| D8 | Quinielas públicas fuera del MVP | Propuesto (sin objeción) |
| D9 | Costes reales de la v1 | ⏳ Se consultan con el MCP de Vercel (`list_billing_charges`) y el CLI (`vercel billing usage`) |
