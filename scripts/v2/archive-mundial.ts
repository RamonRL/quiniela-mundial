/**
 * Archivo estático del Mundial 2026 (decisión D5, docs/v2/PLAN.md).
 *
 * Rastrea las páginas PÚBLICAS de un despliegue de la v1 (el último de `main`
 * antes de la página de cierre) y genera un sitio estático en `archive/mundial-2026/`:
 * `ruta/index.html` sin JavaScript (solo JSON-LD), con su CSS, fuentes e imágenes,
 * un aviso de archivo arriba y los enlaces a la app reescritos a QuiniFut.
 * Nada de datos de usuarios: no se rastrean rankings, ligas ni perfiles.
 *
 *   pnpm tsx scripts/v2/archive-mundial.ts --base https://…vercel.app --bypass <secreto> [--origin https://mundial.quinifut.com]
 *
 * Publicar el resultado (Cloudflare Pages, R2…) es un paso aparte y manual.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const arg = (n: string, d?: string) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > -1 ? process.argv[i + 1] : d;
};
const BASE = arg("base")?.replace(/\/$/, "");
const BYPASS = arg("bypass");
const ORIGIN = arg("origin", "https://mundial.quinifut.com")!;
const OUT = arg("out", "archive/mundial-2026")!;
const APP = "https://quinifut.com";
if (!BASE) throw new Error("Falta --base");

/** Rutas que se archivan (contenido del torneo). Todo lo demás enlaza a QuiniFut. */
const KEEP = /^\/(|calendario|bracket|goleadores|puntuacion|faq|grupos|grupos\/[A-L]|grupos\/terceros|equipos|equipos\/[A-Z]{3}|sedes|sedes\/[a-z0-9-]+|partido\/\d+|noticias|noticias\/categoria\/[a-z0-9-]+|noticias\/[a-z0-9-]+)$/;
const SEEDS = ["/", "/calendario", "/bracket", "/goleadores", "/grupos", "/grupos/terceros", "/equipos", "/sedes", "/noticias", "/puntuacion", "/faq"];
for (let i = 1; i <= 104; i++) SEEDS.push(`/partido/${i}`);

const headers: Record<string, string> = BYPASS ? { "x-vercel-protection-bypass": BYPASS } : {};
const pages = new Set<string>();
const queue = [...SEEDS];
const assets = new Set<string>();
let bytes = 0;

const BANNER = `<div style="position:relative;z-index:9999;background:#e5484d;color:#fff;font:600 14px/1.4 system-ui,sans-serif;padding:10px 16px;text-align:center">
Archivo del Mundial 2026 · Esta página ya no se actualiza. <a href="${APP}" style="color:#fff;text-decoration:underline">Juega ahora tu quiniela de la Liga MX en QuiniFut →</a></div>`;

async function get(path: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await fetch(BASE + path, { headers, redirect: "manual" }).catch(() => null);
    if (r && (r.ok || (r.status >= 300 && r.status < 400) || r.status === 404)) return r;
    await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
  }
  return null;
}

function rewriteLinks(html: string) {
  return html.replace(/href="(\/[^"#]*)(#[^"]*)?"/g, (m, p: string, hash = "") => {
    const clean = p.split("?")[0].replace(/\/$/, "") || "/";
    if (clean.startsWith("/_next/") || /\.[a-z0-9]{2,5}$/i.test(clean)) return m; // assets
    if (KEEP.test(clean)) {
      if (!pages.has(clean)) queue.push(clean);
      return `href="${clean}${hash}"`;
    }
    return `href="${APP}"`; // app, login, precios, minijuegos… → QuiniFut
  });
}

function transform(html: string) {
  let s = html;
  // Sin JavaScript: fuera scripts (salvo JSON-LD) y sus precargas.
  s = s.replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/g, "");
  s = s.replace(/<link[^>]+rel="(?:preload|modulepreload)"[^>]+as="script"[^>]*>/g, "").replace(/<link[^>]+as="script"[^>]+rel="(?:preload|modulepreload)"[^>]*>/g, "");
  // Optimizador de imágenes de Next → fichero original.
  s = s.replace(/\/_next\/image\?url=([^&"\s]+)[^"\s,]*/g, (_m, enc: string) => decodeURIComponent(enc));
  s = s.replace(/srcSet="[^"]*"|srcset="[^"]*"/g, "");
  // Dominio y avisos.
  s = s.replaceAll("https://quinielamundial.es", ORIGIN).replace(/<meta name="robots"[^>]*>/g, "");
  s = s.replace(/<body([^>]*)>/, `<body$1>${BANNER}`);
  s = rewriteLinks(s);
  for (const m of s.matchAll(/(?:src|href)="(\/[^"?#]+\.(?:css|woff2?|ttf|png|jpe?g|webp|svg|ico|avif|gif))"/g)) assets.add(m[1]);
  return s;
}

async function save(path: string, body: Uint8Array | string) {
  const file = join(OUT, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, body);
  bytes += typeof body === "string" ? Buffer.byteLength(body) : body.byteLength;
}

while (queue.length) {
  const path = queue.shift()!;
  if (pages.has(path) || !KEEP.test(path)) continue;
  pages.add(path);
  const r = await get(path);
  if (!r?.ok) {
    console.warn(`  ${r?.status ?? "ERR"} ${path}`);
    continue;
  }
  const html = transform(await r.text());
  await save(path === "/" ? "index.html" : `${path}/index.html`, html);
  if (pages.size % 25 === 0) console.log(`${pages.size} páginas…`);
}

// Recursos: CSS (y las fuentes/imágenes que referencia), imágenes y ficheros de public/.
const done = new Set<string>();
const pending = [...assets];
while (pending.length) {
  const a = pending.shift()!;
  if (done.has(a)) continue;
  done.add(a);
  const r = await get(a);
  if (!r?.ok) continue;
  const buf = new Uint8Array(await r.arrayBuffer());
  if (a.endsWith(".css")) {
    const css = Buffer.from(buf).toString("utf8");
    for (const m of css.matchAll(/url\((?:"|')?(\/[^)"']+)(?:"|')?\)/g)) pending.push(m[1].split("?")[0]);
  }
  await save(a, buf);
}

await save("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`);
await save("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...pages].map((p) => `<url><loc>${ORIGIN}${p === "/" ? "/" : p}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`Listo: ${pages.size} páginas, ${done.size} recursos, ${(bytes / 1024 / 1024).toFixed(1)} MB en ${OUT}`);
