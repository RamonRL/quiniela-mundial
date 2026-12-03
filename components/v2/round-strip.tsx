"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Tira horizontal de jornadas con la activa centrada (scroll-snap). */
export function RoundStrip({ rounds, active, base }: { rounds: { slug: string; name: string; done: boolean }[]; active: string; base: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [active]);
  return (
    <nav aria-label="Jornadas" data-tutorial-id="v2-rounds" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:-mx-0 lg:px-0">
      <ol className="flex snap-x gap-2 pb-1">
        {rounds.map((r) => {
          const on = r.slug === active;
          return (
            <li key={r.slug} className="snap-center">
              <Link
                ref={on ? ref : undefined}
                href={`${base}/${r.slug}`}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "block whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[0.62rem] uppercase tracking-[0.16em] transition",
                  on
                    ? "border-[var(--color-arena)] bg-[var(--color-arena)] text-white shadow-[var(--shadow-arena)]"
                    : r.done
                      ? "border-[var(--color-border)] text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]"
                      : "border-[var(--color-border-strong)] text-[var(--color-foreground)] hover:border-[var(--color-arena)]/50",
                )}
              >
                {r.name.replace(/^Jornada /, "J")}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
