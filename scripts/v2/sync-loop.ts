/**
 * Ejecuta el sync v2 cada minuto (prueba en sombra en local contra staging,
 * hasta que la v2 tenga su cron en producción). `--once` para una pasada.
 *
 *   pnpm db:v2:sync            # bucle
 *   pnpm db:v2:sync --once
 *   pnpm db:v2:sync --until 2026-12-06T01:00:00Z   # se para solo
 */
import { syncLive } from "@/lib/v2/sync";

const once = process.argv.includes("--once");
const untilArg = process.argv[process.argv.indexOf("--until") + 1];
const until = process.argv.includes("--until") ? new Date(untilArg).getTime() : Infinity;
do {
  const t = Date.now();
  try {
    const r = await syncLive();
    console.log(new Date().toISOString(), JSON.stringify(r), `${Date.now() - t}ms`);
  } catch (e) {
    console.error(new Date().toISOString(), "ERROR", (e as Error).message);
  }
  if (once || Date.now() >= until) break;
  await new Promise((r) => setTimeout(r, 60_000 - ((Date.now() - t) % 60_000)));
} while (true);
process.exit(0);
