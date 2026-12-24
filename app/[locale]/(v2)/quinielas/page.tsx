import Link from "next/link";
import { ChevronRight, KeyRound, Plus } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Mascot } from "@/components/v2/mascot";
import { requireUser } from "@/lib/auth/guards";
import { myPools } from "@/lib/v2/pools";
import { cn } from "@/lib/utils";

export const metadata = { title: "Mis quinielas", robots: { index: false } };

export default async function QuinielasPage() {
  const me = await requireUser();
  const pools = await myPools(me.id);

  if (!pools.length)
    return (
      <div className="mx-auto grid max-w-3xl gap-8 py-4 lg:py-10">
        <div className="flex items-end gap-5">
          <Mascot idle className="h-40 shrink-0 sm:h-56" />
          <div className="grid gap-2 pb-3">
            <h1 className="text-balance font-display text-5xl sm:text-6xl">Hola, {me.nickname}</h1>
            <p className="max-w-[34ch] text-[var(--color-muted-foreground)]">Una quiniela es tu grupo: todos pronostican los mismos partidos y el ranking se arma solo.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Door href="/quinielas/unirme" icon={<KeyRound className="size-8" />} title="Tengo un código" text="Alguien ya la creó y te pasó 6 letras o un enlace." i={0} />
          <Door href="/quinielas/nueva" icon={<Plus className="size-8" />} title="Crear la mía" text="Le pones nombre, invitas a tu gente y listo. Gratis hasta 10 personas." i={1} main />
        </div>
      </div>
    );

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Mis quinielas"
        actions={
          <div className="flex gap-2">
            <Button asChild variant="secondary">
              <Link href="/quinielas/unirme">
                <KeyRound /> Unirme
              </Link>
            </Button>
            <Button asChild>
              <Link href="/quinielas/nueva">
                <Plus /> Crear
              </Link>
            </Button>
          </div>
        }
      />
      <ul className="grid gap-3 lg:grid-cols-2">
        {pools.map((p, i) => {
          const ranked = !!p.myRank && (p.myPoints ?? 0) > 0;
          return (
            <li key={p.id} className="stagger" style={{ "--i": i } as React.CSSProperties}>
              <Link href={`/quinielas/${p.id}`} className="press flex min-h-28 items-center gap-4 rounded-2xl bg-[var(--color-surface-2)] p-4 hover:bg-[var(--color-surface-3)] sm:p-5">
                <span className={cn("grid size-18 shrink-0 place-content-center justify-items-center rounded-xl", ranked && p.myRank === 1 ? "bg-[var(--color-brand)] text-white" : "bg-[var(--color-bg)]/60")}>
                  <span className="font-display text-4xl tabular !leading-none">{ranked ? `${p.myRank}º` : "–"}</span>
                  <span className={cn("text-xs tabular", !(ranked && p.myRank === 1) && "text-[var(--color-muted-foreground)]")}>{p.myPoints ?? 0} pts</span>
                </span>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="line-clamp-2 font-display text-2xl">{p.name}</span>
                  <span className="truncate text-sm text-[var(--color-muted-foreground)]">
                    {p.members === 1 ? "Solo tú" : `${p.members} personas`} · {p.seasonName}
                  </span>
                  {p.pending > 0 && <span className="text-sm font-semibold text-[var(--color-arena)]">{p.pending === 1 ? "Te falta 1 pronóstico" : `Te faltan ${p.pending} pronósticos`}</span>}
                </span>
                {p.brandLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.brandLogoUrl} alt="" className="h-10 max-w-20 object-contain" />
                ) : (
                  <ChevronRight className="size-5 shrink-0 text-[var(--color-muted-foreground)]" />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Door({ href, icon, title, text, i, main = false }: { href: string; icon: React.ReactNode; title: string; text: string; i: number; main?: boolean }) {
  return (
    <Link
      href={href}
      style={{ "--i": i } as React.CSSProperties}
      className={cn("stagger press grid content-between gap-8 rounded-3xl p-6 sm:min-h-64", main ? "bg-[var(--color-brand)] text-white" : "bg-[var(--color-surface-2)] hover:bg-[var(--color-surface-3)]")}
    >
      {icon}
      <span className="grid gap-1.5">
        <span className="font-display text-4xl">{title}</span>
        <span className={cn(main ? "text-white/90" : "text-[var(--color-muted-foreground)]")}>{text}</span>
      </span>
    </Link>
  );
}
