# ADR-001 — Arquitectura escalable y plataforma

Estado: **propuesto** · 2026-12-02

## 1. Contexto

Fallos observados en la v1 (ver código):

- `components/realtime/realtime-refresher.tsx`: cada evento de `postgres_changes` provoca un `router.refresh()`, es decir, un SSR completo **por cliente conectado** con todas sus consultas. El debounce, el jitter de 1,5 s y el mínimo de 3 s reparten la ola, pero no la reducen: un gol con N clientes son N renders.
- `lib/db/index.ts`: pool `max: 25` por instancia. Con decenas de lambdas en paralelo se agotan las conexiones de Supavisor (los propios comentarios del código describen conexiones huérfanas y `withDbRetry`).
- `lib/supabase/middleware.ts`: `supabase.auth.getUser()`, que es una llamada de red a GoTrue, en cada navegación protegida.
- `lib/leaderboard.ts`: `SUM … GROUP BY` sobre `points_ledger` en cada visita (con caché de 30 s).
- 47 ficheros con `force-dynamic`.

El coste de Vercel y la caída por conexiones tienen la misma causa: **trabajo por usuario en momentos en que el dato es el mismo para todos**.

## 2. Decisión (resumen)

1. Los **datos compartidos se calculan una vez y se publican como JSON estático** en un CDN.
2. El **directo se resuelve con polling del cliente a ese JSON** (≈ 15 s, solo si hay un partido en vivo relevante), no con WebSockets.
3. Los **puntos provisionales se calculan en el navegador** con el motor puro `lib/scoring`.
4. Los **puntos definitivos y los totales se calculan una vez por partido finalizado**, set-based, y se materializan.
5. La BD solo recibe tráfico personal (mis pronósticos, mis quinielas, perfil, pagos).
6. **Plataforma MVP: seguir en Vercel + Supabase** (mismos proyectos), con los JSON calientes servidos desde **Cloudflare R2 + caché de Cloudflare**. Revisar Cloudflare Workers para el front con datos reales después del MVP.

## 3. Diseño

### 3.1 Datos compartidos por competición

El sync (cron) y las acciones de admin generan y suben estos ficheros a R2 **solo cuando su contenido cambia** (hash para no subir duplicados):

| Fichero | Contenido | Cache-Control |
|---|---|---|
| `/v1/{comp}/{season}/live.json` | Partidos en vivo o del día: `{id, status, minute, phase, home, away, pens?}` + `updatedAt` | `public, max-age=10, s-maxage=10, stale-while-revalidate=30` |
| `/v1/{comp}/{season}/fixtures.json` | Calendario completo y resultados finales | `max-age=60, s-maxage=300` |
| `/v1/{comp}/{season}/standings.json` | Tabla general y por fase | `s-maxage=300` |
| `/v1/{comp}/{season}/rounds.json` | Jornadas, cierres y estado (`waiting/open/closed`) | `s-maxage=300` |

- Servidos desde `data.quinifut.com` (dominio personalizado de un bucket R2 público y caché de Cloudflare). **Las lecturas en caché no generan coste por petición** y R2 no cobra salida de datos. Ya tenemos cuenta R2 (backups).
- Las páginas públicas de Next (calendario, tabla, partido) usan **ISR con `revalidateTag`** (`comp:{id}`, `match:{id}`) disparado por el sync, sin `force-dynamic` y sin leer cookies.
- Alternativa más simple si no quieres tocar Cloudflare: publicar los JSON como rutas de Next con `s-maxage` en el CDN de Vercel. Funciona, pero las peticiones al edge de Vercel se facturan (§5).

### 3.2 Directo sin tormenta de consultas

```
cron 1/min ─► API-Football ─► diff ─► UPDATE matches ─► live.json en R2 (si cambió)
                                         │
                                         └─(si FT)─► scoring set-based ─► totales ─► revalidateTag + fixtures/standings.json

navegador (solo con partido en vivo en su jornada):
  cada 15 s ± jitter: GET data.quinifut.com/.../live.json (If-None-Match)
  ─► actualiza el marcador en memoria
  ─► puntos provisionales = scoreMatch(mis pronósticos, marcador en vivo)  // lib/scoring, puro
  ─► al pasar un partido a FT o al cambiar de jornada: refetch de mi ranking (JSON o RSC cacheado)
```

