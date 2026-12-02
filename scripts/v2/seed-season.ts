/**
 * Carga (o actualiza) una temporada desde API-Football. Ver lib/v2/seed.ts.
 *
 *   pnpm db:v2:seed-season liga-mx clausura-2027
 */
import { COMPETITIONS } from "@/lib/v2/competitions";
import { seedSeason } from "@/lib/v2/seed";

const [compSlug, seasonSlug] = process.argv.slice(2);
const comp = COMPETITIONS.find((c) => c.slug === compSlug);
const season = comp?.seasons.find((s) => s.slug === seasonSlug);
if (!comp || !season) {
  console.error(`Uso: seed-season <competición> <temporada>. Disponibles: ${COMPETITIONS.flatMap((c) => c.seasons.map((s) => `${c.slug} ${s.slug}`)).join(" | ")}`);
  process.exit(1);
}
console.log(await seedSeason(comp, season));
process.exit(0);
