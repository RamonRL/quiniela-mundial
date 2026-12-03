"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  ["/gestion", "Inicio"],
  ["/gestion/sync", "Sync y partidos"],
  ["/gestion/quinielas", "Quinielas"],
  ["/gestion/usuarios", "Usuarios"],
  ["/gestion/chat", "Chat"],
  ["/gestion/pagos", "Pagos y leads"],
  ["/gestion/novedades", "Novedades"],
  ["/gestion/competiciones", "Competiciones"],
  ["/gestion/sistema", "Sistema"],
] as const;

export function GestionTabs() {
  const path = usePathname();
  return (
    <nav className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {TABS.map(([href, label]) => {
        const on = href === "/gestion" ? path.endsWith("/gestion") : path.includes(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[0.6rem] uppercase tracking-[0.16em] transition",
              on ? "border-[var(--color-arena)] bg-[var(--color-arena)] text-white" : "border-[var(--color-border)] text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