**Por qué polling y no broadcast** (desviación de lo que pediste en §3.2, justificada):

- La fuente se consulta **1 vez por minuto** (Vercel Cron). Un WebSocket no puede entregar el gol antes de que lo tengamos; con polling de 15 s la latencia percibida es ≤ 75 s frente a ≤ 60 s con push. Diferencia irrelevante.
- Supabase Realtime limita las **conexiones concurrentes a 10.000 incluso en Pro sin tope de gasto** ([límites](https://supabase.com/docs/guides/realtime/limits)). Para 50k clientes haría falta Enterprise o Ably/Pusher (cientos de $/mes) o Durable Objects (código nuevo).
- El polling a un objeto en caché de CDN aguanta cualquier volumen sin estado ni conexiones abiertas, funciona igual en web, PWA y Capacitor y en redes móviles malas, y no tiene reconexiones en tormenta.
- 50k clientes / 15 s ≈ 3.300 peticiones/s, **todas servidas desde caché** (1 petición al origen cada 10 s por PoP).

Plan de mejora: si algún día tenemos una fuente con push de verdad (< 10 s), se añade un canal de Supabase Broadcast o de Durable Objects solo como "aviso" para adelantar el siguiente fetch. El JSON sigue siendo la fuente de verdad.

**Chat de liga** (post-MVP): Supabase Realtime con **Broadcast desde la base de datos** (`realtime.broadcast_changes` en un trigger, canal privado por quiniela), y solo mientras la pestaña del chat está abierta. Así el volumen de conexiones queda muy por debajo del límite.

### 3.3 Puntos y rankings precalculados

Ver ADR-002 para las tablas. Al finalizar un partido (una vez, en el cron):

1. `scoring`: se cargan los pronósticos de ese partido, se puntúan con las funciones puras y se reescribe en **una transacción** el ámbito `match:{id}` del ledger (patrón actual de `recomputeMatchScoringForAllUsers`, ya atómico y por lotes de 1.000).
2. **Ranking materializado**: un único `INSERT INTO pool_leaderboard … SELECT pool_id, user_id, sum(points), count(*) filter (where exact) … FROM points_ledger WHERE pool_id IN (quinielas afectadas) GROUP BY … ON CONFLICT DO UPDATE`, con `rank()` calculado en la misma sentencia. Es set-based y solo toca las quinielas con pronósticos de ese partido.
3. Leer el ranking de una quiniela = `SELECT … FROM pool_leaderboard WHERE pool_id = $1 ORDER BY rank` (≤ 250 filas con índice). Se cachea con tag `pool:{id}`.
4. `revalidateTag` de las páginas y los JSON afectados.

Volumen esperado en el peor caso (200k usuarios activos, todos pronostican un partido): 200k filas de ledger escritas en lotes y un upsert de ~200k filas en `pool_leaderboard`. Son **segundos en Postgres** y ocurren 9 veces por jornada, fuera del camino de lectura. La prueba de carga lo mide.

### 3.4 Lo personal

- Pronósticos: un endpoint `PUT /api/predictions` (o server action) que acepta **la jornada entera en lote** (`[{matchId, home, away}]`), hace upsert idempotente por `(pool, user, match)` y comprueba el cierre **en SQL** según el `deadline_mode` de la quiniela (kickoff del partido o primer kickoff de la jornada), no en el cliente.
- Cliente: guardado optimista, reintentos con backoff exponencial y jitter, y cola local si no hay red (`localStorage`).
- Rate limit por usuario (`lib/ratelimit.ts`, ya existe) y por IP en el WAF de Vercel.
- Lecturas personales (mis pronósticos de la jornada, mis quinielas) servidas por RSC con `private, no-store`; son pocas consultas y con índice.

### 3.5 Conexiones y sesión

- `lib/db/index.ts`: `max: 3` (Fluid Compute reutiliza instancias con concurrencia; 3 es suficiente con statements < 50 ms), pooler de Supavisor **en modo transacción** (`:6543`, `prepare: false` ya está), `statement_timeout` 5 s y `idle_timeout` 10 s. El problema de las conexiones huérfanas se ataca con timeouts cortos y menos instancias, no con un pool mayor. Hay que verificarlo en la prueba de carga.
- Middleware:
  - Se sacan del `matcher` todas las rutas públicas cacheables (`/`, `/liga-mx/**`, legales, landings, `/i/*`). Ni sesión ni `Set-Cookie`, porque **un `Set-Cookie` impide cachear en el CDN**.
  - En las rutas privadas, `supabase.auth.getClaims()` valida el JWT **localmente** con las claves JWKS asimétricas. Requiere activar las *JWT signing keys* en el proyecto de Supabase: los tokens firmados con el secreto antiguo siguen siendo válidos hasta caducar si se mantiene como clave anterior. Se planifica en Fase 0, sin cerrar sesiones.
  - El refresco de sesión solo ocurre cuando el token está a punto de caducar.
- `getCurrentUser()` deja de escribir `last_seen_at` en cada navegación (hoy lo hace con un throttle de 5 min). Se marca desde el endpoint de guardado de pronósticos.

### 3.6 Plataforma

| | 1. Vercel + Supabase (nueva arquitectura) | 2. Cloudflare Workers (OpenNext) + Hyperdrive + Supabase/Neon | 3. Contenedores propios |
|---|---|---|---|
| Esfuerzo de migración | Mínimo: ya desplegado, Sentry, Cron y analytics integrados | Medio: OpenNext tiene diferencias con ISR, middleware e imágenes; hay que portar el cron | Alto |
| Coste a mucho tráfico | Medio: CPU activa y peticiones al edge facturadas | Bajo: peticiones de Workers baratas y caché gratuita | Bajo en hardware, alto en operación |
| Conexiones a Postgres | Supavisor en modo transacción | Hyperdrive (pool gestionado y caché de consultas) | Pool propio |
| Riesgo con la fecha del 8 ene | Bajo | Medio-alto | Alto |
| Autoescalado | Gestionado | Gestionado | Nuestro |

**Decisión: opción 1 para el MVP**, con los JSON calientes en R2 + Cloudflare (lo único que escala con el número de clientes conectados). Con la nueva arquitectura, **el tráfico pico no pasa por funciones de Vercel**, así que el principal motivo de coste desaparece sin migrar. En marzo, con métricas reales de Fluid Compute, se reevalúa la opción 2.

**Base de datos**: Postgres en el **mismo proyecto de Supabase**, que conserva `auth.users` con los ~5.000 usuarios sin migración. Neon solo tendría sentido junto con la opción 2 y obligaría a separar Auth. No compensa ahora.

## 4. Consecuencias

- Se elimina `RealtimeRefresher` y casi todo `force-dynamic`.
- Nueva dependencia de infraestructura: un bucket R2 público con dominio propio. **Sin coste nuevo relevante**: la cuenta R2 ya existe y la capa gratuita cubre el uso.
- El cliente tiene más lógica (marcador y puntos provisionales). Los tests de `lib/scoring` cubren las dos ejecuciones (cliente y servidor) porque es el mismo código.
- La latencia del directo es de hasta ~75 s. Es aceptable y lo comunicamos ("se actualiza cada minuto").

## 5. Estimación de costes (orden de magnitud, a validar)

### 5.0 Dato real de la v1 (Vercel, MCP `list_billing_charges`, 2026-12-02)

Del 1 de junio al 19 de julio de 2026 (todo el Mundial): **303 USD**. Por quincenas: 91 $ (1–14 jun), **142 $ (14–30 jun, fase de grupos)** y 70 $ (30 jun – 19 jul).

| Concepto | USD | % | En la v2 |
|---|---|---|---|
| Fluid Active CPU + memoria + invocaciones + origin transfer | 125 | 41 % | Baja: sin SSR por evento y páginas públicas en caché |
| Image Optimization (transformaciones + caché) | 66 | 22 % | **≈ 0**: sin banderas ni fotos de jugadores; avatares de equipo en CSS/SVG |
| Observability Events | 40 | 13 % | Revisar si compensa Observability Plus teniendo ya Sentry |
| Plan Pro | 32 | 11 % | Se mantiene |
| Web Analytics Events | 23 | 8 % | Se mantiene o se sustituye por GA4 (con Ads, Fase 4) |
| CDN Requests y otros | 17 | 5 % | Sube con el tráfico; el polling en vivo va a R2 |

Conclusión: **en euros, Vercel no fue el problema** (~200 $/mes en el pico con ~5k usuarios). La caída fue por las conexiones a Supabase. Aun así, ~35 % del gasto (imágenes y observabilidad) desaparece o es opcional en la v2. Falta la factura de Supabase de esos meses (el MCP de Supabase no expone facturación; se mira en el dashboard).

Supuestos por usuario activo y jornada (9 partidos): 15 vistas de página, 1 guardado de jornada, 90 min de directo con polling de 15 s (≈ 360 GET a JSON en caché). 4–5 jornadas al mes durante la temporada. Sin anuncios. **Pásame las facturas de la v1 (D9) para calibrar.**

| Usuarios activos por jornada | Vercel Pro (CPU + peticiones) | Supabase (Pro + compute) | R2 + Cloudflare | API-Football | Total aprox./mes |
|---|---|---|---|---|---|
| 5k | 40–80 $ (v1 real: ~200 $/mes en el pico) | 25 + 15 (Small) | ~0 $ | plan actual | **≈ 80–120 $** |
| 50k | 80–200 $ | 25 + 60 (Medium) | ~0–5 $ | plan actual | **≈ 200–350 $** |
| 200k | 300–700 $ | 25 + 110 (Large) | ~5–20 $ | plan actual | **≈ 500–900 $** |

- Los ~13 M de polls por jornada a 50k usuarios se sirven desde la caché de Cloudflare. **En Vercel serían ~2 $/M de peticiones al edge** por encima del incluido; esa es la razón de sacarlos a R2.
- La opción 2 (Workers) ahorraría previsiblemente un 30–50 % de la columna de Vercel a 200k usuarios. Hoy no justifica el riesgo.

## 6. Prueba de carga (requisito para dar la arquitectura por buena)

Herramienta: k6 en staging (D6, D7). Scripts en `loadtest/` y resultados en `docs/v2/loadtest/`.

| Escenario | Carga | Criterio de aceptación |
|---|---|---|
| **Gol** | 50k VUs con polling a `live.json` cada 15 s ± 5 s; el sync publica un gol a mitad | p95 < 300 ms, 0 errores, **< 10 consultas a la BD** atribuibles al gol (medido con `pg_stat_statements`), todos los clientes ven el gol en < 90 s |
| **Final de partido** | El mismo partido pasa a FT con 200k pronósticos sembrados | Scoring + totales en < 30 s; ninguna consulta de lectura bloqueada > 1 s |
| **Cierre de jornada** | 20k usuarios guardando la jornada en los últimos 5 min (pico de 500 guardados/s) | p95 < 800 ms, 0 pérdidas (todos los guardados aceptados antes del cierre están en la BD), conexiones a Supavisor < 60 % del límite |
| **Navegación logueada** | 5k usuarios navegando dashboard, ranking y pronósticos | p95 < 1 s, sin errores `CONNECTION_CLOSED` ni de timeout de pool |

Para el escenario del gol, el CDN real no se puede saturar a propósito, y no debemos hacerlo contra Cloudflare. Se mide la **tasa de fallos de caché al origen** con 2–3k peticiones/s reales y se extrapola. Lo que de verdad se valida es que el origen y la BD no ven la carga.
