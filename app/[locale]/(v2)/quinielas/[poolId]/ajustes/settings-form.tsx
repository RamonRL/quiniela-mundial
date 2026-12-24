"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SettingsState } from "./actions";

/**
 * Formulario de ajustes. `autoSubmit`: guarda al cambiar, sin botón.
 * `confirm`: el botón pide un segundo toque antes de algo que no se deshace.
 */
export function SettingsForm({
  action,
  poolId,
  submit,
  variant = "default",
  autoSubmit = false,
  confirm,
  className,
  children,
}: {
  action: (s: SettingsState, f: FormData) => Promise<SettingsState>;
  poolId: number;
  submit: string;
  variant?: "default" | "secondary" | "ghost";
  autoSubmit?: boolean;
  confirm?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (state.ok) toast.success("Guardado");
    if (state.error) toast.error(state.error);
  }, [state]);
  useEffect(() => {
    if (!asking) return;
    const t = setTimeout(() => setAsking(false), 4_000);
    return () => clearTimeout(t);
  }, [asking]);

  return (
    <form action={formAction} onChange={autoSubmit ? (e) => e.currentTarget.requestSubmit() : undefined} aria-busy={pending} className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}>
      <input type="hidden" name="poolId" value={poolId} />
      {children}
      {!autoSubmit && (
        <Button
          type={confirm && !asking ? "button" : "submit"}
          key={asking ? "sí" : "no"}
          variant={asking ? "destructive" : variant}
          disabled={pending}
          onClick={confirm && !asking ? () => setAsking(true) : undefined}
        >
          {pending && <Loader2 className="animate-spin" />}
          {asking ? confirm : submit}
        </Button>
      )}
    </form>
  );
}
