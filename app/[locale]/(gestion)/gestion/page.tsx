import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { kpis, matchAlerts, providerQuota, syncHealth } from "@/lib/v2/ops";
import { forceSyncAction } from "./actions";
import { Card, Kpi, ago, btn } from "./ui";

export const dynamic = "force-dynamic";

const TIER_LABEL: Record<string, string> = { "team-20": "Pase 20", "team-50": "Pase 50", "team-100": "Pase 100", "team-250": "Pase 250", enterprise: "Empresa" };

export default async function GestionHome() {
  const [k, health, quota, alerts] = await Promise.all([kpis(), syncHealth(), providerQuota(), matchAlerts()]);
  const stale = health ? Date.now() - new Date(health.lastRunAt).getTime() > 5 * 60_000 : true;
  const syncTone = !health || health.failures > 0 ? "bad" : stale ? "warn" : "ok";

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Usuarios" value={k.users.total} sub={`+${k.users.today} hoy · +${k.users.week} 7 d`} />
        <Kpi label="Activos" value={k.users.dau} sub={`${k.users.wau} en 7 días`} />
        <Kpi label="Quinielas" value={k.pools.total} sub={`+${k.pools.week} 7 d · ${k.pools.members} miembros`} />
        <Kpi label="De pago" value={k.pools.paid} sub={`${k.pools.conversion}% conversión`} tone={k.pools.paid ? "ok" : undefined} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Ingresos del mes (Paddle)">
          {k.revenue.length ? (
            <ul className="grid gap-1">
              {k.revenue.map((r) => (
                <li key={r.currency} className="flex items-baseline justify-between">
                  <span className="font-display text-3xl tabular">{r.total.toLocaleString("es-MX", { style: "currency", currency: r.currency || "USD" })}</span>
                  <span className="text-xs text-[var(--color-muted-foreground)]">{r.n} pagos</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-muted-foreground)]">Sin pagos este mes.</p>
          )}
          <ul className="flex flex-wrap gap-2">
            {k.tiers.map((t) => (
              <li key={t.tier} className="rounded-full border border-[var(--color-border)] px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.12em]">
                {TIER_LABEL[t.tier] ?? t.tier}: {t.n}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Sync en vivo" action={<form action={forceSyncAction}><button className={btn}>Forzar pasada</button></form>}>
          <div className="grid grid-cols-3 gap-3">
            <Kpi label="Última pasada" value={<span className="text-lg">{ago(health?.lastRunAt)}</span>} tone={syncTone} />
            <Kpi label="Fallos seguidos" value={health?.failures ?? "–"} tone={health?.failures ? "bad" : "ok"} />
            <Kpi label="API-Football" value={quota ? <span className="text-lg">{quota.used}/{quota.limit}</span> : "–"} sub={quota?.plan} tone={quota && quota.used > quota.limit * 0.8 ? "warn" : undefined} />
          </div>
          {health?.lastError && <p className="rounded-md bg-[var(--color-danger)]/10 p-2 font-mono text-xs text-[var(--color-danger)]">{health.lastError}</p>}
          <Link href="/gestion/sync" className="text-xs text-[var(--color-arena)] hover:underline">
            Ver partidos y corregir resultados →
          </Link>
        </Card>
      </div>

      {alerts.length > 0 && (
        <Card title="Necesitan revisión">
          <ul className="grid gap-1 text-sm">
            {alerts.map((a) => (
              <li key={a.id} className="flex items-center gap-2">
                <AlertTriangle className="size-4 text-[var(--color-accent)]" />
                Partido #{a.id}: {a.status === "live" ? "lleva más de 3 h en vivo" : "resultado manual"} · sincronizado {ago(a.lastSyncedAt)}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Actividad">
        <p className="text-sm">
          <b className="font-display text-2xl">{k.picksWeek}</b> pronósticos guardados o cambiados en los últimos 7 días.
        </p>
      </Card>
    </>
  );
}
