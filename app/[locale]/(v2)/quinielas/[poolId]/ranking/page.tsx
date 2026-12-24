import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { AdSlot } from "@/components/v2/ad-slot";
import { Podium, Standings } from "@/components/v2/ranking";
import { Section } from "@/components/v2/section";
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
  const { pool, tier } = data;
  const [rows, depts] = await Promise.all([poolRanking(pool.id), canUse(tier, "departments") ? departmentRanking(pool.id) : []]);
  const playerBase = `/quinielas/${pool.id}/jugador`;
  const started = rows.some((r) => r.points > 0);
  const top = Math.max(1, ...depts.map((d) => Number(d.avg)));

  return (
    <div className="grid grid-cols-1 gap-8">
      <PageHeader title="Ranking" description={started ? undefined : "Todos en cero. Se mueve solo en cuanto termina el primer partido."} />
      {started && <Podium rows={rows} meId={me.id} playerBase={playerBase} />}
      <AdSlot placement="ranking" hideAds={canUse(tier, "no_ads")} />
      {depts.length > 0 && (
        <Section title="Por departamento">
          <p className="text-sm text-[var(--color-muted-foreground)]">Media de puntos por persona, para que el tamaño no decida.</p>
          <ol className="grid gap-2">
            {depts.map((d, i) => (
              <li key={d.departmentId} className="club relative flex min-h-16 items-center gap-4 overflow-hidden rounded-2xl bg-[var(--color-surface-2)] px-4" style={{ "--c": d.color ?? undefined } as React.CSSProperties}>
                <span aria-hidden className="bar-grow absolute inset-y-0 left-0 bg-[var(--club)] opacity-35" style={{ width: `${(Number(d.avg) / top) * 100}%`, animationDelay: `${i * 60}ms` }} />
                <span className="relative w-6 text-center font-display text-2xl tabular">{i + 1}</span>
                {d.emoji && <span className="relative text-2xl" aria-hidden>{d.emoji}</span>}
                <span className="relative min-w-0 flex-1">
                  <span className="block truncate font-semibold">{d.name}</span>
                  <span className="block text-sm text-[var(--color-foreground)]/70">{d.members === 1 ? "1 persona" : `${d.members} personas`}</span>
                </span>
                <span className="relative font-display text-3xl tabular">{d.avg}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}
      <Standings rows={rows} meId={me.id} playerBase={playerBase} />
    </div>
  );
}
