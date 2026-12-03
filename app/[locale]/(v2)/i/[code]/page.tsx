import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { Mascot } from "@/components/v2/mascot";
import { findPoolByCode } from "@/lib/v2/pools";
import { JoinForm } from "../../quinielas/forms";

export const metadata = { title: "Únete a la quiniela · QuiniFut", robots: { index: false } };

/**
 * Enlace de invitación. Sin sesión, el middleware manda al login con `next`.
 * No se une con un GET (evita altas forzadas desde otra web): pide confirmar.
 */
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const me = await requireUser();
  const code = decodeURIComponent((await params).code);
  const pool = await findPoolByCode(code, me.id);
  if (pool?.isMember) redirect(`/quinielas/${pool.id}`);

  return (
    <section className="relative mx-auto grid w-full max-w-lg gap-5 overflow-hidden rounded-2xl border border-[var(--color-arena)]/40 bg-[color-mix(in_oklch,var(--color-arena)_5%,var(--color-surface))] p-6 text-center">
      <div aria-hidden className="spotlight pointer-events-none absolute inset-0" />
      <div className="relative grid justify-items-center gap-3">
        <Mascot idle halo className="h-36" />
        <p className="font-mono text-[0.62rem] uppercase tracking-[0.32em] text-[var(--color-arena)]">{pool ? "Te invitan a" : "Invitación no válida"}</p>
        <h1 className="font-display text-4xl leading-none tracking-tight">{pool ? pool.name : "Revisa el código"}</h1>
        <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">
          {pool
            ? `${pool.competitionName} · ${pool.seasonName} · ${pool.mode === "marcador" ? "Marcador" : "Solo ganador"} · ${pool.members} participantes. Gratis y sin apuestas.`
            : "Ese código no existe o ya no es válido. Pide un enlace nuevo a quien te invitó."}
        </p>
      </div>
      <div className="relative">
        <JoinForm defaultCode={pool ? code : ""} />
      </div>
    </section>
  );
}
