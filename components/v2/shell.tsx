"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Home,
  LayoutGrid,
  ListOrdered,
  LogOut,
  MessageCircle,
  Settings2,
  ShieldCheck,
  Table2,
  Target,
  Trophy,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { LeagueAnnouncementBar } from "@/components/shell/league-announcement-bar";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BRAND } from "@/lib/brand";
import { cn, initials } from "@/lib/utils";

export type ShellPool = {
  id: number;
  name: string;
  role: "owner" | "admin" | "member";
  competitionName: string;
  competitionSlug: string;
  brandLogoUrl: string | null;
  brandLogoLightUrl: string | null;
  announcement: string | null;
  pending: number;
};

export type ShellUser = { nickname: string; email: string; avatarUrl: string | null; isAdmin: boolean };

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: number };

const COLLAPSE_COOKIE = "qf_sidebar";

/** Logo horizontal de QuiniFut (variante clara/oscura por CSS). Altura por `className`. */
export function Wordmark({ className, priority }: { className?: string; priority?: boolean }) {
  return <BrandWordmark priority={priority} className={cn("w-auto", className)} />;
}

/** Logo de la quiniela activa (Pase 100, con variante clara) o el de QuiniFut. */
function BrandSlot({ pool, className }: { pool: ShellPool | null; className: string }) {
  if (!pool?.brandLogoUrl) return <Wordmark priority className={className} />;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pool.brandLogoUrl} alt={pool.name} className={cn("w-auto max-w-full object-contain", pool.brandLogoLightUrl && "hidden dark:block", className)} />
      {pool.brandLogoLightUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={pool.brandLogoLightUrl} alt={pool.name} className={cn("w-auto max-w-full object-contain dark:hidden", className)} />
      )}
    </>
  );
}

function useNav(pools: ShellPool[], user: ShellUser) {
  const path = usePathname();
  const id = Number(path.match(/\/quinielas\/(\d+)/)?.[1]);
  const pool = pools.find((p) => p.id === id) ?? pools[0] ?? null;
  const base = pool ? `/quinielas/${pool.id}` : null;
  const poolItems: NavItem[] = base
    ? [
        { href: base, label: "Inicio", icon: Home, exact: true },
        { href: `${base}/jornada`, label: "Pronosticar", icon: Target, badge: pool!.pending },
        { href: `${base}/ranking`, label: "Ranking", icon: ListOrdered },
        { href: `${base}/chat`, label: "Chat", icon: MessageCircle },
        ...(pool!.role !== "member" ? [{ href: `${base}/ajustes`, label: "Ajustes", icon: Settings2 }] : []),
      ]
    : [];
  const comp = pool?.competitionSlug ?? "liga-mx";
  const general: NavItem[] = [
    { href: "/quinielas", label: "Mis quinielas", icon: Trophy, exact: true },
    { href: `/${comp}/calendario`, label: "Calendario", icon: CalendarDays },
    { href: `/${comp}/tabla`, label: "Tabla general", icon: Table2 },
  ];
  const account: NavItem[] = [
    { href: "/cuenta", label: "Mi cuenta", icon: UserRound },
    ...(user.isAdmin ? [{ href: "/admin/v2", label: "Admin", icon: ShieldCheck }] : []),
  ];
  // Activo = el href más largo que encaja (Inicio no gana a sus subpáginas).
  const all = [...poolItems, ...general, ...account];
  const active =
    all
      .filter((i) => (i.exact ? path.endsWith(i.href) : path.includes(i.href)))
      .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
  return { pool, poolItems, general, account, active };
}

