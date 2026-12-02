# SEO — QuiniFut (foco México)

Estado: **propuesto** · 2026-12-02

## 1. Estructura de URLs

Principio: **el contenido de cada liga es único por país**, así que no necesita variantes por país ni hreflang. Solo las páginas genéricas, que cambian por país (home, precios en otra moneda, landings), llevan variantes con hreflang.

```text
/                                     home es-MX (+ x-default)
/cr/  /gt/  /hn/  /sv/  /pa/          home por país (Fase 2) — hreflang con /
/precios   /cr/precios …              precios (moneda local, pintada en cliente)
/quiniela-liga-mx                     landing de campaña (sin apuestas, sin dinero)
/quiniela-para-la-oficina             landing B2B

/liga-mx                              hub de la competición (temporada actual)
/liga-mx/calendario                   calendario y resultados (temporada actual)
/liga-mx/tabla                        tabla general
/liga-mx/liguilla                     cuadro de liguilla (cuando exista)
/liga-mx/jornada/5                    jornada de la temporada actual
/liga-mx/clausura-2027/jornada/5      URL canónica permanente de esa jornada
/liga-mx/partido/america-vs-guadalajara-2027-02-14   partido (slug estable)
/liga-mx/equipo/america               equipo (sin logo oficial)

/costa-rica/…  /guatemala/…  /honduras/…  /el-salvador/…  /panama/…   (Fase 2, mismo patrón)

/i/CODIGO                             invitación (noindex)
/terminos /privacidad /cookies /aviso-legal /faq
```

- Las URLs de "temporada actual" (`/liga-mx/jornada/5`) llevan `canonical` a la URL con temporada. Así no se acumula contenido duplicado entre torneos y las páginas viejas siguen siendo útiles.
- **es-MX sin prefijo** (hoy el español ya va sin prefijo, `localePrefix: "as-needed"`). Los locales en/fr/pt se mantienen en la infraestructura, pero **sin enlazar ni incluir en el sitemap** hasta que tengan contenido (evita páginas "thin"). Más adelante, `/en/` para hispanos en EE. UU.
- Los países son una dimensión distinta del idioma: no se crean como locales de next-intl (`es-CR`…), sino como segmento `[country]` en las pocas páginas genéricas.

### hreflang (solo en home, precios y landings)
```html
<link rel="alternate" hreflang="es-MX" href="https://quinifut.com/" />
<link rel="alternate" hreflang="es-CR" href="https://quinifut.com/cr/" />
<link rel="alternate" hreflang="es-GT" href="https://quinifut.com/gt/" />
<link rel="alternate" hreflang="es-HN" href="https://quinifut.com/hn/" />
<link rel="alternate" hreflang="es-SV" href="https://quinifut.com/sv/" />
<link rel="alternate" hreflang="es-PA" href="https://quinifut.com/pa/" />
<link rel="alternate" hreflang="x-default" href="https://quinifut.com/" />
```
En la Fase 1 solo existe `/`, así que no hay hreflang hasta que haya países.

## 2. Páginas objetivo y palabras clave

| Página | Intención | Title (≤ 60) |
|---|---|---|
| `/` | marca + "quiniela liga mx gratis" | QuiniFut · Quiniela Liga MX gratis con amigos, sin apuestas |
| `/quiniela-liga-mx` | "quiniela liga mx", "quiniela clausura 2027" | Quiniela Liga MX Clausura 2027 · Gratis y sin apuestas |
| `/quiniela-para-la-oficina` | "quiniela para la oficina", "quiniela empresa" | Quiniela para la oficina · Ranking por departamentos |
| `/liga-mx/calendario` | "calendario liga mx clausura 2027" | Calendario Liga MX Clausura 2027 · Fechas y resultados |
| `/liga-mx/tabla` | "tabla general liga mx" | Tabla general Liga MX Clausura 2027 |
| `/liga-mx/jornada/N` | "jornada N liga mx" | Jornada N Liga MX · Partidos, horarios y resultados |
| `/liga-mx/liguilla` | "liguilla clausura 2027" | Liguilla Clausura 2027 · Cruces y resultados |
| `/liga-mx/partido/…` | "américa vs chivas" | América vs Guadalajara · Jornada 6 Clausura 2027 |

