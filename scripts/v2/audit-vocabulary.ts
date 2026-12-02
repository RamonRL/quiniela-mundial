/**
 * Auditoría de vocabulario (docs/v2/PUBLICIDAD.md §3): falla si el código v2
 * contiene términos de apuestas o premios fuera de una negación explícita
 * ("sin apuestas", "no entrega premios"…). Se ejecuta en CI.
 *
 *   pnpm audit:vocabulary
 *
 * Ámbito: código v2. Se amplía a todo el repo a medida que se borra la v1.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["app/[locale]/(v2)", "app/[locale]/(v2-public)", "app/api/v2", "components/v2", "lib/v2", "lib/brand.ts"];
// Ficheros que DEFINEN el filtro o lo prueban (contienen los términos a propósito).
const SKIP = [/lib[\\/]v2[\\/]rules\.ts$/, /__tests__/];

const FORBIDDEN =
  /\b(apuestas?|apostar|apostador|apuesta|bote|pozo|premios?|ganar dinero|dinero real|cuotas?|momios?|casino|loter[ií]a|jackpot|progol|sorteos?|sweepstakes?|odds|gambling|betting)\b/i;
// Contextos de negación permitidos (deben aparecer en la misma línea).
const ALLOWED = [
  /sin apuestas/i,
  /no es (una plataforma|una aplicaci[oó]n|una casa) de apuestas/i,
  /casa de apuestas\?/i,
  /no (gestiona|ofrece|promueve|recibe|organiza)[^.]*(apuestas|dinero|premios|sorteos)/i,
  /no entrega premios/i,
  /no (hay|permite) premios/i,
  /ni (en efectivo|premios|apuestas)/i,
  /premios ni dinero/i,
  /apuestas, dinero entre usuarios ni premios/i,
  /no se juega dinero/i,
  /(promocionar|organizar) apuestas/i,
  /hay premios\?/i,
  /sin premios/i,
  /PUBLICIDAD\.md/,
];

function* files(path: string): Generator<string> {
  const st = statSync(path, { throwIfNoEntry: false });
  if (!st) return;
  if (st.isFile()) return void (yield path);
  for (const e of readdirSync(path)) yield* files(join(path, e));
}

const hits: string[] = [];
for (const root of ROOTS) {
  for (const f of files(root)) {
    if (!/\.(tsx?|json|md)$/.test(f) || SKIP.some((r) => r.test(f))) continue;
    readFileSync(f, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (FORBIDDEN.test(line) && !ALLOWED.some((a) => a.test(line))) hits.push(`${f}:${i + 1}: ${line.trim().slice(0, 140)}`);
      });
  }
}

if (hits.length) {
  console.error(`Vocabulario prohibido (docs/v2/PUBLICIDAD.md §3):\n${hits.join("\n")}`);
  process.exit(1);
}
console.log("audit:vocabulary OK");
