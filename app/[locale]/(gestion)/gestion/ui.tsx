import { cn } from "@/lib/utils";

export function Card({ title, children, className, action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("grid min-w-0 content-start gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3">
          {title && <h2 className="font-mono text-[0.62rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: "ok" | "warn" | "bad" }) {
  return (
    <div className="grid gap-0.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
      <span className="font-mono text-[0.55rem] uppercase tracking-[0.22em] text-[var(--color-muted-foreground)]">{label}</span>
      <span
        className={cn(
          "font-display text-3xl tabular",
          tone === "ok" && "text-[var(--color-pitch)]",
          tone === "warn" && "text-[var(--color-accent)]",
          tone === "bad" && "text-[var(--color-danger)]",
        )}
      >
        {value}
      </span>
      {sub && <span className="text-xs text-[var(--color-muted-foreground)]">{sub}</span>}
    </div>
  );
}

export function ago(d: Date | string | null | undefined) {
  if (!d) return "nunca";
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return `hace ${s} s`;
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return `hace ${Math.round(s / 86400)} d`;
}

export const btn = "rounded-md border border-[var(--color-border-strong)] px-3 py-1.5 text-xs font-medium transition hover:border-[var(--color-arena)]/60";
export const btnPrimary = "rounded-md bg-[var(--color-arena)] px-3 py-1.5 text-xs font-semibold text-white";
export const btnDanger = "rounded-md border border-[var(--color-danger)]/60 px-3 py-1.5 text-xs font-medium text-[var(--color-danger)]";
export const input = "h-9 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-2 text-sm";