Vocabulario: quiniela, jornada, liguilla, Clausura 2027, tabla general, "quiniela con amigos", "quiniela para la oficina", **siempre con el contexto "gratis y sin apuestas"** (PUBLICIDAD.md §3). Se evitan "pronóstico ganador", "premio" y "gana".

Cada página pública tiene **contenido propio útil** (requisito de AdSense): horarios en hora de CDMX, resultados, tabla, racha de cada equipo, "cómo pronosticaron los usuarios de QuiniFut" (agregado y anónimo, después del cierre) y enlaces internos jornada ↔ partido ↔ equipo.

## 3. Técnica
- **Caché**: ISR con `revalidateTag` desde el sync (ADR-001). Las páginas públicas no leen cookies, y el middleware las excluye.
- **Horarios**: en zona horaria de la liga (`competitions.default_tz`, America/Mexico_City) en el HTML. Si el usuario está logueado, el cliente reformatea a la suya. El HTML cacheado nunca depende del usuario.
- **OG images dinámicas** (`opengraph-image.tsx` por ruta): liga, jornada y partido con avatares genéricos de color, **sin escudos oficiales**.
- **Datos estructurados (JSON-LD)**:
  - `Organization` (home), `WebSite`.
  - `SportsEvent` por partido (`homeTeam`/`awayTeam` como `SportsTeam`, `startDate`, `eventStatus`, `location` solo con el nombre del estadio si lo da el proveedor).
  - `SportsOrganization` (la liga, descriptiva), `SportsTeam` (página de equipo).
  - `BreadcrumbList` en todas; `FAQPage` en `/faq` y landings.
- **Sitemaps**: `/sitemap.xml` como índice → `/sitemaps/static.xml`, `/sitemaps/liga-mx-clausura-2027.xml` (jornadas, partidos, equipos). Se generan desde la BD y se cachean 1 h.
- **robots**: disallow de `/i/`, `/api/`, `/admin`, rutas privadas; enlace al sitemap. `noindex` en las páginas autenticadas.
- **Core Web Vitals en móvil**: sin JS de terceros por encima del pliegue, fuentes con `next/font`, imágenes con dimensiones, anuncios (Fase 4) con espacio reservado (CLS 0). Objetivo: LCP < 2,5 s en 4G, INP < 200 ms.

## 4. Redirecciones 301 desde quinielamundial.es

`quinielamundial.es` sigue en el proyecto de Vercel actual como dominio con redirección (reglas en `vercel.json`/`vercel.ts` o middleware mínimo):

| Origen | Destino |
|---|---|
| `/` | `https://quinifut.com/` |
| `/precios`, `/precios/*` | `/precios` |
| `/faq` | `/faq` |
| `/terminos`, `/privacidad`, `/cookies`, `/aviso-legal`, `/contacto` | misma ruta |
| `/calendario`, `/grupos/*`, `/bracket`, `/goleadores`, `/equipos/*`, `/sedes/*`, `/partido/*` | `https://archivo.quinifut.com/…` (misma ruta en el snapshot del Mundial, D5) o, si no hay archivo, `/` |
| `/noticias/*` | snapshot del archivo (las noticias del Mundial no tienen equivalente en la v2). **Excepto** la noticia con cuotas de apuestas, que se elimina del archivo y devuelve 410 (PUBLICIDAD.md §2). |
| `/invite/*` | `/` (las invitaciones del Mundial ya no valen) |
| `/en/*`, `/fr/*`, `/pt/*` | equivalente en `/en/…` o `/` |
| resto | `/` |

Además: cambio de dirección en Google Search Console (propiedad de dominio de quinielamundial.es → quinifut.com) el día del lanzamiento y mantener las redirecciones **al menos 12 meses** (renovar el dominio .es).

## 5. Medición
- Search Console para quinifut.com desde la Fase 0 (verificación por DNS).
- Vercel Analytics (ya instalado) + conversiones de Google Ads con Consent Mode v2 (PUBLICIDAD.md §6).
