# QuiniFut v2 — Plan de rework visual y admin

Estado: **implementado** (2026-12-03): V1–V8 y V10. Pendiente: crónicas/moderación con la API de Claude (falta la clave), novedades y patrocinadores. V9 (push) aplazada a las apps nativas.

Objetivo: recuperar toda la calidad visual y las funciones de Quiniela Mundial que tengan sentido en una app de ligas de clubes, y en algún punto ir más allá. Todo ello **sin romper los dos principios de la v2**:

- latencia baja;
- nada de sobrecargar la BD (ADR-001).

---

## 0. Reglas de rendimiento para todo el rework

Cada pieza se implementa respetando estas reglas. Si alguna no puede, se descarta o se rediseña.

1. **Nada de Supabase Realtime ni `router.refresh()` por evento.** En la v1 cada gol re-renderizaba en servidor la página de cada usuario conectado. En la v2, todo lo "en vivo" (hero, marcadores, puntos provisionales) sale de `live.json` en la CDN, con polling y ETag, como ya hace la pantalla de jornada.
2. **El layout no consulta la BD más allá de lo imprescindible.** Por navegación solo se permiten:
   - `getClaims()`, que es local;
   - **una** consulta de membresías, cacheada por petición con `React.cache`.

   En la v1 se hacían 4 consultas por navegación, más 12 en el dashboard.
3. **Cada página de usuario hace como máximo 2–3 consultas indexadas.** Los rankings se leen de `pool_leaderboard`, que está materializado. Nada de cargar el ledger entero en JS, como hacía el perfil de participante de la v1.
4. **Los datos compartidos se sirven desde CDN o ISR**: calendario, tabla, estadísticas de temporada, escudos y páginas públicas.
5. **Las animaciones son CSS** (keyframes de `globals.css`, que ya existen) con `prefers-reduced-motion`. No se añade ninguna librería de animación. El confeti es el canvas casero de la v1.
6. **Las imágenes van pre-dimensionadas** (WebP 64/128/256 en R2, servidas por la CDN). No se usa la optimización de imágenes de Vercel, que se cobra por transformación.
7. Al final se repite la **prueba de carga k6** (los tres escenarios de `loadtest/`) y Lighthouse móvil en las tres pantallas principales. Objetivos:
   - mismos p95 que en `docs/v2/loadtest/2026-12-02-gol.md`;
   - LCP < 2,5 s en 4G.

---

## 1. Qué se recupera, qué se descarta y qué es nuevo

### 1.1 Se recupera (genérico)

