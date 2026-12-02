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
const client =
  globalThis.__pg ??
  postgres(connectionString, {
    // En `next build` muchas páginas se prerenderizan en paralelo y consultan la
    // BD: con 2 conexiones hacían cola >60 s y el build fallaba.
    max: process.env.NEXT_PHASE === "phase-production-build" ? 10 : 2,
    prepare: false,
    connect_timeout: 5,
    idle_timeout: 5,
    max_lifetime: 60 * 30,
    connection: {
      statement_timeout: 5000,
      idle_in_transaction_session_timeout: 7000,
    },
  });

globalThis.__pg = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type Database = typeof db;
export { schema };
