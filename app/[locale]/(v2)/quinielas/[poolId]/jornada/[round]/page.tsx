import { AdSlot } from "@/components/v2/ad-slot";
import { PageHeader } from "@/components/shell/page-header";
import { RoundStrip } from "@/components/v2/round-strip";
import { ShareRound } from "@/components/v2/share-round";
import { loadRound } from "./load";
import { PicksForm } from "./picks-form";

export const metadata = { title: "Pronosticar", robots: { index: false } };

export default async function RoundPage({ params }: { params: Promise<{ poolId: string; round: string }> }) {
  const { me, pool, round, rounds, matches, rows, importFrom, tz, liveUrl, hideAds } = await loadRound(params);
  const base = `/quinielas/${pool.id}/jornada`;
  const zone = tz === "America/Mexico_City" ? "hora del centro de México" : `horario de ${tz.split("/").pop()!.replaceAll("_", " ")}`;
  return (
    <div className="grid gap-5">
      <RoundStrip rounds={rounds.map((r) => ({ slug: r.slug, name: r.name, done: r.pending === 0 }))} active={round} base={base} />
      <PageHeader
        title={matches[0].roundName}
        description={`${pool.deadlineMode === "per_round" ? "Toda la jornada cierra con el primer partido" : "Cada partido cierra al empezar"} · ${zone}`}
        actions={matches.some((m) => m.status === "finished") && <ShareRound poolId={pool.id} round={round} />}
      />
      <AdSlot placement="round-top" hideAds={hideAds} />
      <PicksForm userId={me.id} poolId={pool.id} mode={pool.mode} tz={tz} rows={rows} importFrom={importFrom} liveUrl={liveUrl} stepsHref={`${base}/${round}/paso-a-paso`} />
      {/* Nunca entre partidos ni pegado a controles (docs/v2/PUBLICIDAD.md). */}
      <AdSlot placement="round-bottom" hideAds={hideAds} className="mt-10" />
    </div>
  );
}
