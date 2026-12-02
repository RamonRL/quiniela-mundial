export {};
/**
 * Fase 0 · Verifica la cobertura de API-Football para las ligas de la v2.
 * Solo lectura (≈ 4 llamadas por país). Uso:
 *   pnpm tsx --env-file=.env.local scripts/v2/check-coverage.ts
 */
const COUNTRIES = ["Mexico", "Costa-Rica", "Guatemala", "Honduras", "El-Salvador", "Panama"];

async function af<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const url = new URL(`https://v3.football.api-sports.io${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { "x-apisports-key": process.env.API_FOOTBALL_KEY ?? "" } });
  const json = await res.json();
  if (!res.ok || (Array.isArray(json.errors) ? json.errors.length : Object.keys(json.errors ?? {}).length))
    throw new Error(`${path}: HTTP ${res.status} ${JSON.stringify(json.errors)}`);
  return json.response as T;
}

type League = {
  league: { id: number; name: string; type: string };
  seasons: { year: number; current: boolean; start: string; end: string; coverage: { fixtures: Record<string, boolean>; standings: boolean } }[];
};
type Fixture = { fixture: { status: { short: string; elapsed: number | null } }; league: { round: string }; goals: { home: number | null; away: number | null } };

for (const country of COUNTRIES) {
  const leagues = await af<League[]>("/leagues", { country, type: "league" });
  // La primera división suele ser la de id más bajo; listamos todas por si acaso.
  for (const l of leagues) {
    const cur = l.seasons.find((s) => s.current);
    if (!cur) continue;
    console.log(`\n${country} · ${l.league.name} (id ${l.league.id}) · season ${cur.year} [${cur.start} → ${cur.end}]`);
    console.log(`  coverage: fixtures=${JSON.stringify(cur.coverage.fixtures)} standings=${cur.coverage.standings}`);
    if (leagues.indexOf(l) > 0) continue; // detalle solo de la principal, para ahorrar cuota
    try { await detail(l, cur.year); } catch (e) { console.log(`  detalle no disponible: ${(e as Error).message}`); }
  }
}

async function detail(l: League, year: number) {
  const rounds = await af<string[]>("/fixtures/rounds", { league: l.league.id, season: year });
  console.log(`  rondas (${rounds.length}): ${rounds.slice(0, 3).join(" | ")} … ${rounds.slice(-6).join(" | ")}`);
  const last = await af<Fixture[]>("/fixtures", { league: l.league.id, season: year, last: 20 });
  const finished = last.filter((f) => ["FT", "AET", "PEN"].includes(f.fixture.status.short));
  const withScore = finished.filter((f) => f.goals.home != null && f.goals.away != null);
  const odd = last.filter((f) => !["FT", "AET", "PEN"].includes(f.fixture.status.short)).map((f) => f.fixture.status.short);
  console.log(`  últimos 20: ${finished.length} finalizados, ${withScore.length} con marcador; otros estados: ${odd.join(",") || "-"}`);
}
