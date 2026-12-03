import { Environment, Paddle } from "@paddle/paddle-node-sdk";

/**
 * Paddle (Billing) como Merchant of Record: cobra, factura con impuestos y nos
 * liquida el neto. Pases de QuiniFut: docs/v2/ADR-004-pagos.md; precios por tier en
 * `lib/v2/entitlements.ts` (PADDLE_PRICE_V2_*). Sandbox o live según `PADDLE_ENV`.
 */

/**
 * Cliente Paddle compartido. Cached en module scope para reuse de la
 * conexión HTTP entre requests (Lambda warm).
 */
let cachedClient: Paddle | null = null;

export function getPaddleClient(): Paddle | null {
  if (cachedClient) return cachedClient;
  const apiKey = process.env.PADDLE_API_KEY;
  if (!apiKey) return null;
  const env =
    process.env.PADDLE_ENV === "live" ? Environment.production : Environment.sandbox;
  cachedClient = new Paddle(apiKey, { environment: env });
  return cachedClient;
}

/**
 * Devuelve el webhook secret (trimmed). El trim evita que un salto de
 * línea o espacio accidental al pegar en Vercel rompa la verificación
 * HMAC con un 401 difícil de diagnosticar.
 */
export function paddleWebhookSecret(): string | null {
  const raw = process.env.PADDLE_WEBHOOK_SECRET;
  if (!raw) return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Token público para Paddle.js (cliente): abre el checkout superpuesto. Inyectado al cliente a
 * través de `NEXT_PUBLIC_*` — no es secreto, está pensado para ser
 * visible en el navegador.
 */
export function paddleClientToken(): string | null {
  return process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN ?? null;
}

/** "sandbox" | "production" — interpretado tanto en server como cliente. */
export function paddlePublicEnv(): "sandbox" | "production" {
  // En cliente, NEXT_PUBLIC_PADDLE_ENV se inyecta en build time. En
  // server podemos usar PADDLE_ENV como fallback para que el server y
  // el cliente acaben coincidiendo en el 99% de los casos.
  const fromPublic = process.env.NEXT_PUBLIC_PADDLE_ENV;
  const fromServer = typeof window === "undefined" ? process.env.PADDLE_ENV : null;
  const raw = (fromPublic ?? fromServer ?? "sandbox").toLowerCase();
  return raw === "live" || raw === "production" ? "production" : "sandbox";
}
