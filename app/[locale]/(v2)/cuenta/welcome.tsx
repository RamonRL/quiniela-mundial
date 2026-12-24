"use client";

import { useActionState, useState } from "react";
import { Loader2 } from "lucide-react";
import { FocusFrame } from "@/components/v2/focus-frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { saveNicknameAction, type NicknameState } from "./actions";
import { AvatarPicker } from "./profile-widgets";

/** Primera pantalla de una cuenta nueva: apodo y foto, viendo ya cómo quedan en un ranking. */
export function Welcome({ avatarUrl }: { avatarUrl: string | null }) {
  const [name, setName] = useState("");
  const [state, action, pending] = useActionState<NicknameState, FormData>(saveNicknameAction, {});
  const ready = name.trim().length >= 2;
  const rows = [
    { pos: 1, name: "Lupita", pts: 31 },
    { pos: 2, name: name.trim() || "Tú", pts: 28, me: true },
    { pos: 3, name: "Memo", pts: 26 },
  ];
  return (
    <form action={action}>
      <FocusFrame
        footer={
          <Button type="submit" size="lg" disabled={!ready || pending}>
            {pending && <Loader2 className="animate-spin" />} Empezar
          </Button>
        }
      >
        <div className="grid gap-8">
          <div className="grid gap-2">
            <h1 className="text-balance font-display text-5xl">¿Cómo te dicen?</h1>
            <p className="text-[var(--color-muted-foreground)]">Así te verá tu grupo en el ranking.</p>
          </div>
          <div className="flex items-center gap-4">
            <AvatarPicker compact url={avatarUrl} name={name.trim() || "?"} />
            <div className="grid min-w-0 flex-1 gap-2">
              <Input
                name="nickname"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={24}
                required
                autoFocus
                autoComplete="nickname"
                enterKeyHint="go"
                aria-label="Tu apodo"
                aria-invalid={!!state.error || undefined}
                placeholder="Tu apodo"
                className="h-16 px-5 !text-2xl font-semibold"
              />
            </div>
          </div>
          {state.error && (
            <p role="alert" className="-mt-4 text-sm text-[var(--color-danger)]">
              {state.error}
            </p>
          )}
          <ol aria-hidden className="grid gap-1.5">
            {rows.map((r, i) => (
              <li
                key={r.pos}
                style={{ "--i": i } as React.CSSProperties}
                className={cn("stagger flex h-14 items-center gap-4 rounded-xl px-4", r.me ? "bg-[var(--color-foreground)] text-[var(--color-bg)]" : "bg-[var(--color-surface-2)] text-[var(--color-muted-foreground)]")}
              >
                <span className="w-5 font-display text-2xl tabular">{r.pos}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{r.name}</span>
                <span className="font-display text-2xl tabular">{r.pts}</span>
              </li>
            ))}
          </ol>
        </div>
      </FocusFrame>
    </form>
  );
}
