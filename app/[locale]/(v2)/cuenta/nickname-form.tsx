"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveNicknameAction, type NicknameState } from "./actions";

export function NicknameForm({ current }: { current: string | null }) {
  const [state, action, pending] = useActionState<NicknameState, FormData>(saveNicknameAction, {});
  return (
    <form action={action} className="grid gap-2">
      <div className="flex gap-2">
        <Input name="nickname" defaultValue={current ?? ""} placeholder="Tu apodo en el ranking" minLength={2} maxLength={24} required autoFocus={!current} />
        <Button type="submit" disabled={pending}>Guardar</Button>
      </div>
      {state.error && <p className="text-sm text-[var(--color-danger)]">{state.error}</p>}
      {state.ok && <p className="text-sm text-[var(--color-muted-foreground)]">Guardado.</p>}
    </form>
  );
}
