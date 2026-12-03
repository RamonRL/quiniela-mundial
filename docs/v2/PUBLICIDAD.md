# Publicidad — cumplimiento "no es apuestas" (Google Ads, AdSense, AdMob)

Estado: **propuesto** · 2026-12-02

## 1. Por qué creemos que nos rechazaron

La política de Google trata como juego de azar el juego online **jugado por dinero o premios**, y espera que los juegos sin dinero real lo digan expresamente. La auditoría del repo v1 (`grep` sobre `app/`, `components/`, `lib/`, `messages/`, `public/`, `docs/`) encuentra **señales claras** de que los clasificadores tenían motivos.

## 2. Auditoría de la v1 (repo)

### Hallazgos graves (contenido público)
| Dónde | Qué | Por qué es grave |
|---|---|---|
| `lib/news/seed-data.ts` (~l. 1150–1225), noticia **"Bota de Oro 2026 · Cuotas Mbappé, Kane, Messi y Haaland"** | Cuotas americanas de casas de apuestas ("+600 significa que apostando 100$ ganas 600$"), "la apuesta de valor", "Apuestas alternativas a considerar", "casas internacionales" y "En Quiniela Mundial 2026 puedes **apostar** por tu candidato" | Contenido de apuestas explícito en una página indexada que enlaza al producto. Es probablemente la señal más fuerte. |
| `lib/news/seed-data.ts` l. 1279 | "Las cuotas de mercado a un mes del torneo…" | Ídem |
| `lib/news/seed-data.ts` l. 1076, 1320, 1426 | "Apostar por el goleador del torneo", "Apostar por la Bota de Oro" como descripción **del producto** | Describe nuestro producto como apuesta |
| `messages/es.json` l. 807–809 | `headerEyebrow: "Tus apuestas"`, `headerDesc: "Tus apuestas. Privadas hasta cada cierre."` | La UI llama "apuestas" a los pronósticos |
| `messages/es.json` y `pt.json` l. 2084 | "# participantes **apostaron** por este partido" | Ídem, en la página pública de partido |
| `messages/es.json`/`en.json` l. 117, 431, 434, 1475 | "¿**Premio** para el ganador?", "Perfecto para **premios**…", "prizes" | Asocia el producto a premios |
| `messages/en.json` l. 215, 233–234 | "sweepstake" (en inglés, sorteo con premio) | Término de sorteos |
| `app/[locale]/(public)/checkout/exito/page.tsx` l. 47, 52 | "Comunica **premios** internos…", "…para **entregar premios**" | Página de pago que habla de premios |
| `app/[locale]/(public)/aviso-legal/page.tsx` l. 144–145 | "No hay premios monetarios **garantizados**…; los premios que los participantes acuerden…" | Ambiguo: sugiere que puede haber premios |
| Categoría de noticias `sorteo` (enum `news_category`) | URL `/noticias/categoria/sorteo` | "Sorteo" = sweepstakes para un clasificador, aunque se refiera al sorteo de grupos |

### Hallazgos en documentos internos (no públicos, pero reveladores)
| Dónde | Qué |
|---|---|
| `docs/paddle-application.md` | "for paid corporate plans, the winning company receives a **physical trophy** and social-media coverage". **Contradice "no entregamos premios".** Hay que confirmar si llegó a ofrecerse; en la v2 no se ofrece. |
| `docs/marketing/dia-02/09/11/15/17.html` | Guiones de redes con "apostar por Mbappé", "Apuesta una cerveza si me ganas", "Tu apuesta exacta". Si se publicaron, ese contenido sigue enlazando a la marca. |

### Pendiente de auditar en la BD de producción (no está en el repo)
```sql
-- Noticias publicadas con vocabulario de apuestas
select id, slug, status from news_articles
where status = 'published' and (title || ' ' || coalesce(seo_title,'') || ' ' || excerpt || ' ' || body)
  ~* '(apuest|apost|cuota|momio|casino|loter|jackpot|bote|pozo|premio|dinero real|progol|bet365|codere|caliente\.mx|sweepstake|odds)';
-- Patrocinadores con enlaces a operadores de juego
select id, league_id, alt, link_url from league_sponsors
where link_url ~* '(bet|apuesta|casino|caliente|codere|bwin|1xbet|stake|luckia|sportium|williamhill|betano)';
-- Anuncios fijados de ligas
select id, name, announcement from leagues where announcement ~* '(apuest|premio|bote|pozo|dinero|\$|€|mxn)';
```
**Resultado (2026-12-02, solo lectura sobre producción):**

