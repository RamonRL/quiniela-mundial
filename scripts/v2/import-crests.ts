/**
 * Escudos HD de los equipos → R2 (`crests/{teamId}-{64|128|256}.webp`) y
 * `app.teams.crest_path`. Carga única y gratuita (docs/v2/PLAN-VISUAL.md §2):
 * TheSportsDB (512 px, clave libre "123", un equipo por búsqueda) confirmando
 * el id de API-Football; si no aparece, el PNG de 150 px de API-Football.
 *
 *   pnpm db:v2:crests          # solo equipos sin escudo
 *   pnpm db:v2:crests --all    # rehace todos
 */
import { eq, isNull } from "drizzle-orm";
import sharp from "sharp";
import { db } from "@/lib/db";
import { teams } from "@/lib/db/schema-v2";
import { publishBytes } from "@/lib/v2/publish";

const SIZES = [64, 128, 256] as const;
const IMMUTABLE = "public, max-age=31536000, immutable";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type TsdbTeam = { strTeam: string; idAPIfootball: string | null; strBadge: string | null };

/** Variantes del nombre: el proveedor dice "Club America", TheSportsDB "América". */
function nameVariants(name: string, short: string) {
  const strip = (s: string) => s.replace(/\b(FC|CF|CD|Club|Deportivo|SC|CSD|AD|UANL|UNAM)\b\.?/gi, "").replace(/\s+/g, " ").trim();
  return [...new Set([name, strip(name), short, strip(short)].filter((s) => s.length > 2))];
}

async function tsdbBadge(name: string, short: string, providerId: number): Promise<string | null> {
  for (const q of nameVariants(name, short)) {
    let text = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      await sleep(3_000); // clave libre: ~30 peticiones/min
      const r = await fetch(`https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${encodeURIComponent(q)}`);
      text = await r.text();
      if (r.ok && text.startsWith("{")) break;
      console.warn(`  límite de TheSportsDB (${r.status}), espero 60 s`);
      text = "";
      await sleep(60_000);
    }
    if (!text) continue;
    const list = (JSON.parse(text) as { teams: TsdbTeam[] | null }).teams ?? [];
    const hit = list.find((t) => Number(t.idAPIfootball) === providerId && t.strBadge);
    if (hit) return hit.strBadge;
  }
  return null;
}

const all = process.argv.includes("--all");
const rows = await db
  .select({ id: teams.id, name: teams.name, shortName: teams.shortName, providerTeamId: teams.providerTeamId })
  .from(teams)
  .where(all ? undefined : isNull(teams.crestPath));

let hd = 0;
let low = 0;
const missing: string[] = [];
for (const t of rows) {
  if (!t.providerTeamId) {
    missing.push(t.name);
    continue;
  }
  const badge = await tsdbBadge(t.name, t.shortName, t.providerTeamId);
  const src = badge ?? `https://media.api-sports.io/football/teams/${t.providerTeamId}.png`;
  const res = await fetch(src);
  if (!res.ok) {
    missing.push(t.name);
    continue;
  }
  const input = Buffer.from(await res.arrayBuffer());
  for (const size of SIZES) {
    const webp = await sharp(input).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88 }).toBuffer();
    await publishBytes(`crests/${t.id}-${size}.webp`, new Uint8Array(webp), "image/webp", IMMUTABLE);
  }
  await db.update(teams).set({ crestPath: `crests/${t.id}` }).where(eq(teams.id, t.id));
  if (badge) hd++;
  else low++;
  console.log(`${badge ? "HD " : "150"} ${t.name}`);
}
console.log(`Listo: ${hd} en HD, ${low} a 150 px, ${missing.length} sin escudo${missing.length ? `: ${missing.join(", ")}` : ""}.`);
process.exit(0);
