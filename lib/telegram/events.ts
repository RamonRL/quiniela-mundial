/**
 * Helpers tipados por tipo de evento. Cada función construye un
 * mensaje HTML para Telegram y lo despacha con `sendTelegramMessage`.
 *
 * Convenciones:
 * - Emoji al inicio de cada bloque de título para que el mensaje
 *   sea escaneable de un vistazo en la lista de chats.
 * - `<a href>` al final con un deeplink al panel admin relevante,
 *   así el bot funciona como dashboard ligero.
 * - Cuerpo en HTML mínimo (b, i, code, pre, a). Evita formatos
 *   exóticos — la app de Telegram solo soporta esos.
 * - Todos los datos de entrada pasan por `escapeHTML` antes de
 *   interpolarse para evitar inyección de tags.
 */

import { after } from "next/server";
import { BRAND } from "@/lib/brand";
import { escapeHTML, sendTelegramMessage } from "./notify";
import { isTelegramEventEnabled } from "./settings";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? BRAND.url;

export async function notifyNewUser(args: {
  email: string;
  countryCode: string | null;
  role: "user" | "admin";
}): Promise<void> {
  if (!(await isTelegramEventEnabled("user.new"))) return;
  const country = args.countryCode ? ` · 🌍 ${escapeHTML(args.countryCode)}` : "";
  const adminTag = args.role === "admin" ? " · 🛡 <b>ADMIN</b>" : "";
  const text = [
    "🎉 <b>Nuevo usuario registrado</b>",
    `📧 <code>${escapeHTML(args.email)}</code>${country}${adminTag}`,
    `<a href="${SITE_URL}/gestion/usuarios?q=${encodeURIComponent(args.email)}">Ver en gestión</a>`,
  ].join("\n");
  await sendTelegramMessage(text);
}

export async function notifyServerError(args: {
  message: string;
  route?: string | null;
  userId?: string | null;
}): Promise<void> {
  if (!(await isTelegramEventEnabled("server.error"))) return;
  const route = args.route ? `📍 <code>${escapeHTML(args.route)}</code>\n` : "";
  const user = args.userId ? `👤 <code>${escapeHTML(args.userId)}</code>\n` : "";
  // Limitamos el cuerpo a 800 chars — Telegram corta a 4096 y queremos
  // dejar margen al stack si añadimos en el futuro.
  const message = args.message.length > 800
    ? `${args.message.slice(0, 800)}…`
    : args.message;
  const text = [
    "🚨 <b>Error 500</b>",
    `${route}${user}`,
    `<pre>${escapeHTML(message)}</pre>`,
  ].join("\n");
  await sendTelegramMessage(text);
}

/** QuiniFut v2: aviso genérico tras la respuesta (`after`), respetando los ajustes por evento. */
export function notifyV2After(key: "league.new" | "paddle.order", lines: string[]) {
  after(async () => {
    if (await isTelegramEventEnabled(key)) await sendTelegramMessage(lines.join("\n"));
  });
}
