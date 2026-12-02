import { requireAdmin } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { matchesAroundNow, poolsForAdmin } from "@/lib/v2/admin";
import { grantTierAction, manualResultAction, releaseAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin QuiniFut", robots: { index: false } };

export default async function AdminV2({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = ((await searchParams).q ?? "").trim();
  const [ms, ps] = await Promise.all([matchesAroundNow(), poolsForAdmin(q)]);
  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-black">QuiniFut · Operación</h1>

      <Card>
        <CardHeader><CardTitle>Partidos (±36 h) · resultado a los 90&apos;</CardTitle></CardHeader>
        <CardContent className="grid gap-2">
          {ms.length === 0 && <p className="text-sm text-[var(--color-muted-foreground)]">No hay partidos en la ventana.</p>}
          {ms.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] py-2 text-sm">
              <span className="w-44 text-xs text-[var(--color-muted-foreground)]">{fmt.format(m.kickoffAt)} · {m.round}</span>
              <span className="min-w-56">{m.home} <b>{m.homeScore ?? "-"} – {m.awayScore ?? "-"}</b> {m.away}</span>
              <span className="text-xs">{m.status} · {m.resultSource === "manual" ? <b className="text-[var(--color-arena)]">MANUAL</b> : "auto"}</span>
              <form action={manualResultAction} className="flex items-center gap-1">
                <input type="hidden" name="matchId" value={m.id} />
                <Input name="home" type="number" min={0} max={30} defaultValue={m.homeScore ?? 0} className="h-8 w-14" />
                <Input name="away" type="number" min={0} max={30} defaultValue={m.awayScore ?? 0} className="h-8 w-14" />
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="finished" defaultChecked={m.status === "finished"} /> final</label>
                <Button size="sm" type="submit">Fijar</Button>
              </form>
              {m.resultSource === "manual" && (
                <form action={releaseAction}>
                  <input type="hidden" name="matchId" value={m.id} />
                  <Button size="sm" variant="outline" type="submit">Volver a auto</Button>
                </form>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Quinielas</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          <form className="flex gap-2">
            <Input name="q" defaultValue={q} placeholder="Nombre o código" className="max-w-xs" />
            <Button size="sm" variant="outline" type="submit">Buscar</Button>
          </form>
          {ps.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] py-2 text-sm">
              <span className="min-w-56"><b>{p.name}</b> <span className="font-mono text-xs">{p.joinCode}</span></span>
              <span className="text-xs">{p.members} miembros · {p.tiers ?? "gratis"}</span>
              <form action={grantTierAction} className="flex items-center gap-1">
                <input type="hidden" name="poolId" value={p.id} />
                <select name="tier" className="h-8 rounded-md border border-[var(--color-border-strong)] bg-transparent px-2 text-xs">
                  {["team-20", "team-50", "team-100", "team-250", "enterprise"].map((t) => <option key={t}>{t}</option>)}
                </select>
                <Input name="reference" placeholder="FAC-2027-001 / nota" className="h-8 w-40" required minLength={3} />
                <Button size="sm" variant="outline" type="submit">Activar plan</Button>
              </form>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
