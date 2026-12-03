import { matchesAroundNow } from "@/lib/v2/admin";
import { manualResultAction, releaseAction, republishAction } from "../actions";
import { Card, ago, btn, btnPrimary, input } from "../ui";

export const dynamic = "force-dynamic";

export default async function SyncPage() {
  const list = await matchesAroundNow();
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <>
      <Card title="Partidos de ±36 h" action={<form action={republishAction}><button className={btn}>Republicar live.json</button></form>}>
        <p className="text-xs text-[var(--color-muted-foreground)]">Un resultado manual (90&apos;) deja el partido fuera del sync hasta que lo devuelvas a automático. Repuntúa y publica al momento.</p>
        {list.length === 0 && <p className="text-sm text-[var(--color-muted-foreground)]">No hay partidos cerca.</p>}
        <ul className="grid gap-3">
          {list.map((m) => (
            <li key={m.id} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="min-w-0">
                  <b>{m.home ?? "?"}</b> {m.homeScore ?? "–"}-{m.awayScore ?? "–"} <b>{m.away ?? "?"}</b>
                </span>
                <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--color-muted-foreground)]">
                  {m.round} · {fmt.format(m.kickoffAt)} · {m.status} ·{" "}
                  <span className={m.resultSource === "manual" ? "text-[var(--color-accent)]" : ""}>{m.resultSource === "manual" ? "MANUAL" : `auto ${ago(m.lastSyncedAt)}`}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={manualResultAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="matchId" value={m.id} />
                  <input name="home" type="number" min={0} max={30} defaultValue={m.homeScore ?? 0} className={`${input} w-14`} aria-label="Local" />
                  <span>-</span>
                  <input name="away" type="number" min={0} max={30} defaultValue={m.awayScore ?? 0} className={`${input} w-14`} aria-label="Visita" />
                  <label className="flex items-center gap-1 text-xs">
                    <input type="checkbox" name="finished" defaultChecked={m.status === "finished"} /> Final
                  </label>
                  <button className={btnPrimary}>Guardar</button>
                </form>
                {m.resultSource === "manual" && (
                  <form action={releaseAction}>
                    <input type="hidden" name="matchId" value={m.id} />
                    <button className={btn}>Volver a automático</button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