| Qué | Resultado |
|---|---|
| Noticias publicadas | 137. Con **cuotas u operadores de apuestas**: `candidatos-bota-oro-mundial-2026-mbappe-haaland-lamine` (la peor), `grupos-mundial-2026-favoritos-bombo-muerte`, `convocatoria-francia-mundial-2026-deschamps-mbappe`, `cronica-argelia-austria-mundial-2026-doblete-mahrez`, `cronica-portugal-croacia-mundial-2026-ramos-agonico` (las dos últimas pueden ser falsos positivos por "+NNN"; revisar). Describen el **producto como "apostar"**: la Bota de Oro, `grupos-…-bombo-muerte`, `como-funciona-quiniela-mundial-amigos-2026` y `formato-mundial-2026-48-selecciones-12-grupos`. El resto de coincidencias es uso futbolístico ("apuesta por Son", "premio Balón de Oro"). |
| Patrocinadores | 20 en total; **ninguno** con dominios de juego |
| Anuncios fijados de ligas | **2 con premios en dinero escritos por los dueños**: "1st Place: 500$ 2nd Place: 300$ 3rd Place: 200$" y "EL GANADOR RECIBE UN VALE EN AMAZON DE 300€". Estaban tras el login (Google no los ve), pero **es exactamente lo que la v2 debe impedir**. |
| Tablón de novedades | 0 |
| Último backup de BD registrado | 2026-10-14 |

Acciones en la v2:
- **Moderación del anuncio fijado y del nombre y descripción de la quiniela**: al guardar, se rechazan importes y menciones de premios (`$`, `€`, `MXN`, "premio", "vale", "bote", "pozo", "apuesta"…), con el mensaje "QuiniFut no permite premios ni dinero en las quinielas". Lo prohíben también los Términos (contenido de usuario).
- Archivo del Mundial: las 4–5 noticias marcadas no se incluyen en el snapshot (410) y las 4 que llaman "apostar" al producto se corrigen antes del snapshot.

**Ninguno de estos contenidos pasa a la v2**: no hay noticias en el MVP, los textos se reescriben y el archivo del Mundial (D5) se genera **excluyendo** la noticia de cuotas (410 Gone) y con los textos de "apuestas" corregidos antes del snapshot.

## 3. Reglas de contenido de la v2

**Prohibido** en código, textos, metadatos, URLs, `alt`, nombres de fichero, emails, fichas de tienda y anuncios:
`apuesta, apostar, apostador, bote, pozo, premio(s), ganar dinero, dinero real (salvo en la negación "sin dinero real"), cuota, momio, casino, lotería, jackpot, Progol, sorteo, sweepstake, bet, odds, gambling`.

**Vocabulario aprobado**: pronóstico, puntos, ranking, tabla, quiniela entre amigos, liga privada, jornada, aciertos, "gratis y sin apuestas", "compite por puntos".

**"Quiniela" y "QuiniFut" siempre con contexto**: en México "quiniela" se asocia a Progol y a quinielas de pago. En cada página pública, el primer bloque visible incluye "gratis y sin apuestas" y "QuiniFut no gestiona dinero ni entrega premios".

**Guarda automática** (CI): `scripts/v2/audit-vocabulary.ts` recorre `app/`, `components/`, `lib/`, `messages/`, `public/` y falla el CI si aparece un término prohibido fuera de una lista de excepciones con justificación (por ejemplo, la propia frase "no es una plataforma de apuestas" en el footer y en los términos). Se añade al workflow de CI existente.

**Cero contenido de juego**: sin enlaces, afiliados, patrocinadores ni widgets de operadores de juego. El formulario de patrocinadores (`pool_sponsors`) valida `link_url` contra una lista de dominios bloqueados, y sus términos lo prohíben. Sin cuotas ni probabilidades de casas de apuestas junto a los partidos, ni siquiera "probabilidades" estadísticas propias en el MVP.

