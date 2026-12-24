import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bloque con título grande y, si hay más que ver, su enlace a la derecha. */
export function Section({ title, href, more = "Ver todo", children, className, id }: { title: string; href?: string; more?: string; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("grid min-w-0 content-start gap-3", id && "scroll-mt-20", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-3xl">{title}</h2>
        {href && (
          <Link href={href} className="press -mr-2 flex h-11 shrink-0 items-center whitespace-nowrap gap-0.5 px-2 text-sm font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
            {more} <ChevronRight className="size-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
