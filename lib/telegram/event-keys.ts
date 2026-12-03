/**
 * Metadatos PUROS de los eventos notificables a Telegram (sin imports de DB
 * ni de `next/*`). La capa con efectos (lectura/escritura de `app_settings`)
 * vive en `lib/telegram/settings.ts`; se editan en /gestion/sistema.
 */

export type TelegramEventKey = "user.new" | "league.new" | "paddle.order" | "server.error";

export const TELEGRAM_EVENTS: {
  key: TelegramEventKey;
  label: string;
  description: string;
}[] = [
  { key: "user.new", label: "Usuario nuevo", description: "Cada vez que alguien se registra por primera vez." },
  { key: "league.new", label: "Quiniela nueva", description: "Cuando alguien crea una quiniela." },
  { key: "paddle.order", label: "Pase activado", description: "Pagos de Paddle que activan un pase." },
  { key: "server.error", label: "Errores", description: "Errores 500 y fallos del sync (3 pasadas seguidas). Recomendado dejarlo activo." },
];
