import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marco de las pantallas de un solo asunto: volver, avance y el botón siempre al alcance del pulgar. */
export function FocusFrame({ step, total, onBack, closeHref, footer, children }: { step?: number; total?: number; onBack?: () => void; closeHref?: string; footer?: React.ReactNode; children: React.ReactNode }) {
  const icon = "press grid size-11 place-items-center rounded-full text-[var(--color-muted-foreground)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-foreground)]";
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5">
      <header className="grid h-[calc(4rem+env(safe-area-inset-top))] grid-cols-[2.75rem_1fr_2.75rem] items-center gap-4 pt-[env(safe-area-inset-top)]">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Atrás" className={cn(icon, "-ml-2")}>
            <ArrowLeft className="size-6" />
          </button>
        ) : (
          <span />
        )}
        {step && total ? (
          <div className="flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label={`Paso ${step} de ${total}`}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-3)]">
                <span className={cn("block h-full origin-left rounded-full bg-[var(--color-arena)] transition-transform duration-500 ease-snap", i < step ? "scale-x-100" : "scale-x-0")} />
              </span>
            ))}
          </div>
        ) : (
          <span />
        )}
        {closeHref ? (
          <Link href={closeHref} aria-label="Cerrar" className={icon}>
            <X className="size-6" />
          </Link>
        ) : (
          <span />
        )}
      </header>
      <div className="flex flex-1 flex-col justify-center py-6">{children}</div>
      {footer && <footer className="sticky bottom-0 grid gap-2 bg-[var(--color-bg)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3">{footer}</footer>}
    </div>
  );
}
