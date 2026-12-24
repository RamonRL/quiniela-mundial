import { Megaphone, X } from "lucide-react";

/** Aviso fijado por quien administra la quiniela. También es la vista previa del editor (sin `onDismiss`). */
export function AnnouncementBanner({ leagueName, message, label, onDismiss, dismissLabel }: { leagueName: string; message: string; label: string; onDismiss?: () => void; dismissLabel?: string }) {
  return (
    <div role="note" aria-label={`${label}: ${leagueName}`} className="bg-[var(--color-foreground)] text-[var(--color-bg)]">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-2 lg:px-8">
        <Megaphone className="size-5 shrink-0" />
        <p className="min-w-0 flex-1 whitespace-pre-line text-pretty py-1.5 text-sm font-medium">{message}</p>
        {onDismiss && (
          <button type="button" onClick={onDismiss} aria-label={dismissLabel ?? "Cerrar"} className="press -mr-2 grid size-11 shrink-0 place-items-center rounded-full">
            <X className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}
