import { AdSlot } from "@/components/v2/ad-slot";
import Link from "next/link";
import { Footprints } from "lucide-react";
import { RoundStrip } from "@/components/v2/round-strip";
import { ShareRound } from "@/components/v2/share-round";
import { loadRound } from "./load";
import { PicksForm } from "./picks-form";

export const metadata = { title: "Pronosticar", robots: { index: false } };

export default async function RoundPage({ params }: { params: Promise<{ poolId: string; round: string }> }) {
  const { pool, competition, round, rounds, matches, rows, openIds, importFrom, tz, liveUrl, hideAds } = await loadRound(params);
  return (
    <div className="grid gap-5">
      <header className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid gap-1">
            <div className="flex items-center gap-3">
              <span className="h-px w-10 bg-[var(--color-arena)]" />
              <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">
                {competition.name} · {pool.mode === "marcador" ? "Marcador" : "Solo ganador"}
              </p>
            </div>
            <h1 className="font-display text-5xl leading-[0.92] tracking-tight">{matches[0].roundName}</h1>
            <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">
              {pool.deadlineMode === "per_round" ? "Toda la jornada cierra con el primer partido" : "Cada partido cierra al empezar"}. {tz === "America/Mexico_City" ? "Hora del centro de México" : `Horario de ${tz.replace(/^America\//, "").replace("_", " ")}`}.
            </p>
          </div>
          {matches.some((m) => m.status === "finished") && <ShareRound poolId={pool.id} round={round} />}
          {openIds.length > 1 && (
            <Link
              href={`/quinielas/${pool.id}/jornada/${round}/paso-a-paso`}
              className="flex shrink-0 items-center gap-2 rounded-full border border-[var(--color-border)] px-3 py-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] transition hover:border-[var(--color-arena)]/50"
            >
              <Footprints className="size-4 text-[var(--color-arena)]" /> Paso a paso
            </Link>
          )}
        </div>
        <RoundStrip rounds={rounds.map((r) => ({ slug: r.slug, name: r.name, done: r.pending === 0 }))} active={round} base={`/quinielas/${pool.id}/jornada`} />
      </header>
      {/* Separado del formulario: su botón fijo de guardar queda lejos del anuncio. */}
      <AdSlot placement="round-top" hideAds={hideAds} className="mb-6" />
      <PicksForm
        poolId={pool.id}
        mode={pool.mode}
        tz={tz}
        rows={rows}
        importFrom={importFrom}
        liveUrl={liveUrl}
      />
      {/* Lejos del botón fijo de guardar: nunca entre partidos ni pegado a controles. */}
      <AdSlot placement="round-bottom" hideAds={hideAds} className="mt-10" />
    </div>
  );
}
