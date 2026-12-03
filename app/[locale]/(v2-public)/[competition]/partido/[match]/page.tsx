import { AdSlot } from "@/components/v2/ad-slot";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { MatchScoreboard } from "@/components/v2/match-scoreboard";
import { CreateCta, MatchRow } from "@/components/v2/public-ui";
import { getCompetition, matchPath, publicMatch, seasonSchedule } from "@/lib/v2/public";

export const revalidate = 300;

type Props = { params: Promise<{ competition: string; match: string }> };

async function load(params: Props["params"]) {
  const { competition, match } = await params;
  const id = Number(/^(\d+)/.exec(match)?.[1]);
  if (!id) return null;
  const comp = await getCompetition(competition);
  if (!comp?.enabled) return null;
  const m = await publicMatch(comp.id, id);
  return m ? { comp, m, path: matchPath(comp.slug, m), slug: match } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const vs = `${d.m.home ?? "Por definir"} vs ${d.m.away ?? "Por definir"}`;
  return {
    title: `${vs} · ${d.m.roundName} ${d.comp.name} ${d.m.seasonName}`,
    description: `${vs}, ${d.m.roundName} de la ${d.comp.name} ${d.m.seasonName}: horario y resultado. Pronostica el marcador con tus amigos en QuiniFut, gratis y sin apuestas.`,
    alternates: { canonical: d.path },
  };
}

const EVENT_STATUS: Record<string, string> = {
  postponed: "https://schema.org/EventPostponed",
  cancelled: "https://schema.org/EventCancelled",
};

export default async function PartidoPage({ params }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { comp, m, path } = d;
  if (`/${comp.slug}/partido/${d.slug}` !== path) permanentRedirect(path);

  const fmt = new Intl.DateTimeFormat("es-MX", { timeZone: comp.defaultTz, dateStyle: "full", timeStyle: "short" });
  const ld = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${m.home ?? "Por definir"} vs ${m.away ?? "Por definir"}`,
    startDate: m.kickoffAt.toISOString(),
    sport: "Soccer",
    eventStatus: EVENT_STATUS[m.status] ?? "https://schema.org/EventScheduled",
    url: `${BRAND.url}${path}`,
    superEvent: { "@type": "SportsEvent", name: `${comp.name} ${m.seasonName}` },
    ...(m.home && { homeTeam: { "@type": "SportsTeam", name: m.home } }),
    ...(m.away && { awayTeam: { "@type": "SportsTeam", name: m.away } }),
  };

  const round = (await seasonSchedule(m.seasonId)).filter((x) => x.roundSlug === m.roundSlug && x.id !== m.id);
  const short = new Intl.DateTimeFormat("es-MX", { timeZone: comp.defaultTz, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const status = { scheduled: "Por jugarse", live: "En vivo", finished: "Finalizado", postponed: "Aplazado", cancelled: "Cancelado" }[m.status];

  return (
    <div className="grid gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Link href={`/${comp.slug}/jornada/${m.roundSlug}`} className="font-mono text-[0.62rem] uppercase tracking-[0.2em] text-[var(--color-muted-foreground)] hover:text-[var(--color-arena)]">
        ← {m.roundName} · {comp.name} {m.seasonName}
      </Link>
      <h1 className="sr-only">
        {m.home ?? "Por definir"} vs {m.away ?? "Por definir"}
      </h1>
      <MatchScoreboard
        match={{
          id: m.id,
          kickoffAt: m.kickoffAt.toISOString(),
          status: m.status,
          minute: m.minute,
          score: m.homeScore != null && m.awayScore != null ? { home: m.homeScore, away: m.awayScore } : null,
          pens: m.homePens != null && m.awayPens != null ? { home: m.homePens, away: m.awayPens } : null,
        }}
        home={{ name: m.home, crest: m.homeCrest, color: m.homeColor }}
        away={{ name: m.away, crest: m.awayCrest, color: m.awayColor }}
        label={`${m.roundName}${m.leg ? ` · ${m.leg === 1 ? "Ida" : "Vuelta"}` : ""}`}
        liveUrl={process.env.NEXT_PUBLIC_DATA_BASE_URL ? `${process.env.NEXT_PUBLIC_DATA_BASE_URL}/v1/${comp.slug}/${m.seasonSlug}/live.json` : null}
      />
      <AdSlot placement="match-top" />
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          ["Fecha", fmt.format(m.kickoffAt)],
          ["Estado", status],
          ["Torneo", `${comp.name} ${m.seasonName}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 last:col-span-2 sm:last:col-span-1">
            <dt className="font-mono text-[0.58rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">{k}</dt>
            <dd className="text-sm first-letter:uppercase">{v}</dd>
          </div>
        ))}
      </dl>
      {round.length > 0 && (
        <section className="grid gap-2">
          <h2 className="font-mono text-[0.62rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">Más partidos de la {m.roundName.toLowerCase()}</h2>
          <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {round.map((x) => (
              <MatchRow key={x.id} m={x} compSlug={comp.slug} fmt={short} />
            ))}
          </div>
        </section>
      )}
      <AdSlot placement="match-bottom" />
      <CreateCta />
    </div>
  );
}
