import Link from "next/link";
import { ArrowRight, Crown, KeyRound, PlusCircle, Users } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Mascot } from "@/components/v2/mascot";
import { requireUser } from "@/lib/auth/guards";
import { myPools, openSeasons } from "@/lib/v2/pools";
import { cn } from "@/lib/utils";
import { CreateForm, JoinForm } from "./forms";

export const metadata = { title: "Mis quinielas", robots: { index: false } };

function Panel({ icon, title, description, children }: { icon: React.ReactNode; title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="relative grid min-w-0 content-start gap-4 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
      <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.04]" />
      <div className="relative flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--color-arena)]/30 bg-[var(--color-arena)]/10 text-[var(--color-arena)]">{icon}</span>
        <div>
          <h2 className="font-display text-2xl tracking-tight">{title}</h2>
          <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">{description}</p>
        </div>
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}

export default async function QuinielasPage() {
  const me = await requireUser();
  const [pools, seasons] = await Promise.all([myPools(me.id), openSeasons()]);

  return (
    <div className="grid gap-8">
      {pools.length === 0 ? (
        <section className="relative overflow-hidden rounded-2xl border border-[var(--color-arena)]/40 bg-[color-mix(in_oklch,var(--color-arena)_6%,var(--color-surface))] p-6">
          <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
          <div className="relative flex items-center gap-5">
            <Mascot idle halo className="h-32 shrink-0 sm:h-40" />
            <div className="grid gap-2">
              <p className="font-mono text-[0.62rem] uppercase tracking-[0.32em] text-[var(--color-arena)]">Bienvenido, {me.nickname}</p>
              <h1 className="font-display text-4xl leading-none tracking-tight sm:text-5xl">Arma tu quiniela</h1>
              <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">Crea una para tu grupo o entra con el código que te pasaron. Gratis hasta 10 participantes.</p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <PageHeader eyebrow={`Hola, ${me.nickname}`} title="Mis quinielas" description="Elige una para pronosticar y ver cómo vas." />
          <ul className="grid gap-3 sm:grid-cols-2">
            {pools.map((p, i) => (
              <li key={p.id} className="rise-in" style={{ animationDelay: `${i * 50}ms` }}>
                <Link
                  href={`/quinielas/${p.id}`}
                  className="group relative grid gap-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition hover:-translate-y-0.5 hover:border-[var(--color-arena)]/50 hover:shadow-[var(--shadow-elev-2)]"
                >
                  <div aria-hidden className="halftone pointer-events-none absolute inset-0 opacity-[0.04]" />
                  <div className="relative flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[0.58rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">
                        {p.competitionName} · {p.seasonName}
                      </p>
                      <p className="truncate font-display text-2xl tracking-tight">{p.name}</p>
                      <p className="flex items-center gap-1.5 text-xs text-[var(--color-muted-foreground)]">
                        <Users className="size-3.5" /> {p.members} · {p.mode === "marcador" ? "Marcador" : "Solo ganador"}
                        {p.role === "owner" && (
                          <>
                            {" · "}
                            <Crown className="size-3.5 text-[var(--color-arena)]" /> Tuya
                          </>
                        )}
                      </p>
                    </div>
                    {p.brandLogoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.brandLogoUrl} alt="" className="h-10 max-w-24 object-contain" />
                    )}
                  </div>
                  <div className="relative flex items-end justify-between gap-3 border-t border-dashed border-[var(--color-border)] pt-3">
                    <div className="flex items-baseline gap-3">
                      <span className={cn("font-display text-4xl tabular", p.myRank === 1 && (p.myPoints ?? 0) > 0 ? "text-[var(--color-arena)] glow-arena" : "")}>
                        {p.myRank && (p.myPoints ?? 0) > 0 ? `#${p.myRank}` : "–"}
                      </span>
                      <span className="font-mono text-xs text-[var(--color-muted-foreground)]">{p.myPoints ?? 0} pts</span>
                    </div>
                    {p.pending > 0 ? (
                      <span className="rounded-full bg-[var(--color-arena)] px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-white shadow-[var(--shadow-arena)]">
                        {p.pending} por pronosticar
                      </span>
                    ) : (
                      <ArrowRight className="size-5 text-[var(--color-muted-foreground)] transition group-hover:translate-x-1 group-hover:text-[var(--color-arena)]" />
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Panel icon={<KeyRound className="size-5" />} title="Unirme" description="Con el código de 6 letras o el enlace que te enviaron.">
          <JoinForm />
        </Panel>
        <Panel icon={<PlusCircle className="size-5" />} title="Crear una quiniela" description="Gratis hasta 10 participantes. Se compite por puntos, sin dinero ni premios.">
          <CreateForm seasons={seasons} />
        </Panel>
      </div>
    </div>
  );
}
