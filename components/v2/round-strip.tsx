"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Tira de jornadas con la activa centrada. */
export function RoundStrip({ rounds, active, base }: { rounds: { slug: string; name: string; done: boolean }[]; active: string; base: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [active]);
  return (
    <nav aria-label="Jornadas" className="no-scrollbar -mx-4 overflow-x-auto overscroll-x-contain px-4 lg:mx-0 lg:px-0">
      <ol className="flex snap-x gap-1">
        {rounds.map((r) => {
          const on = r.slug === active;
          const n = r.name.match(/^Jornada (\d+)/)?.[1];
          return (
            <li key={r.slug} className="snap-center">
              <Link
                ref={on ? ref : undefined}
                href={`${base}/${r.slug}`}
                aria-label={r.name}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "press grid h-11 min-w-11 place-items-center whitespace-nowrap rounded-xl px-3 font-display text-xl",
                  on ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : r.done ? "text-[var(--color-muted-foreground)]/60 hover:text-[var(--color-foreground)]" : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-foreground)]",
                )}
              >
                {n ?? r.name}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
