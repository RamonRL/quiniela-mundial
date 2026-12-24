import { retryWhenPoolerFull } from "./retry";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Add it to your .env.local.");
}

declare global {
  // eslint-disable-next-line no-var
  var __pg: ReturnType<typeof postgres> | undefined;
}

// Reuse the same client across invocations on the same Lambda instance — on
// Vercel the global object survives between requests for tens of seconds to
// minutes, so this avoids paying TCP+TLS handshake cost on every page load.
//
// Timeouts (defensa en profundidad para que el dashboard nunca se cuelgue
// más de lo que aguanta Vercel — 10s en Hobby):
//   - statement_timeout=5s a nivel de sesión postgres → la BD aborta sola
//     cualquier query lenta y devuelve la conexión al pool. Es lo que evita
//     que una conexión muerta envenene el pool para futuras requests.
//   - idle_in_transaction_session_timeout=7s → mata transacciones colgadas.
//   - connect_timeout=5s → fallar rápido en handshake TCP/TLS roto.
//   - idle_timeout=5s → devolver pronto las conexiones al pooler.
//   - max_lifetime=30 min → reciclar duro periódicamente.
//
// Pool (v2, ADR-001 §3.5): `max: 2` por instancia. Con Fluid Compute cada
// instancia atiende muchas peticiones a la vez, pero en la v2 el tráfico pico
// (directo, rankings, páginas públicas) ya no llega a la BD: sale de CDN/JSON.
// La v1 usaba 25 para absorber conexiones huérfanas; con muchas lambdas en
// paralelo eso agotaba Supavisor. Timeouts cortos (abajo) devuelven antes las
// conexiones. Prueba de carga (docs/v2/loadtest): con `max: 5` y 100
// guardados/s, el pico de instancias agotó las 200 conexiones de cliente de
// Supavisor (EMAXCONN) en staging Micro; con 2 por instancia cabe el doble
// de instancias y las consultas del guardado duran milisegundos.
// En `next build` muchas páginas se prerenderizan en paralelo y consultan la
// BD: con 2 conexiones hacían cola >60 s y el build fallaba.
const MAX = process.env.NEXT_PHASE === "phase-production-build" ? 10 : 2;

const raw =
  globalThis.__pg ??
  postgres(connectionString, {
    max: MAX,
    prepare: false,
    connect_timeout: 5,
    idle_timeout: 5,
    max_lifetime: 60 * 30,
    connection: {
      statement_timeout: 5000,
      idle_in_transaction_session_timeout: 7000,
    },
  });

globalThis.__pg = raw;

/**
 * Semáforo de consultas: como mucho MAX en vuelo; el resto espera AQUÍ, no
 * encolado dentro de las conexiones de postgres.js. Con Supavisor en modo
 * transacción, más consultas que conexiones (p. ej. 10 con max 2) se quedaban
 * colgadas para siempre y envenenaban el pool de la instancia (reproducido
 * 2026-12-03; con el semáforo, 30 consultas sobre 2 conexiones en <1 s).
 */
function limiter(n: number) {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async <T>(run: () => Promise<T>): Promise<T> => {
    if (active >= n) await new Promise<void>((r) => waiting.push(r));
    active++;
    try {
      return await run();
    } finally {
      active--;
      waiting.shift()?.();
    }
  };
}
const slot = limiter(MAX);

// Drizzle usa `client.unsafe(q, p)` (a veces con `.values()`) y `client.begin(...)`.
// El resto de la API pasa tal cual. Las consultas dentro de una transacción van
// por la conexión reservada de `begin` y no pasan por el semáforo.
const client = new Proxy(raw, {
  get(target, prop, receiver) {
    if (prop === "unsafe") {
      return (query: string, params?: unknown[]) => {
        const exec = (values: boolean) =>
          slot(() =>
            retryWhenPoolerFull(async () => {
              const q = target.unsafe(query, params as never[]);
              return (await (values ? q.values() : q)) as unknown;
            }),
          );
        // Perezoso, como el PendingQuery original: solo se ejecuta al await o con .values().
        return {
          then: (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) => exec(false).then(ok, ko),
          values: () => exec(true),
        };
      };
    }
    if (prop === "begin") {
      return (...args: unknown[]) => slot(() => retryWhenPoolerFull(() => (target.begin as (...a: unknown[]) => Promise<unknown>)(...args)));
    }
    return Reflect.get(target, prop, receiver);
  },
}) as typeof raw;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type Database = typeof db;
export { schema };
