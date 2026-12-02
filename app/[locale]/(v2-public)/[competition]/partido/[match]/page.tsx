import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { getCompetition, matchPath, publicMatch } from "@/lib/v2/public";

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
  const played = m.status === "finished" || m.status === "live";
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

  return (
    <div className="grid gap-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Link href={`/${comp.slug}/jornada/${m.roundSlug}`} className="text-xs text-[var(--color-muted-foreground)] hover:underline">
        ← {m.roundName} · {comp.name} {m.seasonName}
      </Link>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-[var(--color-border)] p-5">
        <h1 className="contents">
          <span className="text-right text-lg font-black">{m.home ?? "Por definir"}</span>
          <span className="sr-only"> vs </span>
          <span className="text-center font-mono text-3xl font-black tabular-nums">{played ? `${m.homeScore} - ${m.awayScore}` : "vs"}</span>
          <span className="text-lg font-black">{m.away ?? "Por definir"}</span>
        </h1>
      </div>
      <dl className="grid gap-1 text-sm">
        <div>
          <dt className="inline font-semibold">Fecha: </dt>
          <dd className="inline">{fmt.format(m.kickoffAt)} (centro de México)</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Estado: </dt>
          <dd className="inline">
            {{ scheduled: "Por jugarse", live: `En vivo${m.minute ? ` · ${m.minute}'` : ""}`, finished: "Finalizado", postponed: "Aplazado", cancelled: "Cancelado" }[m.status]}
          </dd>
        </div>
        {m.leg && (
          <div>
            <dt className="inline font-semibold">Eliminatoria: </dt>
            <dd className="inline">{m.leg === 1 ? "Partido de ida" : "Partido de vuelta"}</dd>
          </div>
        )}
        {m.homePens != null && m.awayPens != null && (
          <div>
            <dt className="inline font-semibold">Penales: </dt>
            <dd className="inline">
              {m.homePens} - {m.awayPens}
            </dd>
          </div>
        )}
      </dl>
      <p className="rounded-lg bg-[var(--color-surface-2)] p-3 text-sm">
        ¿Cómo queda? <Link className="font-semibold underline" href="/quiniela-liga-mx">Haz tu quiniela con amigos</Link> y compara pronósticos. {BRAND.disclaimer}
      </p>
    </div>
  );
}
