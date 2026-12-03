import { AdSlot } from "@/components/v2/ad-slot";
import Link from "next/link";
import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowRight, Crown, Settings2, Sparkles, Target, Trophy } from "lucide-react";
import { InstallBanner } from "@/components/install/install-banner";
import { Crest } from "@/components/v2/crest";
import { HeroScoreboard, type HeroMatch } from "@/components/v2/hero-scoreboard";
import { Mascot } from "@/components/v2/mascot";
import { NotesBoard } from "@/components/v2/notes-board";
import { WelcomeDialog } from "@/components/v2/welcome-dialog";
import { RankMove } from "@/components/v2/ranking";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { cachedStandings, heroMatches, recentActivity } from "@/lib/v2/dashboard";
import { getPoolForMember, myPools, poolRanking } from "@/lib/v2/pools";
import { cn, initials } from "@/lib/utils";
import { canUse } from "@/lib/v2/rules";
import { InviteBox } from "./invite-box";

export const metadata = { robots: { index: false } };

function Section({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("grid content-start gap-3", className)}>
      <div className="flex items-center gap-3">
        <span className="h-px w-6 bg-[var(--color-arena)]" />
        <h2 className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">{title}</h2>
        <span className="h-px flex-1 bg-[var(--color-border)]" />
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function PoolHome({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const poolId = Number((await params).poolId);
  const data = Number.isInteger(poolId) ? await getPoolForMember(me.id, poolId) : null;
  if (!data) notFound();
  const { pool, season, competition, memberLimit, role, tier } = data;
  const hideAds = canUse(tier, "no_ads");

  const [ranking, hero, activity, standings, mine] = await Promise.all([
    poolRanking(pool.id),
    heroMatches(season.id, pool.id, me.id),
    recentActivity(pool.id),
    cachedStandings(season.id),
    myPools(me.id),
  ]);
  const pending = mine.find((p) => p.id === pool.id)?.pending ?? 0;
  const meRow = ranking.find((r) => r.userId === me.id);
  const leader = ranking[0];
  const started = ranking.some((r) => r.points > 0);
  const tz = me.timezone ?? competition.defaultTz;
  const host = (await headers()).get("host") ?? "quinifut.com";
  const inviteUrl = `${host.startsWith("localhost") ? "http" : "https"}://${host}/i/${pool.joinCode}`;
  const nextOpen = hero.find((m) => m.status === "scheduled" && m.pickHome == null && !m.pickOutcome);
  const knockout = hero[0] && !hero[0].roundSlug.startsWith("jornada-");
  const manager = role === "owner" || role === "admin";

  const heroRows: HeroMatch[] = hero.map((m) => ({
    id: m.id,
    kickoffAt: m.kickoffAt.toISOString(),
    status: m.status,
    minute: m.minute,
    score: m.homeScore != null && m.awayScore != null ? { home: m.homeScore, away: m.awayScore } : null,
    roundSlug: m.roundSlug,
    roundName: m.roundName,
    leg: m.leg,
    home: { name: m.home?.name ?? "Por definir", short: m.home?.short ?? null, crest: m.home?.crest ?? null, color: m.home?.color ?? "#64748b" },
    away: { name: m.away?.name ?? "Por definir", short: m.away?.short ?? null, crest: m.away?.crest ?? null, color: m.away?.color ?? "#64748b" },
    pick: m.pickHome != null || m.pickOutcome ? { home: m.pickHome, away: m.pickAway, outcome: m.pickOutcome as "H" | "D" | "A" | null } : null,
  }));
  const name = (r: { nickname: string | null; email: string }) => r.nickname || r.email.split("@")[0];

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <div className="flex items-center gap-3">
            <span className="h-px w-10 bg-[var(--color-arena)]" />
            <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">
              {competition.name} · {season.name}
            </p>
          </div>
          <h1 className="font-display text-5xl leading-[0.92] tracking-tight sm:text-6xl">{pool.name}</h1>
          <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">
            {pool.mode === "marcador" ? "Marcador exacto" : "Solo ganador"} · {ranking.length}
            {memberLimit ? ` de ${memberLimit}` : ""} participantes
          </p>
        </div>
        {manager && (
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/quinielas/${pool.id}/ajustes`}>
                <Settings2 className="size-4" /> Ajustes
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/quinielas/${pool.id}/plan`}>
                <Sparkles className="size-4" /> Ampliar
              </Link>
            </Button>
          </div>
        )}
      </header>

      {knockout && (
        <section className="relative overflow-hidden rounded-2xl border border-[var(--color-arena)]/50 bg-[color-mix(in_oklch,var(--color-arena)_8%,var(--color-surface))] p-5">
          <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
          <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.08]" />
          <div className="relative flex items-center gap-4">
            <Mascot className="h-24 shrink-0 sm:h-28" idle />
            <div className="grid gap-1">
              <p className="font-mono text-[0.6rem] uppercase tracking-[0.32em] text-[var(--color-arena)]">Liguilla · {hero[0].roundName}</p>
              <p className="font-display text-3xl leading-none tracking-tight sm:text-4xl">Aquí se decide todo</p>
              <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">Partidos de ida y vuelta: cuenta el marcador de los 90 minutos de cada uno.</p>
            </div>
          </div>
        </section>
      )}

      <HeroScoreboard
        matches={heroRows}
        mode={pool.mode}
        tz={tz}
        poolId={pool.id}
        liveUrl={process.env.NEXT_PUBLIC_DATA_BASE_URL ? `${process.env.NEXT_PUBLIC_DATA_BASE_URL}/v1/${competition.slug}/${season.slug}/live.json` : null}
      />

      <AdSlot placement="pool-home-top" hideAds={hideAds} />

      <InstallBanner />

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href={`/quinielas/${pool.id}/jugador/${me.id}`}
          className="rise-in group relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition hover:border-[var(--color-arena)]/50"
        >
          <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.05]" />
          <div className="relative flex items-center gap-4">
            <Avatar className="size-14 border-2 border-[var(--color-border-strong)]">
              {me.avatarUrl ? <AvatarImage src={me.avatarUrl} alt="" /> : null}
              <AvatarFallback className="font-display text-xl">{initials(me.nickname ?? "?")}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">Tu posición</p>
              <p className="flex items-center gap-2 font-display text-3xl tabular">
                {meRow?.rank && started ? `#${meRow.rank}` : "–"}
                <span className="text-base text-[var(--color-muted-foreground)]">/ {ranking.length}</span>
                <RankMove rank={meRow?.rank ?? null} prevRank={meRow?.prevRank ?? null} />
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-5xl tabular text-[var(--color-arena)] glow-arena">{meRow?.points ?? 0}</p>
              <p className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)]">{meRow?.exactCount ?? 0} exactos</p>
            </div>
          </div>
        </Link>

        <Link
          href={`/quinielas/${pool.id}/jornada${nextOpen ? `/${nextOpen.roundSlug}` : ""}`}
          className={cn(
            "rise-in group relative overflow-hidden rounded-xl border p-5 transition",
            pending ? "border-[var(--color-arena)]/50 bg-[color-mix(in_oklch,var(--color-arena)_6%,var(--color-surface))] hover:border-[var(--color-arena)]" : "border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-arena)]/50",
          )}
        >
          <div className="relative flex items-center gap-4">
            <span className={cn("grid size-14 shrink-0 place-items-center rounded-full border", pending ? "border-[var(--color-arena)] text-[var(--color-arena)]" : "border-[var(--color-border)] text-[var(--color-muted-foreground)]")}>
              <Target className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">{pending ? "Te faltan" : "Al día"}</p>
              <p className="font-display text-2xl leading-tight tracking-tight">{pending ? `${pending} pronóstico${pending > 1 ? "s" : ""}` : "Todo pronosticado"}</p>
              <p className="font-editorial text-xs italic text-[var(--color-muted-foreground)]">{pending ? "En los próximos 7 días" : "Puedes cambiarlos hasta que cierre cada partido"}</p>
            </div>
            <ArrowRight className="size-5 text-[var(--color-muted-foreground)] transition group-hover:translate-x-1 group-hover:text-[var(--color-arena)]" />
          </div>
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section
          title="Top 5"
          action={
            <Link href={`/quinielas/${pool.id}/ranking`} className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-arena)] hover:underline">
              Ver todo
            </Link>
          }
        >
          {started ? (
            <ol className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              {ranking.slice(0, 5).map((r, i) => (
                <li key={r.userId} className={cn("border-b border-[var(--color-border)] last:border-b-0", r.userId === me.id && "bg-[color-mix(in_oklch,var(--color-arena)_6%,transparent)]")}>
                  <Link href={`/quinielas/${pool.id}/jugador/${r.userId}`} className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-[var(--color-surface-2)]">
                    <span className={cn("w-7 font-display text-2xl tabular", i === 0 ? "text-[var(--color-arena)] glow-arena" : i < 3 ? "text-[var(--color-foreground)]" : "text-[var(--color-muted-foreground)]")}>{r.rank}</span>
                    {i === 0 && <Crown className="size-4 text-[var(--color-arena)]" />}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {name(r)} {r.userId === me.id && <span className="ml-1 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-[var(--color-arena)]">tú</span>}
                    </span>
                    <RankMove rank={r.rank} prevRank={r.prevRank} />
                    <span className="font-display text-xl tabular">{r.points}</span>
                  </Link>
                </li>
              ))}
              {meRow && (meRow.rank ?? 0) > 5 && (
                <li className="border-t border-dashed border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-arena)_6%,transparent)] px-4 py-2.5 text-sm">
                  Vas <b>#{meRow.rank}</b>, a {(leader?.points ?? 0) - meRow.points} pts del líder.
                </li>
              )}
            </ol>
          ) : (
            <div className="grid justify-items-center gap-2 rounded-xl border border-dashed border-[var(--color-border)] p-6 text-center">
              <Trophy className="size-8 text-[var(--color-muted-foreground)]" />
              <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">El ranking arranca con el primer partido terminado.</p>
            </div>
          )}
        </Section>

        <Section title="Últimos resultados">
          {activity.length ? (
            <ul className="grid gap-2">
              {activity.map((a) => (
                <li key={a.matchId} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Crest name={a.home} crestPath={a.homeCrest} color={a.homeColor} size={22} />
                    <span className="truncate">{a.home}</span>
                    <b className="font-display text-lg tabular">
                      {a.homeScore}-{a.awayScore}
                    </b>
                    <span className="truncate">{a.away}</span>
                    <Crest name={a.away} crestPath={a.awayCrest} color={a.awayColor} size={22} />
                  </div>
                  <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
                    {a.scored} de {a.total} sumaron puntos
                    {a.exactNames.length > 0 && (
                      <>
                        {" · "}
                        <span className="text-[var(--color-arena)]">exacto: {a.exactNames.slice(0, 4).join(", ")}{a.exactNames.length > 4 ? ` y ${a.exactNames.length - 4} más` : ""}</span>
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-[var(--color-border)] p-6 text-center font-editorial text-sm italic text-[var(--color-muted-foreground)]">Aquí verás quién acertó cada partido.</p>
          )}
        </Section>
      </div>

      <AdSlot placement="pool-home-bottom" hideAds={hideAds} />

      {standings.length > 0 && (
        <Section
          title={`Tabla general ${competition.name}`}
          action={
            <Link href={`/${competition.slug}/tabla`} className="font-mono text-[0.6rem] uppercase tracking-[0.2em] text-[var(--color-arena)] hover:underline">
              Completa
            </Link>
          }
        >
          <ol className="grid grid-cols-1 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] sm:grid-cols-2">
            {standings.slice(0, 10).map((t) => (
              <li key={t.teamId} className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-2 text-sm sm:odd:border-r">
                <span className={cn("w-6 font-display text-lg tabular", t.position <= 8 ? "text-[var(--color-foreground)]" : "text-[var(--color-muted-foreground)]")}>{t.position}</span>
                <Crest name={t.name} crestPath={t.crest} color={t.color} size={22} />
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <span className="font-mono text-xs text-[var(--color-muted-foreground)]">{t.played} PJ</span>
                <b className="w-8 text-right font-display text-lg tabular">{t.points}</b>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <NotesBoard />

      <div id="invitar" className="scroll-mt-20">
        <InviteBox code={pool.joinCode} url={inviteUrl} />
      </div>
      <Suspense>
        <WelcomeDialog poolName={pool.name} poolId={pool.id} mode={pool.mode} />
      </Suspense>
    </div>
  );
}
