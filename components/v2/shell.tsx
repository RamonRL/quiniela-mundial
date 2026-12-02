"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListOrdered, MessageCircle, Target, Trophy, UserRound } from "lucide-react";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

type PoolLite = { id: number; name: string; brandLogoUrl?: string | null };

/** Logo de la quiniela activa (Pase 100) o el de QuiniFut. */
function BrandSlot({ pool, className }: { pool: PoolLite | null; className: string }) {
  if (pool?.brandLogoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={pool.brandLogoUrl} alt={pool.name} className={cn("w-auto max-w-full object-contain", className)} />;
  }
  return <Wordmark priority className={className} />;
}

/** Logo horizontal de QuiniFut (variante clara/oscura por CSS). Altura por `className`. */
export function Wordmark({ className, priority }: { className?: string; priority?: boolean }) {
  return <BrandWordmark priority={priority} className={cn("w-auto", className)} />;
}

/** La quiniela activa sale de la URL; si no hay, la primera del usuario. */
function useActivePool(pools: PoolLite[]) {
  const path = usePathname();
  const id = Number(path.match(/\/quinielas\/(\d+)/)?.[1]);
  return { path, pool: pools.find((p) => p.id === id) ?? pools[0] ?? null };
}

function navItems(pool: PoolLite | null) {
  return [
    { href: "/quinielas", label: "Mis quinielas", icon: Trophy, exact: true },
    ...(pool
      ? [
          { href: `/quinielas/${pool.id}/jornada`, label: "Pronosticar", icon: Target, exact: false },
          { href: `/quinielas/${pool.id}`, label: "Ranking", icon: ListOrdered, exact: true },
          { href: `/quinielas/${pool.id}/chat`, label: "Chat", icon: MessageCircle, exact: true },
        ]
      : []),
    { href: "/cuenta", label: "Cuenta", icon: UserRound, exact: true },
  ];
}

export function V2Shell({ pools, children }: { pools: PoolLite[]; children: React.ReactNode }) {
  const { path, pool } = useActivePool(pools);
  const items = navItems(pool);
  // `path` lleva el prefijo de locale en /en…; comparamos por sufijo.
  const isActive = (href: string, exact: boolean) => (exact ? path.endsWith(href) : path.includes(href));

  return (
    <div className="flex min-h-dvh bg-[var(--color-bg)] text-[var(--color-foreground)]">
      <aside className="hidden w-64 shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] lg:block">
        <div className="sticky top-0 flex h-dvh flex-col">
          <div className="border-b border-[var(--color-border)] px-5 py-6">
            <Link href="/quinielas" className="block transition-opacity hover:opacity-80">
              <BrandSlot pool={pool} className="h-11" />
            </Link>
            {pool && <p className="mt-2 truncate text-sm text-[var(--color-muted-foreground)]">{pool.name}</p>}
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {items.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[0.95rem] transition",
                    active
                      ? "bg-[color-mix(in_oklch,var(--color-arena)_8%,transparent)] font-semibold"
                      : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-foreground)]",
                  )}
                >
                  {active && <span aria-hidden className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-[var(--color-arena)]" />}
                  <item.icon className={cn("size-5", active && "text-[var(--color-arena)]")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <p className="border-t border-[var(--color-border)] px-5 py-4 text-[0.7rem] leading-snug text-[var(--color-muted-foreground)]">
            {BRAND.disclaimer}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 px-4 backdrop-blur lg:hidden">
          <Link href="/quinielas"><BrandSlot pool={pool} className="h-7" /></Link>
          {pool && <span className="max-w-[55%] truncate text-xs text-[var(--color-muted-foreground)]">{pool.name}</span>}
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-6 lg:pb-10">{children}</main>
        <footer className="px-4 pb-24 text-center text-xs text-[var(--color-muted-foreground)] lg:hidden">{BRAND.disclaimer}</footer>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-surface)_92%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        {items.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-1 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em]",
                active ? "text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]",
              )}
            >
              {active && <span aria-hidden className="absolute top-0 h-0.5 w-12 rounded-b bg-[var(--color-arena)]" />}
              <item.icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
