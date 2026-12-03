import { TELEGRAM_EVENTS } from "@/lib/telegram/event-keys";
import { getTelegramNotificationSettings } from "@/lib/telegram/settings";
import { auditList, systemInfo } from "@/lib/v2/ops";
import { notificationsAction } from "../actions";
import { Card, Kpi, ago, btnPrimary } from "../ui";

export const dynamic = "force-dynamic";

export default async function SystemAdmin() {
  const [notif, sys, audit] = await Promise.all([getTelegramNotificationSettings(), systemInfo(), auditList()]);
  return (
    <>
      <Card title="Avisos de Telegram">
        <form action={notificationsAction} className="grid gap-2">
          {TELEGRAM_EVENTS.map((e) => (
            <label key={e.key} className="flex items-start gap-2 text-sm">
              <input type="checkbox" name={e.key} defaultChecked={notif[e.key]} className="mt-1" />
              <span>
                <b>{e.label}</b> <span className="text-xs text-[var(--color-muted-foreground)]">{e.description}</span>
              </span>
            </label>
          ))}
          <button className={`${btnPrimary} justify-self-start`}>Guardar</button>
        </form>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Base de datos">
          <div className="grid grid-cols-2 gap-3">
            <Kpi label="Conexiones" value={sys.connections.total} sub={`${sys.connections.active} activas`} tone={sys.connections.total > 150 ? "warn" : "ok"} />
          </div>
          <ul className="grid gap-1 font-mono text-xs">
            {sys.tables.map((t) => (
              <li key={t.name} className="flex justify-between gap-2">
                <span className="truncate">{t.name}</span>
                <span className="text-[var(--color-muted-foreground)]">
                  {Number(t.rows).toLocaleString("es-MX")} filas · {t.size}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Auditoría (30 días)">
          <ul className="grid max-h-[28rem] gap-1.5 overflow-y-auto text-xs">
            {audit.map((a) => (
              <li key={a.id} className="border-b border-[var(--color-border)] pb-1.5">
                <span className="font-mono">{a.action}</span> · {a.admin ?? "?"} · {ago(a.createdAt)}
                {a.payload != null && <span className="block truncate text-[var(--color-muted-foreground)]">{JSON.stringify(a.payload)}</span>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
