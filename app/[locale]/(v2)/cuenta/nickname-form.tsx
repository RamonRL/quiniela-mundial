"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveNicknameAction, type NicknameState } from "./actions";

export function NicknameForm({ current }: { current: string | null }) {
  const [name, setName] = useState(current ?? "");
  const [state, action, pending] = useActionState<NicknameState, FormData>(saveNicknameAction, {});
  useEffect(() => {
    if (state.ok) toast.success("Apodo guardado");
  }, [state]);
  return (
    <form action={action} className="grid gap-2">
      <div className="flex gap-2">
        <Input name="nickname" value={name} onChange={(e) => setName(e.target.value)} aria-label="Tu apodo" aria-invalid={!!state.error || undefined} minLength={2} maxLength={24} required autoComplete="nickname" enterKeyHint="done" className="h-14 min-w-0 text-xl! font-semibold" />
        <Button type="submit" size="lg" className="h-14" disabled={pending || name.trim() === (current ?? "") || name.trim().length < 2}>
          {pending && <Loader2 className="animate-spin" />} Guardar
        </Button>
      </div>
      {state.error && <p role="alert" className="text-sm text-[var(--color-danger)]">{state.error}</p>}
    </form>
  );
}