| De la v1 | En QuiniFut | Coste BD |
|---|---|---|
| Sistema de diseño completo: tipografías (Big Shoulders, DM Sans, Mona Sans, JetBrains Mono), texturas `.halftone`, `.spotlight` y `.pitch-grid`, `glow`, sombras, keyframes `rise-in` y `live-pulse` | Todas las pantallas v2. Hoy usan tarjetas planas | 0 |
| Shell: sidebar plegable, header con selector de quiniela, menú de usuario, tema claro/oscuro, barra de progreso de navegación, hoja "Más" en móvil, badge de pendientes | Sustituye a `components/v2/shell.tsx` | 1 consulta (membresías + pendientes en la misma) |
| Barra de anuncio de la quiniela (descartable, reaparece si cambia) | Ya existe el dato `pools.announcement` | 0 extra |
| `PageHeader`, `EmptyState`, skeletons `loading.tsx` | Todas las pantallas | 0 |
| **Dashboard**: | Nuevo `/quinielas/[id]`, que pasa a ser la portada de cada quiniela | 2 consultas + `live.json` |
| · hero tipo marcador de TV (en vivo con glow y minuto; si no, cuenta atrás al siguiente partido con tu pronóstico) | | |
| · tarjeta de jugador (posición, puntos, exactos) | | |
| · próximo cierre con cuenta atrás | | |
| · top 5 + "tu posición" | | |
| · actividad reciente (puntos ganados) | | |
| **Ranking**: podio 2-1-3 con corona y medallas, tarjeta "mi posición" con distancia al líder, tabla paginada | `/quinielas/[id]/ranking` | 1 (leaderboard) |
| **Ranking por departamentos**: podio con colores de departamento, tarjetas y diálogo inmersivo | Pase 50+ | 1 |
| **Perfil de participante**: hero con glow, posición, barra de distancia al líder, KPIs y aciertos recientes | `/quinielas/[id]/jugador/[userId]` | 2, agregadas en SQL, sin el ledger entero |
| **Pronosticar**: | Pantalla de jornada | 0 extra |
| · `WinnerPicker` 1·X·2 grande con escudos | | |
| · selector de penales para empates en Liguilla (solo informativo, la v2 puntúa el 90') | | |
| · barra de guardado fija, overlay y toast de guardado con check animado | | |
| **Modo paso a paso**: un partido por pantalla, ruleta 3D anterior/siguiente, autoguardado con debounce, barra de progreso | `/jornada/[round]/paso-a-paso` | Reutiliza la API de guardado |
| **Página de partido**: marcador de tres estados, panel "tu pronóstico" con puntos, pronósticos del grupo al cerrar | Pública, más el panel privado si estás en una quiniela | `live.json` + 1 |
| **Onboarding**: apodo → foto (con recorte) → crear o unirse, transiciones con orbes. Crear incluye modo, logo predefinido y plan con checkout Paddle superpuesto | Sustituye al formulario de apodo actual | 0 extra |
| **Tutorial** con la mascota (spotlight SVG, tarjetas o hoja móvil, confeti final, paso de instalar) | Pasos reescritos para v2 | 1 escritura al terminar |
| **Diálogo de bienvenida** al unirse por invitación | `/i/[código]` → quiniela | 0 |
| **Instalar app (PWA)**: banner con mascota, página `/instalar` (Android nativo, pasos iOS, QR en PC) | Sirve hasta que existan las apps nativas, y después para redirigir a las tiendas | 0 |
| **Perfil y ajustes**: avatar con recorte y compresión, tema, zona horaria (CDMX por defecto, auto-detección) | `/cuenta` | 0 extra |
| **Ajustes de quiniela premium**: | `/ajustes`. Hoy son formularios planos | 0 extra |
| · anuncio con vista previa en vivo | | |
| · logos con recorte (claro/oscuro) y **maqueta del shell** con tu marca | | |
| · 10 logos predefinidos (`public/league-logos`) | | |
| · gestor de departamentos con emoji y color | | |
| · tabla de miembros con búsqueda y orden | | |
| · zona de peligro "ELIMINAR" | | |
| **Chat**: burbujas con avatar, las tuyas en arena, hora corta o fecha | Ya hace polling. Solo cambia el aspecto | 0 extra |
| **Importar pronósticos** de otra quiniela de la misma temporada y modo (oficina ↔ amigos) | Banner en la jornada | 1 `insert … select` bajo demanda |
| **Notas de cambios** ("Novedades") | Tablero en el dashboard; se editan desde el admin | 1, cacheada |
| Cajas de reglas (`scoring-box`), `points-pill`, página `/puntuacion` | Reglas fijas de la v2 | 0 |
| `Counter` / `Reveal` en landing y precios | Landing, `/quiniela-liga-mx` y una nueva `/precios` | 0 (ISR) |
| **OG images** con fuentes y logos (Satori) | Partido, jornada, tabla e invitación | 0 (cacheadas) |

### 1.2 Se descarta (era solo del Mundial)

- Bracket del Mundial y su constructor, ranking de grupos con drag & drop, mejores terceros, repesca.
- Bota de Oro, predicciones especiales, goleador por partido, categorías de color de esas modalidades.
- Páginas de grupos, selecciones y plantillas, sedes, goleadores del torneo, slider de 12 grupos, ticker de datos del Mundial, logo FWC26.
- Minijuegos (bandera / quién es quién): solo tenían sentido con selecciones. Si se quiere uno de clubes, irá en una fase posterior.
- Ranking global por modo: mezcla quinielas privadas y no aporta en la v2. Las quinielas públicas son la D8, fuera del MVP.
- Comparar: la versión de la v1 era casi todo del Mundial. Se sustituye por el "cara a cara" de §1.3.
- Inglés, francés y portugués: QuiniFut es es-MX (`docs/v2/SEO.md`). Los textos de la v2 pasan a `messages/es.json` y no se mantienen otros idiomas. **A confirmar.**

### 1.3 Nuevo (ir más allá)

| Idea | Por qué | Coste |
|---|---|---|
| **Escudos oficiales en HD** en todas partes: partido, jornada, tabla, hero y OG | Decisión (a). Fuente en §2 | 0 en runtime (R2/CDN) |
| **Flechas de movimiento** ▲▼ en el ranking y "subiste 3 puestos esta jornada" | La v1 no lo tenía. Se guarda `prev_rank` en `pool_leaderboard` al reconstruir: una columna en el SQL que ya existe | ~0 |
| **Gráfica de evolución** (puntos por jornada) en el perfil de participante | SVG propio, sin librería | 1 agregada por jornada |
| **Resumen de jornada compartible**: imagen "Hice 14 pts en la J7 · 2.º de 18" para WhatsApp | Viralidad, que es la vía de crecimiento | OG cacheada por (quiniela, usuario, jornada) |
| **Cuadro de Liguilla** visual (solo lectura), generado de las fases knockout | Recupera el atractivo del bracket sin predicciones de bracket | 0 (ISR) |
| **Mini tabla general** en el dashboard (tu equipo resaltado si eliges uno favorito) | Sustituye al slider de grupos | 0 (ISR/JSON) |
| **Estadísticas de la quiniela tras cada cierre**: pronóstico más repetido, quién arriesgó, % que acertó el ganador | Usa los pronósticos cerrados, que ya se cargan en la jornada | 0 extra |
| **Estadísticas de temporada** públicas (goles, empates, mejor ataque y defensa) | SEO + contenido; la v1 lo tenía para el Mundial | 0 (ISR) |
| **Equipo favorito** en el perfil | Personaliza hero y tabla. La base para notificaciones | 1 columna |
| **Recordatorios push** (web push en la PWA; nativas después): "Cierra la J8 en 2 h y te faltan 3" | La v1 no tenía notificaciones. Es la función que más retiene | 1 consulta por cron cada 15 min, set-based |
| Vibración háptica al guardar o cuando se marca un gol que te da puntos (móvil) | Detalle "nativo" | 0 |
| **Banner de "Liguilla"**: estética estadio con cuenta atrás | El `knockout-banner` de la v1, con contenido de Liga MX | 0 |

---

## 2. Escudos en HD

Mediciones del 2026-12-03:

- **API-Football** da PNG de **150×150**. Sirve en listas, pero no en hero ni en OG.
- **TheSportsDB** da escudos de **512×512** (comprobado: América = 512×512, 113 KB) y su liga 4350 está enlazada al id 262 de API-Football.
  - Con la clave gratuita solo devuelve 10 equipos por búsqueda.
  - Para los 18 de Liga MX y las 5 ligas de Centroamérica hace falta su clave de pago (Patreon, unos 9 USD/mes) **o** una carga única equipo a equipo, que es gratuita pero más manual.

**Propuesta:**

1. Script único `scripts/v2/import-crests.ts` que, por cada equipo:
   - usa TheSportsDB a 512 px y, si no lo encuentra, API-Football a 150 px;
   - genera WebP de 64, 128 y 256 px;
   - los sube a R2 (`data.quinifut.com/crests/{teamId}-{size}.webp`, caché inmutable);
   - guarda la ruta en una nueva columna `teams.crest_path`.
2. Componente `<Crest team size>`. Mientras no haya escudo, cae al distintivo de colores actual.
3. El seed diario solo procesa los equipos nuevos (ascensos), así que no hay coste recurrente.

Riesgo: los escudos son marcas registradas. Aceptado (decisión a). Hay que mantener el aviso "no afiliado" (`BRAND.disclaimer`) visible en el pie de página.

---

## 3. Mascota

Se reutiliza `public/mascota.png` en el tutorial, el banner de instalar, el banner de Liguilla, los estados vacíos y el diálogo de bienvenida. Va centralizada en un componente `<Mascot pose>` para poder cambiarla cuando haya una nueva.

---

## 4. Admin: dónde vive y qué tiene

### 4.1 Decisión recomendada: dentro de la app (`/admin`), rehecho móvil primero

| Opción | Pros | Contras |
|---|---|---|
| **Admin en la app** (recomendada) | 0 € extra. Misma auth (`ADMIN_EMAILS`), auditoría y server actions. Accesible desde cualquier navegador. Los avisos de Telegram ya enlazan a `/admin/...` | Hay que mantenerlo. Se resuelve con un admin pequeño: la v2 se opera casi sola por el sync |
| Retool / Appsmith / Budibase | Pantallas CRUD rápidas | Coste mensual o servidor propio. Otra auth. Escribe en la BD saltándose la lógica de dominio (rescore, publicar R2, entitlements) |
| Solo los dashboards de Supabase y Paddle | 0 € | Nada de flujos (resultado manual, moderar, conceder pase). Peligroso para producción |

El admin de la v1 tenía unas 12.000 líneas en 26 secciones, casi todas de carga manual de datos del Mundial. En la v2 el sync lo hace solo, así que el nuevo admin es mucho más pequeño. Además:

- se **desacopla de la v1**: el layout actual exige un `leagueId` v1 y usa el header v1;
- se diseña **para móvil**: tarjetas en vez de tablas anchas y acciones en hojas inferiores.

### 4.2 Secciones del nuevo admin

| Sección | Contenido | Origen |
|---|---|---|
| **Inicio** | KPIs: usuarios (total, nuevos hoy y en 7 días, DAU/WAU), quinielas por tier, ingresos del mes (entitlements × precio), conversión gratis → pago, pronósticos de la jornada | Nuevo (la v1 no tenía ingresos) |
| **Salud del sync** | Última pasada y su duración, errores, cuota de API-Football, antigüedad de `live.json` en R2, partidos atascados en "live", partidos MANUAL. Botones "Forzar sync" y "Republicar" | Nuevo |
| **Competiciones** | Habilitar o deshabilitar liga, "Cargar temporada ahora", informe de cobertura (`check-coverage`), reglas de rondas | Nuevo |
| **Partidos** | Resultado manual y volver a automático. Ya existe; solo se rediseña | v2 |
| **Quinielas** | Buscar, ficha (miembros, tier, actividad), conceder o **revocar** pase, renombrar o borrar quinielas abusivas, ver avisos de `containsMoneyOrPrize` | v1 + v2 |
| **Usuarios** | Buscar, banear o desbanear, cambiar apodo o avatar, borrar cuenta (reutiliza `deleteAccount`) | v1 portado |
| **Moderación de chat** | Últimos mensajes de todas las quinielas, borrar, banear autor | v1 portado |
| **Pagos** | Entitlements (activos, reembolsados), eventos de Paddle, facturas manuales (FAC-…) | v1 rehecho |
| **Leads** | Solicitudes de "más de 250" y de empresas | v1 |
| **Novedades** | Notas de cambios para el dashboard | v1 |
| **Notificaciones** | Interruptores de Telegram por evento, más el nuevo `sync.error` | v1 |
| **Sistema y auditoría** | Conexiones, tamaño de tablas (`public` y `app`), copias de seguridad, auditoría con filtros, geo | v1 portado |

**Nuevo en operación:** aviso de Telegram cuando el sync falla N veces seguidas o `live.json` lleva más de 3 min sin actualizarse durante un partido en vivo. Hoy un fallo del sync pasaría desapercibido.

### 4.3 Conexión con Claude

Tres niveles, de menor a mayor coste:

1. **Servidor MCP de operación de QuiniFut** (recomendado, 0 € de API): un endpoint `/api/admin/mcp` protegido con OAuth/token, que se añade como conector personalizado en Claude (web y móvil).
   - Herramientas de lectura: KPIs, salud del sync, buscar quiniela o usuario.
   - Acciones auditadas: resultado manual, conceder pase, banear, borrar mensaje.
   - Desde el móvil podrías pedir: *"¿cómo va la jornada?, ¿alguna quiniela con nombre raro?, concede el Pase 50 a la quiniela X con la factura FAC-12"*.
   - Reutiliza las mismas funciones de `lib/v2/admin.ts`.
2. **Contenido SEO automático por jornada** (API de Claude, coste de pago): previa y crónica de cada jornada de Liga MX para las páginas públicas.
   - Se generan con un cron de Vercel, no desde tu PC como en la v1.
   - Quedan en estado borrador, y las apruebas desde el admin o el MCP.
   - Unos 20 textos por jornada; coste estimado de **pocos dólares al mes**.
3. **Moderación asistida**: un segundo filtro con Claude para nombres de quiniela y chat que el filtro de palabras no detecta (apuestas encubiertas, insultos). Céntimos al mes.

Los niveles 2 y 3 son un **servicio de pago nuevo** y requieren tu aprobación. El 1 no tiene coste.

---

## 5. Fases de implementación

Cada fase termina con typecheck, lint, tests y auditoría de vocabulario en verde, una prueba manual en local contra staging, un commit y la preview de Vercel.

| Fase | Contenido | Verificación |
|---|---|---|
| **V1. Fundamentos** | Tipografías y texturas en el shell v2. Shell completo (sidebar plegable, header, menú de usuario, tema, progreso, hoja "Más", badge de pendientes). `PageHeader`, `EmptyState`, skeletons. `<Crest>` + import de escudos + columna `crest_path`. `<Mascot>`. Textos a `messages/es.json` | Navegación con ≤1 consulta extra (log de consultas); escudos servidos desde R2 |
| **V2. Pronosticar** | Tarjetas de partido con escudos, `WinnerPicker`, penales en Liguilla, barra, overlay y toast de guardado. Modo paso a paso con autoguardado. Importar pronósticos. Banner de cierre | k6 `close-round.js` mantiene p95 |
| **V3. Dashboard de quiniela** | Hero de marcador (`live.json`), tarjeta de jugador, próximo cierre, top 5, actividad, mini tabla, novedades, banner de Liguilla | k6 `goal.js` mantiene la frescura; 2 consultas por carga |
| **V4. Ranking y perfil** | Podio, mi posición, flechas (`prev_rank`), departamentos inmersivo, perfil de participante con gráfica, estadísticas tras el cierre | — |
| **V5. Partido, públicas y OG** | Marcador de tres estados, panel de tu pronóstico, cuadro de Liguilla, estadísticas de temporada, `/precios` con Counter/Reveal, OG con escudos, resumen compartible de jornada | Lighthouse ≥ 90 en móvil |
| **V6. Onboarding, tutorial e instalar** | Flujo de alta con transiciones y checkout superpuesto, tutorial con mascota y confeti, bienvenida, PWA instalar | Recorrido completo con un usuario nuevo |
| **V7. Ajustes y social** | Ajustes premium (vista previa del anuncio, recorte de logos, maqueta del shell, logos predefinidos, departamentos con emoji), avatar con recorte, chat con burbujas, equipo favorito | — |
| **V8. Admin** | Nuevo admin móvil (§4.2), alertas del sync, MCP de operación (§4.3.1) | Probado desde el móvil |
| **V9. Push** | Web push (VAPID, gratis) con recordatorios de cierre y "tu equipo marcó". Después, en apps nativas | Prueba en Android e iOS (PWA instalada) |
| **V10. Cierre** | k6 completo + Lighthouse, retirar componentes v1 que no se usen, actualizar CLAUDE.md y PROGRESS.md | Resultados en `docs/v2/loadtest/` |

Orden pensado para que lo más visible (pronosticar, dashboard, ranking) llegue primero.

---

## 6. Decisiones (2026-12-03)

1. **Idiomas**: solo español de México.
2. **Escudos HD**: carga única gratuita, equipo a equipo (TheSportsDB con clave libre; si no lo encuentra, API-Football).
3. **Claude**: MCP de operación, sí. Crónicas y previas automáticas **solo si corren sin ningún dispositivo de Ramón**: cron de Vercel + API de Claude (necesita `ANTHROPIC_API_KEY`). Moderación asistida, sí, con la misma clave.
4. **Push**: se aplaza a las apps nativas (V9 fuera de esta tanda).
5. **Minijuegos**: descartados de momento.
