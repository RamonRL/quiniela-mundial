# Prueba de carga (ADR-001 §6)

Criterios de aceptación en `docs/v2/ADR-001-arquitectura-escalable.md` §6. Todo contra **staging**.

| Escenario | Script | Qué mide |
|---|---|---|
| Gol | `goal.js` | p95 < 300 ms, 0 errores y ≥ 95 % de aciertos de caché en `live.json`; la BD no debe recibir carga |
| Cierre de jornada | `close-round.js` | p95 < 800 ms y 0 pérdidas guardando la jornada a un ritmo constante |
| Navegación | `navigate.js` | p95 < 1,2 s y 0 errores abriendo portada, ranking y jornada con sesión (resultados: docs/v2/loadtest/2026-12-03-navegacion.md) |
| Final de partido | `pnpm db:v2:sync` con muchos pronósticos sembrados | puntuación + ranking en < 30 s |

Preparación: `pnpm tsx --env-file=.env.local scripts/v2/loadtest-users.ts 500 semifinales` (crea usuarios `lt*@quinifut.test`
en staging y `loadtest/users.json`, que NO se sube). Los previews de Vercel están protegidos: para atacarlos hace falta el
secreto de *Protection Bypass for Automation* (`-e BYPASS=…`).