**Premios**: ninguna página pública menciona premios. El anuncio fijado de las empresas se describe como "avisos, normas y fechas". Los Términos sí recogen que cualquier acuerdo entre participantes es ajeno a la plataforma (requisito legal), en lenguaje neutro.

## 4. Declaraciones visibles (textos base, es-MX)

- **Footer (todas las páginas)**: "QuiniFut no es una plataforma de apuestas. No gestiona dinero ni entrega premios. No está afiliada a ninguna liga, federación o club."
- **Home y landings, arriba del todo**: "Quinielas de fútbol entre amigos, **gratis y sin apuestas**. Compite por puntos y por el primer lugar del ranking."
- **Landings y anuncios**: "Gratis. Incluye compras opcionales dentro de la web/app (planes para grupos grandes)." Lo pide la política de juegos de Google.
- **FAQ**: "¿QuiniFut es una casa de apuestas?" → No… ; "¿Hay premios?" → QuiniFut no entrega premios ni gestiona dinero… ; "¿Qué pago?" → Solo funciones del software…
- **Checkout**: ver ADR-004 §6.
- **Términos**: sección 1 "Naturaleza del servicio" (SaaS, no apuestas, sin premios, sin intermediación de pagos, no afiliación).

## 5. Checklist de cumplimiento

### Antes de lanzar la v2 (Fase 1)
- [ ] `audit-vocabulary` en verde en el CI.
- [ ] Footer, FAQ, términos, privacidad, cookies y aviso legal nuevos publicados (pendientes de revisión por abogado, marcados como tal internamente).
- [ ] Landings `/quiniela-liga-mx` y `/quiniela-para-la-oficina`: "sin apuestas" arriba, sin dinero, mención de compras opcionales, rápidas (LCP < 2,5 s).
- [ ] Ningún asset del Mundial (escudos, banderas, fotos de jugadores, logo FIFA) en la v2. Equipos con avatar genérico de color.
- [ ] Patrocinadores: validación de dominios bloqueados.
- [ ] Queries de §2 ejecutadas y limpieza del archivo.

### Antes de pedir AdSense / apelar en Google Ads (Fase 4)
- [ ] Política de privacidad y de cookies con publicidad de terceros, cookies de Google y enlace a "Cómo usa Google los datos".
- [ ] **CMP certificada por Google** para EEE/Reino Unido/Suiza. Propuesta: la de **Google "Privacidad y mensajes"** (incluida en AdSense/AdMob, gratuita y certificada). Consent Mode v2 en gtag. **Sin coste nuevo.**
- [ ] `ads.txt` en `quinifut.com/ads.txt` y `app-ads.txt` en el dominio declarado como web del desarrollador en las tiendas.
- [ ] Contenido público útil indexado (calendarios, tablas, jornadas) y no solo login.
- [ ] Ubicaciones: sin anuncios en el flujo de guardar pronósticos, checkout, login ni en la app de empresa; espacios reservados (sin CLS). Los planes de pago no muestran anuncios.
- [ ] **Bloqueo de categorías sensibles** en AdSense y AdMob: "Juegos de azar y apuestas" (y "Citas", "Alcohol" por la audiencia). Bloquear también por URL a operadores conocidos de MX/CA.
- [ ] Ficha de tienda y descripción con la declaración de §4.
- [ ] Revisar las cuentas existentes de Ads/AdSense: **usar las mismas cuentas** (crear cuentas nuevas para esquivar una suspensión es "elusión de sistemas" y puede suspender todo).

## 6. Medición de conversiones
Eventos: `sign_up`, `create_pool`, `join_pool`, `purchase` (con valor y moneda). Se envían con gtag + **Consent Mode v2** (sin consentimiento, pings sin cookies en el EEE) y Enhanced Conversions solo con consentimiento. El evento `purchase` sale del webhook confirmado (no de la página de éxito) vía Measurement Protocol, para no contar duplicados.

## 7. Texto de apelación (borrador, enviar con la v2 publicada)

