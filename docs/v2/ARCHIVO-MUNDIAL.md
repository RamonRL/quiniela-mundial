# Archivo estático del Mundial 2026 (D5)

Generado el 2026-12-03 con `scripts/v2/archive-mundial.ts` desde el último despliegue de la v1 en `main`
(`quiniela-mundial-bju1zkkvo…`, commit `d600a6d`), con el bypass de protección de Vercel. Producción
(quinielamundial.es) ya sirve una página de cierre ("Pitido final") desde hace semanas.

**Contenido:** 309 páginas (inicio, calendario, bracket, goleadores, grupos, selecciones, sedes, los 104
partidos, noticias y categorías, puntuación, FAQ), 17 MB de HTML y CSS + ~1.400 imágenes (banderas, fotos y
portadas copiadas de Storage para no depender de él). Sin JavaScript y sin datos de usuarios: no se rastrean
rankings, ligas ni perfiles. Cada página lleva un aviso de archivo con enlace a QuiniFut; los enlaces a la
app (entrar, crear quiniela, precios, minijuegos) van a quinifut.com.

Salida: `archive/mundial-2026/` (en `.gitignore`; se regenera con el script). Detalles técnicos:
- El streaming de React se resuelve al generar (`$RC`/`$RS`): sin eso las páginas quedaban en esqueleto.
- `auth.quinielamundial.es` (dominio propio de Storage) ya no responde (Cloudflare 1014); las imágenes se
  descargan del dominio original de Supabase.
- Dos huecos cosméticos sin resolver (un icono de la home y unas filas de una noticia).

## Publicar (pendiente de aprobación)

Propuesta: **Cloudflare Pages** (gratis, sirve `ruta/index.html` sin configuración) con dominio
`mundial.quinifut.com`:

```bash
npx wrangler pages deploy archive/mundial-2026 --project-name quinifut-mundial-2026
# y en Cloudflare: dominio personalizado mundial.quinifut.com → ese proyecto
```

Después, al apuntar quinielamundial.es a la v2, las redirecciones de `next.config.ts` mandan el contenido del
Mundial a `MUNDIAL_ARCHIVE_URL` (por defecto `https://mundial.quinifut.com`) con la misma ruta, y el resto a
quinifut.com. Las tablas del Mundial en producción se exportan y se borran solo cuando lo apruebes.
