"use client";

import { Check, CloudOff, Loader2, Lock } from "lucide-react";
import type { PickStatus } from "@/lib/v2/pick-queue";
import { cn } from "@/lib/utils";

const META = { saving: [Loader2, "Guardando"], saved: [Check, "Guardado"], retry: [CloudOff, "Sin conexión, reintentando"], closed: [Lock, "Cerrado"] } as const;

/** Aviso discreto de guardado: nunca tapa ni bloquea. */
export function SaveStatus({ status, className }: { status: PickStatus | null; className?: string }) {
  if (!status) return null;
  const [Icon, text] = META[status];
  return (
    <span role="status" className={cn("flex items-center gap-1.5 whitespace-nowrap text-sm", status === "retry" ? "text-[var(--color-warning)]" : "text-[var(--color-muted-foreground)]", className)}>
      <Icon key={status} className={cn("size-4", status === "saving" ? "animate-spin" : "pop", status === "saved" && "text-[var(--color-success)]")} />
      {text}
    </span>
  );
}
