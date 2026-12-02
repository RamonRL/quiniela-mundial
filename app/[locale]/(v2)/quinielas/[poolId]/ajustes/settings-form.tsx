"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import type { SettingsState } from "./actions";

/** Formulario genérico de ajustes: pinta los campos, el botón y el resultado. */
export function SettingsForm({
  action,
  poolId,
  submit,
  variant = "default",
  inline = false,
  children,
}: {
  action: (s: SettingsState, f: FormData) => Promise<SettingsState>;
  poolId: number;
  submit: string;
  variant?: "default" | "outline" | "destructive";
  inline?: boolean;
  children?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={inline ? "flex flex-wrap items-center gap-2" : "grid gap-2"}>
      <input type="hidden" name="poolId" value={poolId} />
      {children}
      <Button type="submit" size="sm" variant={variant} disabled={pending} className={inline ? "" : "justify-self-start"}>
        {submit}
      </Button>
      {state.error && <p className="w-full text-sm text-[var(--color-danger)]">{state.error}</p>}
      {state.ok && !inline && <p className="text-sm text-[var(--color-muted-foreground)]">Guardado.</p>}
    </form>
  );
}
