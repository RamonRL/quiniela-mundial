"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteAccountAction, type DeleteState } from "./actions";

export function DeleteAccount() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccountAction, {});
  return (
    <form action={action} className="grid gap-2">
      <p className="text-sm text-[var(--color-muted-foreground)]">
        Se borran tu perfil, tus pronósticos y tus puntos. Si administras quinielas, pasarán a otro miembro (o se borrarán si no queda
        nadie). No se puede deshacer.
      </p>
      <div className="flex gap-2">
        <Input name="confirm" placeholder="Escribe ELIMINAR" autoComplete="off" className="max-w-48" />
        <Button type="submit" variant="destructive" disabled={pending}>Eliminar mi cuenta</Button>
      </div>
      {state.error && <p className="text-sm text-[var(--color-danger)]">{state.error}</p>}
    </form>
  );
}
