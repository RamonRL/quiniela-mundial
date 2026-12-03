import { AdSlot } from "@/components/v2/ad-slot";
import { notFound } from "next/navigation";
import { ListOrdered } from "lucide-react";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { MyPosition, Podium, Standings } from "@/components/v2/ranking";
import { requireUser } from "@/lib/auth/guards";
import { departmentRanking } from "@/lib/v2/pool-admin";
import { getPoolForMember, poolRanking } from "@/lib/v2/pools";
import { canUse } from "@/lib/v2/rules";

export const metadata = { title: "Ranking", robots: { index: false } };

export default async function RankingPage({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const poolId = Number((await params).poolId);
  const data = Number.isInteger(poolId) ? await getPoolForMember(me.id, poolId) : null;
  if (!data) notFound();
  const { pool, season, competition, tier } = data;
  const [rows, depts] = await Promise.all([poolRanking(pool.id), canUse(tier, "departments") ? departmentRanking(pool.id) : []]);
  const playerBase = `/quinielas/${pool.id}/jugador`;
  const started = rows.some((r) => r.points > 0);

  return (
    <div className="grid gap-8">
      <PageHeader eyebrow={`${competition.name} · ${season.name}`} title="Ranking" description={`${pool.name} · ${rows.length} participantes`} />
      {!started && (
        <EmptyState
          icon={<ListOrdered className="size-6" />}
          title="Aún no hay puntos"
          description="El ranking se mueve en cuanto termina el primer partido. Mientras tanto, aquí está el orden de llegada."
        />
      )}
      {started && <Podium rows={rows} meId={me.id} playerBase={playerBase} />}
      {started && <MyPosition rows={rows} meId={me.id} href={`${playerBase}/${me.id}`} />}
      <AdSlot placement="ranking" hideAds={canUse(tier, "no_ads")} />
      <Standings rows={rows} meId={me.id} playerBase={playerBase} />

      {depts.length > 0 && (
        <section className="grid gap-3">
          <div className="flex items-center gap-3">
            <span className="h-px w-6 bg-[var(--color-arena)]" />
            <h2 className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">Departamentos · media de puntos</h2>
            <span className="h-px flex-1 bg-[var(--color-border)]" />
          </div>
          <ol className="grid gap-3 sm:grid-cols-2">
            {depts.map((d, i) => (
              <li
                key={d.departmentId}
                className="rise-in relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                style={{ borderColor: d.color ? `color-mix(in oklch, ${d.color} 45%, transparent)` : undefined }}
              >
                <div aria-hidden className="absolute inset-0 opacity-[0.08]" style={{ background: d.color ? `linear-gradient(135deg, ${d.color}, transparent 70%)` : undefined }} />
                <div className="relative flex items-center gap-4">
                  <span className={`font-display text-4xl tabular ${i === 0 ? "text-[var(--color-arena)] glow-arena" : "text-[var(--color-muted-foreground)]"}`}>{i + 1}</span>
                  <span className="text-3xl" aria-hidden>{d.emoji ?? "🏢"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-xl tracking-tight">{d.name}</span>
                    <span className="block font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">{d.members} miembros</span>
                  </span>
                  <span className="font-display text-3xl tabular">{d.avg}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