function Badge({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return (
    <span className={cn("grid min-w-[1.15rem] place-items-center rounded-full bg-[var(--color-arena)] px-1 font-mono text-[0.58rem] font-semibold tabular text-white shadow-[var(--shadow-arena)]", className)}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

function SideGroup({ title, items, active, collapsed }: { title: string; items: NavItem[]; active: string | null; collapsed: boolean }) {
  if (!items.length) return null;
  return (
    <div className="space-y-1">
      {collapsed ? (
        <span aria-hidden className="mx-auto mb-1 block h-px w-6 bg-[var(--color-border)]" />
      ) : (
        <div className="flex items-center gap-2 px-2 pb-2">
          <span className="h-px w-3 bg-[var(--color-arena)]" />
          <p className="truncate font-mono text-[0.65rem] font-semibold uppercase tracking-[0.32em] text-[var(--color-muted-foreground)]">{title}</p>
        </div>
      )}
      {items.map((item) => {
        const on = item.href === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            data-tutorial-id={item.label === "Pronosticar" ? "nav-pronosticar" : undefined}
            title={collapsed ? item.label : undefined}
            aria-label={collapsed ? item.label : undefined}
            aria-current={on ? "page" : undefined}
            className={cn(
              "relative flex items-center transition",
              collapsed ? "mx-auto size-11 justify-center rounded-md" : "gap-3 rounded-md px-3 py-2.5 text-[0.95rem]",
              on
                ? cn("font-semibold text-[var(--color-foreground)]", collapsed ? "bg-[color-mix(in_oklch,var(--color-arena)_12%,transparent)] ring-1 ring-[var(--color-arena)]/40" : "bg-[color-mix(in_oklch,var(--color-arena)_8%,transparent)]")
                : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-foreground)]",
            )}
          >
            {on && !collapsed && <span aria-hidden className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-[var(--color-arena)]" />}
            <item.icon className={cn("size-5", on && "text-[var(--color-arena)]")} />
            {!collapsed && <span>{item.label}</span>}
            {item.badge ? <Badge n={item.badge} className={collapsed ? "absolute right-0.5 top-0.5" : "ml-auto"} /> : null}
          </Link>
        );
      })}
    </div>
  );
}

function Sidebar({ nav, defaultCollapsed }: { nav: ReturnType<typeof useNav>; defaultCollapsed: boolean }) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${COLLAPSE_COOKIE}=${next ? "1" : "0"};path=/;max-age=31536000;samesite=lax`;
  };
  return (
    <aside className={cn("hidden shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-[width] duration-200 lg:block", collapsed ? "w-16" : "w-64")}>
      <div className="sticky top-0 flex h-dvh flex-col">
        <div className={cn("flex items-center border-b border-[var(--color-border)]", collapsed ? "flex-col gap-3 px-2 py-4" : "gap-3 px-5 py-6")}>
          <Link href="/quinielas" aria-label={BRAND.name} className={cn("flex items-center transition-opacity hover:opacity-80", !collapsed && "min-w-0 flex-1")}>
            {collapsed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/icon.png" alt="" className="size-10 rounded-lg object-contain" />
            ) : (
              <BrandSlot pool={nav.pool} className="h-11" />
            )}
          </Link>
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
            className="grid size-8 shrink-0 place-items-center rounded-md border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted-foreground)] transition hover:border-[var(--color-arena)]/40 hover:text-[var(--color-foreground)]"
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          </button>
        </div>
        <nav className={cn("flex-1 overflow-y-auto", collapsed ? "sidebar-scroll-hidden space-y-2 px-2 py-4" : "sidebar-scroll-hover space-y-7 px-3 py-5")}>
          <SideGroup title={nav.pool?.name ?? "Quiniela"} items={nav.poolItems} active={nav.active} collapsed={collapsed} />
          <SideGroup title={nav.pool?.competitionName ?? "Liga MX"} items={nav.general} active={nav.active} collapsed={collapsed} />
          <SideGroup title="Cuenta" items={nav.account} active={nav.active} collapsed={collapsed} />
        </nav>
        {!collapsed && <p className="border-t border-[var(--color-border)] px-5 py-4 text-[0.68rem] leading-snug text-[var(--color-muted-foreground)]">{BRAND.disclaimer}</p>}
      </div>
    </aside>
  );
}

function PoolSwitcher({ pools, pool }: { pools: ShellPool[]; pool: ShellPool | null }) {
  if (!pool) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger data-tutorial-id="league-switcher" className="group flex min-w-0 max-w-[60vw] items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm outline-none transition hover:border-[var(--color-arena)]/40 focus-visible:ring-2 focus-visible:ring-[var(--color-arena)] sm:max-w-xs">
        <span className="size-2 shrink-0 rounded-full bg-[var(--color-arena)] shadow-[var(--shadow-arena)]" />
        <span className="truncate font-semibold">{pool.name}</span>
        <ChevronDown className="size-4 shrink-0 text-[var(--color-muted-foreground)] transition group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel>Tus quinielas</DropdownMenuLabel>
        {pools.map((p) => (
          <DropdownMenuItem key={p.id} asChild>
            <Link href={`/quinielas/${p.id}`} className="flex items-center gap-2">
              <span className={cn("size-2 rounded-full", p.id === pool.id ? "bg-[var(--color-arena)]" : "bg-[var(--color-border)]")} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{p.name}</span>
                <span className="block truncate text-xs text-[var(--color-muted-foreground)]">{p.competitionName}</span>
              </span>
              <Badge n={p.pending} />
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/quinielas">
            <LayoutGrid className="size-4" /> Crear o unirme a otra
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu({ user }: { user: ShellUser }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className="group flex items-center gap-2 rounded-full p-1 outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--color-arena)]">
        <Avatar className="size-9 ring-2 ring-transparent transition group-hover:ring-[var(--color-arena)]/30">
          {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.nickname} /> : null}
          <AvatarFallback>{initials(user.nickname)}</AvatarFallback>
        </Avatar>
        <span className="hidden text-sm font-medium md:block">{user.nickname}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block text-sm font-medium normal-case tracking-normal text-[var(--color-foreground)]">{user.nickname}</span>
          <span className="block truncate text-xs font-normal normal-case tracking-normal text-[var(--color-muted-foreground)]">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/cuenta">
            <UserRound className="size-4" /> Mi cuenta
          </Link>
        </DropdownMenuItem>
        {user.isAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/admin/v2">
              <ShieldCheck className="size-4" /> Admin
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <form action="/logout" method="post" className="contents">
            <button type="submit" className="flex w-full items-center gap-2 text-[var(--color-danger)]">
              <LogOut className="size-4" /> Cerrar sesión
            </button>
          </form>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function BottomNav({ nav }: { nav: ReturnType<typeof useNav> }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [path]);
  const primary = nav.poolItems.length ? nav.poolItems.slice(0, 4) : nav.general.slice(0, 1);
  const rest = [...nav.poolItems.slice(4), ...(nav.poolItems.length ? nav.general : nav.general.slice(1)), ...nav.account];
  const cell = "relative flex flex-1 flex-col items-center gap-1 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em]";
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-surface)_92%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      {primary.map((item) => {
        const on = item.href === nav.active;
        return (
          <Link key={item.href} href={item.href} data-tutorial-id={item.label === "Pronosticar" ? "nav-pronosticar-mobile" : undefined} aria-current={on ? "page" : undefined} className={cn(cell, on ? "text-[var(--color-arena)]" : "text-[var(--color-muted-foreground)]")}>
            {on && <span aria-hidden className="absolute top-0 h-0.5 w-12 rounded-b bg-[var(--color-arena)]" />}
            <span className="relative">
              <item.icon className="size-5" />
              {item.badge ? <Badge n={item.badge} className="absolute -right-2.5 -top-1.5" /> : null}
            </span>
            {item.label}
          </Link>
        );
      })}
      <Sheet open={more} onOpenChange={setMore}>
        <SheetTrigger className={cn(cell, "text-[var(--color-muted-foreground)]")}>
          <LayoutGrid className="size-5" />
          Más
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-xl pb-[calc(env(safe-area-inset-bottom)+1rem)]">
          <SheetHeader>
            <SheetTitle>Navegación</SheetTitle>
            <SheetDescription>{nav.pool?.name ?? BRAND.name}</SheetDescription>
          </SheetHeader>
          <div className="grid grid-cols-2 gap-2 px-4">
            {rest.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-3 text-sm transition",
                  item.href === nav.active ? "border-[var(--color-arena)]/50 bg-[color-mix(in_oklch,var(--color-arena)_8%,transparent)] font-semibold" : "border-[var(--color-border)] hover:bg-[var(--color-surface-2)]",
                )}
              >
                <item.icon className="size-5 text-[var(--color-arena)]" />
                {item.label}
              </Link>
            ))}
            <form action="/logout" method="post" className="contents">
              <button type="submit" className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] px-3 py-3 text-sm text-[var(--color-danger)]">
                <LogOut className="size-5" /> Cerrar sesión
              </button>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}

export function V2Shell({
  pools,
  user,
  defaultCollapsed = false,
  children,
}: {
  pools: ShellPool[];
  user: ShellUser;
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}) {
  const nav = useNav(pools, user);
  return (
    <div className="flex min-h-dvh bg-[var(--color-bg)] text-[var(--color-foreground)]">
      <Sidebar nav={nav} defaultCollapsed={defaultCollapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-[var(--color-border)] bg-[color-mix(in_oklch,var(--color-bg)_88%,transparent)] px-4 backdrop-blur-md lg:h-16 lg:px-8">
          <Link href="/quinielas" className="shrink-0 lg:hidden" aria-label={BRAND.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.png" alt="" className="size-8 rounded-md object-contain" />
          </Link>
          <PoolSwitcher pools={pools} pool={nav.pool} />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </header>
        {nav.pool?.announcement && <LeagueAnnouncementBar leagueId={nav.pool.id} leagueName={nav.pool.name} message={nav.pool.announcement} />}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-8">{children}</main>
        <footer className="px-4 pb-24 text-center text-xs text-[var(--color-muted-foreground)] lg:hidden">{BRAND.disclaimer}</footer>
      </div>
      <BottomNav nav={nav} />
    </div>
  );
}
