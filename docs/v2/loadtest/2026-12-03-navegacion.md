# Prueba de carga: navegación tras el rework visual (2026-12-03)

Contexto: el rework visual (docs/v2/PLAN-VISUAL.md) añadió consultas a las páginas con sesión
(portada de quiniela con marcador, top 5, actividad y tabla; ranking con podio; jornada con
importación de pronósticos). Escenario nuevo `loadtest/navigate.js`: usuarios con sesión de staging
abren al azar la portada, el ranking o la jornada de su quiniela. Preview de `v2` (Vercel Pro, cdg1),
Supabase staging (Micro).

## Hallazgo 1: consultas colgadas con Supavisor (corregido)

Con `postgres` (postgres.js) y el pooler de Supavisor en modo transacción, **más consultas
simultáneas que conexiones del pool se quedan colgadas para siempre** (10 consultas con `max: 2`;
con 4 funciona). La instancia queda envenenada: todas las peticiones siguientes agotan el tiempo.
Reproducido aislado; `max_pipeline: 1` no lo evita. Lo destapó el admin `/gestion`, que lanza ~8
consultas a la vez.

Solución (`lib/db/index.ts`): semáforo en el cliente. Como mucho `max` consultas en vuelo; el resto
espera en JavaScript. 30 consultas sobre 2 conexiones: < 1 s.

## Hallazgo 2: saturación a 100 páginas/s (corregido)

| Escenario | Antes | Después |
|---|---|---|
| Navegación 30 páginas/s, 2 min | p95 439 ms, 0 % errores | — |
| Navegación 100 páginas/s, 2 min | **p95 60 s, 39 % errores** | p95 456 ms, 0 % errores (11.928 peticiones) |
| Navegación 200 páginas/s, 90 s | — | p95 523 ms, 0 % errores (17.938 peticiones) |
| Cierre de jornada 300 guardados/s, 1 min | — | p95 234 ms, 0 % errores, 0 pérdidas |

Causa: ~7 consultas por página con 2 conexiones por instancia. Ranking y actividad son iguales para
todos los miembros de una quiniela: ahora van en caché compartida de 30 s por quiniela
(`lib/v2/pool-cache.ts`), invalidada al recalcular el ranking y cuando entra alguien. Una página con
sesión hace ahora ~5 consultas indexadas; con muchos miembros de la misma quiniela, bastantes menos.

Criterio propio del escenario: p95 < 1,2 s y errores < 0,1 %. Cumplido con holgura a 200 páginas/s.

## Lighthouse móvil (preview, simulación 4G; varía ±8 puntos entre ejecuciones)

| Página | Antes | Después | LCP | TBT |
|---|---|---|---|---|
| `/` | 75 | 70–78 | 4,9 s | ~150–370 ms |
| `/liga-mx/calendario` | 57 | 78–87 | 3,6 s | ~90–210 ms |
| `/liga-mx/partido/…` | 71 | 73–79 | 5,1 s | ~100–330 ms |

Accesibilidad 95–96, buenas prácticas 96–100. SEO solo falla en previews (`noindex` y robots.txt tras la protección).

Hecho: no serializar todo `es.json` al cliente (116 KB), Session Replay de Sentry diferido, etiqueta de Google
Ads con `lazyOnload`, fuentes sin `latin-ext`, menos pesos y solo las del LCP precargadas (252 → 131 KB), logo con
`sizes` (servía 1920 px).

Pendiente para llegar a 90: el JavaScript base (~450 KB: Next/React, Sentry, sonner, next-intl, analítica).
