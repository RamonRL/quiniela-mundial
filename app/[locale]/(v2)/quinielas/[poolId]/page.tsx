import Link from "next/link";
import { notFound } from "next/navigation";
import { Settings2 } from "lucide-react";
import { InstallBanner } from "@/components/install/install-banner";
import { Button } from "@/components/ui/button";
import { AdSlot } from "@/components/v2/ad-slot";
import { Crest } from "@/components/v2/crest";
import { HeroScoreboard, type HeroMatch } from "@/components/v2/hero-scoreboard";
import { InviteBox } from "@/components/v2/invite-box";
import { NotesBoard } from "@/components/v2/notes-board";
import { Face, RankAround, RankMove } from "@/components/v2/ranking";
import { Section } from "@/components/v2/section";
import { requireUser } from "@/lib/auth/guards";
import { cachedStandings, heroMatches, recentActivity, seasonOver } from "@/lib/v2/dashboard";
import { getPoolForMember, poolRanking } from "@/lib/v2/pools";
import { canUse } from "@/lib/v2/rules";
import { cn } from "@/lib/utils";

export const metadata = { robots: { index: false } };

export default async function PoolHome({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const poolId = Number((await params).poolId);
  const data = Number.isInteger(poolId) ? await getPoolForMember(me.id, poolId) : null;
  if (!data) notFound();
  const { pool, season, competition, role, tier } = data;
  const hideAds = canUse(tier, "no_ads");

  const [ranking, hero, activity, standings] = await Promise.all([
    poolRanking(pool.id),
    heroMatches(season.id, pool.id, me.id),
    recentActivity(pool.id),
    cachedStandings(season.id),
  ]);
  const base = `/quinielas/${pool.id}`;
  const at = ranking.findIndex((r) => r.userId === me.id);
  const mine = ranking[at];
  const started = ranking.some((r) => r.points > 0);
  // Sin partidos a la vista puede ser un hueco entre fases: solo hay campeón con la final jugada.
  const over = !hero.length && started && (await seasonOver(season.id));
  const lonely = ranking.length < 4;
  const above = mine?.rank ? ranking.filter((r) => r.points > mine.points).at(-1) : undefined;

  const team = (t: (typeof hero)[number]["home"]) => ({ name: t?.name ?? "Por definir", short: t?.short ?? null, crest: t?.crest ?? null, color: t?.color ?? "#64748b" });
  const heroRows: HeroMatch[] = hero.map((m) => ({
    id: m.id,
    kickoffAt: m.kickoffAt.toISOString(),
    closesAt: (pool.deadlineMode === "per_round" ? new Date(m.roundStart) : m.kickoffAt).toISOString(),
    status: m.status,
    minute: m.minute,
    score: m.homeScore != null && m.awayScore != null ? { home: m.homeScore, away: m.awayScore } : null,
    roundSlug: m.roundSlug,
    roundName: m.roundName,
    leg: m.leg,
    home: team(m.home),
    away: team(m.away),
    pick: m.pickHome != null || m.pickOutcome ? { home: m.pickHome, away: m.pickAway, outcome: m.pickOutcome as "H" | "D" | "A" | null } : null,
  }));
  const invite = (
    <Section id="invitar" title={lonely ? "Falta tu gente" : "Invitar"} className="mx-auto w-full max-w-md">
      <p className="text-[var(--color-muted-foreground)]">{lonely ? "Una quiniela se disfruta con rivales. Pásales el código o el enlace." : "Quien tenga el código entra directo."}</p>
      <InviteBox code={pool.joinCode} className="mt-2" />
    </Section>
  );

  return (
    <div className="grid gap-10">
      <div className="grid gap-4">
        <header className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="line-clamp-2 font-display text-4xl sm:text-5xl">{pool.name}</h1>
            <Link href={`${base}/ranking`} className="press mt-1.5 flex min-h-9 w-fit items-center gap-2.5 text-sm text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
              <span className="flex -space-x-2">
                {ranking.slice(0, 5).map((r) => (
                  <Face key={r.userId} row={r} className="size-7 text-[0.6rem] ring-2 ring-[var(--color-bg)]" />
                ))}
              </span>
              {ranking.length === 1 ? "Solo tú, por ahora" : `${ranking.length} personas`} · {pool.mode === "marcador" ? "Marcador" : "Solo ganador"}
            </Link>
          </div>
          {role !== "member" && (
            <Button asChild variant="ghost" size="icon" aria-label="Ajustes de la quiniela">
              <Link href={`${base}/ajustes`}>
                <Settings2 className="!size-5" />
              </Link>
            </Button>
          )}
        </header>

        {over ? (
          <Champion row={ranking[0]} tied={ranking.filter((r) => r.rank === 1).length} season={season.name} href={`${base}/jugador/${ranking[0].userId}`} />
        ) : !hero.length ? (
          <div className="grid gap-2 rounded-3xl bg-[var(--color-surface-2)] p-6 sm:p-10">
            <h2 className="text-balance font-display text-4xl sm:text-5xl">Esperando los próximos partidos</h2>
            <p className="max-w-[48ch] text-[var(--color-muted-foreground)]">Aún no se publica la siguiente fase del {season.name}. En cuanto haya fechas podrás pronosticar aquí.</p>
          </div>
        ) : (
          <HeroScoreboard
            matches={heroRows}
            mode={pool.mode}
            tz={me.timezone ?? competition.defaultTz}
            userId={me.id}
            poolId={pool.id}
            liveUrl={process.env.NEXT_PUBLIC_DATA_BASE_URL ? `${process.env.NEXT_PUBLIC_DATA_BASE_URL}/v1/${competition.slug}/${season.slug}/live.json` : null}
          />
        )}
      </div>

      <AdSlot placement="pool-home-top" hideAds={hideAds} />
      {lonely && !over && invite}

      <div className="grid gap-10 lg:grid-cols-2">
        {started && mine ? (
          <Section title="Cómo vas" href={`${base}/ranking`} more="Ranking">
            <Link href={`${base}/jugador/${me.id}`} className="press flex items-end justify-between gap-4 rounded-2xl px-1 py-2">
              <span className="flex items-end gap-3">
                <span className="font-display text-8xl tabular !leading-[0.8]">{mine.rank ? `${mine.rank}º` : "–"}</span>
                <RankMove rank={mine.rank} prevRank={mine.prevRank} className="pb-0.5 text-lg" />
              </span>
              <span className="text-right text-[var(--color-muted-foreground)]">
                <b className="block font-display text-3xl tabular text-[var(--color-foreground)]">{mine.points} puntos</b>
                {above ? `A ${above.points - mine.points} de ${above.name}` : mine.points > 0 ? "Vas en la punta" : "Aún sin sumar"}
              </span>
            </Link>
            <RankAround rows={ranking} meId={me.id} playerBase={`${base}/jugador`} />
          </Section>
        ) : (
          <Section title="Todos en cero" href={`${base}/ranking`} more="Participantes">
            <p className="text-[var(--color-muted-foreground)]">El ranking arranca con el primer partido terminado.</p>
            <ul className="flex flex-wrap gap-2">
              {ranking.slice(0, 14).map((r, i) => (
                <li key={r.userId} className="stagger flex h-11 items-center gap-2 rounded-full bg-[var(--color-surface-2)] py-1 pl-1 pr-4" style={{ "--i": i } as React.CSSProperties}>
                  <Face row={r} className="size-9 text-xs" />
                  <span className="max-w-32 truncate text-sm font-medium">{r.userId === me.id ? "Tú" : r.name}</span>
                </li>
              ))}
              {ranking.length > 14 && <li className="flex h-11 items-center px-2 text-sm text-[var(--color-muted-foreground)]">y {ranking.length - 14} más</li>}
            </ul>
          </Section>
        )}

        {activity.length > 0 && (
          <Section title="Últimos resultados">
            <ul className="grid gap-2">
              {activity.map((a, i) => (
                <li
                  key={a.matchId}
                  className="plate stagger grid gap-2 rounded-2xl p-4"
                  style={{ "--h": a.homeColor ?? undefined, "--a": a.awayColor ?? undefined, "--plate": "34%", "--i": i } as React.CSSProperties}
                >
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Crest name={a.home} crestPath={a.homeCrest} color={a.homeColor} size={32} />
                      <span className="truncate font-medium">{a.home}</span>
                    </span>
                    <b className="font-display text-3xl tabular">
                      {a.homeScore}-{a.awayScore}
                    </b>
                    <span className="flex min-w-0 flex-row-reverse items-center gap-2.5 text-right">
                      <Crest name={a.away} crestPath={a.awayCrest} color={a.awayColor} size={32} />
                      <span className="truncate font-medium">{a.away}</span>
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-foreground)]/75">
                    {a.exactNames.length > 0 ? (
                      <>
                        Lo {a.exactNames.length === 1 ? "clavó" : "clavaron"} <b className="text-[var(--color-foreground)]">{a.exactNames.slice(0, 3).join(", ")}</b>
                        {a.exactNames.length > 3 && ` y ${a.exactNames.length - 3} más`}
                      </>
                    ) : a.scored > 0 ? (
                      `${a.scored} de ${a.total} sumaron puntos`
                    ) : (
                      "Nadie la vio venir"
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      <InstallBanner />
      <AdSlot placement="pool-home-bottom" hideAds={hideAds} />

      {standings.some((t) => t.played > 0) && (
        <Section title={`Tabla de la ${competition.name}`} href={`/${competition.slug}/tabla`} more="Completa">
          <ol className="grid grid-flow-row gap-x-6 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-4">
            {standings.slice(0, 8).map((t) => (
              <li key={t.teamId} className="flex h-12 items-center gap-3 border-b border-[var(--color-border)]">
                <span className="w-6 text-center font-display text-xl tabular text-[var(--color-muted-foreground)]">{t.position}</span>
                <Crest name={t.name} crestPath={t.crest} color={t.color} size={28} />
                <span className="min-w-0 flex-1 truncate font-medium">{t.name}</span>
                <b className="font-display text-xl tabular">{t.points}</b>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <NotesBoard />
      {!lonely && !over && invite}
    </div>
  );
}

/** Torneo terminado: el protagonista es quien ganó la quiniela. */
function Champion({ row, tied, season, href }: { row: { name: string; avatarUrl: string | null; points: number; exactCount: number }; tied: number; season: string; href: string }) {
  return (
    <Link href={href} className={cn("press grid items-center gap-6 overflow-hidden rounded-3xl bg-[var(--color-brand)] p-6 text-white sm:grid-cols-[auto_1fr] sm:p-10")}>
      <Face row={row} className="pop size-28 text-3xl text-[var(--color-foreground)] ring-4 ring-white sm:size-36" />
      <span className="grid gap-2">
        <span className="text-lg text-white/90">{tied > 1 ? `Empate a ${tied} en la punta del ${season}` : `Ganó el ${season}`}</span>
        <span className="line-clamp-2 font-display text-6xl sm:text-7xl">{row.name}</span>
        <span className="text-white/90">
          {row.points} puntos{row.exactCount > 0 && ` y ${row.exactCount} marcadores exactos`}
        </span>
      </span>
    </Link>
  );
}