> **Subject: Policy review request — QuiniFut (quinifut.com) is a free social prediction tool, not gambling**
>
> Hello,
>
> We'd like to request a review of our account under the Gambling and games policy. We have rebuilt our product and moved it to a new domain, quinifut.com, to make its nature unambiguous.
>
> **What QuiniFut is:** a software tool (SaaS) that lets groups of friends, families and coworkers create private football prediction leagues ("quinielas"). Users predict match results and earn **points** on a leaderboard. Joining and playing is free.
>
> **What QuiniFut is not:**
> - It does not offer or promote real-money betting, and has no entry fees.
> - It does not hold, collect or transfer users' money, and **does not award prizes of any kind**.
> - It has no links to, ads for, sponsorships with or affiliate relationships with betting or gambling operators, and does not show betting odds.
>
> **What users can pay for:** optional software features (larger groups and company tools such as departments and exports). This is disclosed on our landing pages as optional in-app purchases.
>
> **Changes we made:** we removed content from our previous site that referenced betting odds, and we removed all betting-related wording. We added a permanent disclaimer to every page ("QuiniFut is not a betting platform; it doesn't handle money or award prizes"), updated our Terms, FAQ and privacy and cookie policies, and blocked gambling ad categories.
>
> References: Terms — https://quinifut.com/terminos · FAQ — https://quinifut.com/faq · Landing page — https://quinifut.com/quiniela-liga-mx
>
> Thank you for your time.

(Versión en español disponible si la cuenta opera en español.)

## 8. Anuncios en la web (AdSense): preparado y apagado

Implementado el 2026-12-03, **sin activar**. Mientras no exista `NEXT_PUBLIC_ADSENSE_CLIENT` no se pinta ningún hueco, no
se carga el script de AdSense y `/ads.txt` responde 404.

**Piezas**
- `components/v2/ad-slot.tsx` — `<AdSlot placement hideAds>`. Solo bloques manuales; alto reservado (sin CLS); script con
  `lazyOnload` y solo en páginas con hueco; sin refresco (un anuncio por montaje). No se pinta:
  - en quinielas con Pase 20 o superior (`canUse(tier, "no_ads")`);
  - dentro de la app nativa (user agent con `QuiniFutApp`, ver ADR-003): AdSense no se permite en WebViews; allí irá AdMob.
- `app/ads.txt/route.ts` — se genera a partir del ID de editor.
- Consent Mode v2 en `components/analytics/google-tag.tsx`: todo denegado por defecto en EEE, Reino Unido y Suiza. El banner
  lo pone la CMP de Google ("Privacidad y mensajes" de AdSense) al activarla en la consola: no requiere código.

**Ubicaciones** (nunca entre partidos ni junto a controles de pronóstico):

| Ubicación (`placement`) | Página | Formato |
|---|---|---|
| `pool-home-top` | Portada de quiniela, tras el marcador | Banner 100 px |
| `pool-home-bottom` | Portada de quiniela, antes de la tabla | Libre |
| `ranking` | Ranking, tras el podio | Libre |
| `round-top` | Jornada, bajo la tira de jornadas (separado del formulario) | Banner 100 px |
| `round-bottom` | Jornada, tras el último partido y lejos del botón de guardar | Libre |
| `match-top` / `match-bottom` | Ficha pública de partido | Banner / libre |
| `public-list` | Calendario (cada 3 jornadas), tabla, jornada pública, Liguilla, estadísticas | Libre |

Sin anuncios en: landing, login, cuenta, ajustes, ampliar/pagos, chat, paso a paso, invitación y `/gestion`.

**Para activar** (cuando Google apruebe la cuenta):
1. En AdSense: crear un bloque de anuncios por ubicación, bloquear categorías sensibles (§5), desactivar los anuncios
   automáticos (anclados e intersticiales taparían la barra inferior) y activar el mensaje de consentimiento (CMP) para EEE/RU.
2. En Vercel (producción): `NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-…` y
   `NEXT_PUBLIC_ADSENSE_SLOTS={"pool-home-top":"…","pool-home-bottom":"…","ranking":"…","round-top":"…","round-bottom":"…","match-top":"…","match-bottom":"…","public-list":"…"}`.
3. Redesplegar y comprobar `https://quinifut.com/ads.txt`.
4. La política de cookies cambia sola al existir `NEXT_PUBLIC_ADSENSE_CLIENT` (`lib/v2/legal-content.ts`, sección 3): revisarla con el abogado junto al resto de textos legales.
