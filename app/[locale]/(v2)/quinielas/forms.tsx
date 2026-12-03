"use client";

import { useActionState } from "react";
import { CalendarClock, Clock, Goal, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { createPoolAction, joinPoolAction, type ActionState } from "./actions";

const initial: ActionState = {};

function ErrorText({ state }: { state: ActionState }) {
  return state.error ? <p className="text-sm text-[var(--color-danger)]">{state.error}</p> : null;
}

export function JoinForm({ defaultCode = "" }: { defaultCode?: string }) {
  const [state, action, pending] = useActionState(joinPoolAction, initial);
  return (
    <form action={action} className="grid gap-3">
      <Input
        name="code"
        defaultValue={defaultCode}
        placeholder="7C4PUE"
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={40}
        required
        className="h-14 text-center font-mono text-2xl uppercase tracking-[0.4em]"
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Entrando…" : "Unirme"}
      </Button>
      <ErrorText state={state} />
    </form>
  );
}

/** Opción en forma de tarjeta (radio nativo, accesible con teclado). */
function Tile({ name, value, defaultChecked, icon, title, children }: { name: string; value: string; defaultChecked?: boolean; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <label
      className={cn(
        "group relative flex cursor-pointer gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-2)]/40 p-3 transition",
        "hover:border-[var(--color-arena)]/50 has-[:checked]:border-[var(--color-arena)] has-[:checked]:bg-[color-mix(in_oklch,var(--color-arena)_8%,transparent)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--color-arena)]",
      )}
    >
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="sr-only" />
      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--color-border)] text-[var(--color-muted-foreground)] transition group-has-[:checked]:border-[var(--color-arena)] group-has-[:checked]:text-[var(--color-arena)]">
        {icon}
      </span>
      <span className="grid gap-0.5">
        <span className="font-display text-lg leading-tight tracking-tight">{title}</span>
        <span className="text-xs text-[var(--color-muted-foreground)]">{children}</span>
      </span>
    </label>
  );
}

export function CreateForm({ seasons }: { seasons: { id: number; name: string; competitionName: string }[] }) {
  const [state, action, pending] = useActionState(createPoolAction, initial);
  return (
    <form action={action} className="grid gap-5">
      <div className="grid gap-1.5">
        <Label htmlFor="name">Nombre</Label>
        <Input id="name" name="name" placeholder="Quiniela de la oficina" minLength={3} maxLength={60} required className="h-12 text-base" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="seasonId">Torneo</Label>
        <select id="seasonId" name="seasonId" className="h-12 w-full min-w-0 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 text-base">
          {seasons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.competitionName} · {s.name}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">Modo de juego</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <Tile name="mode" value="marcador" defaultChecked icon={<Goal className="size-4" />} title="Marcador">
            Pronostica el resultado: 5 pts exacto, 3, 2 o 1 si te acercas.
          </Tile>
          <Tile name="mode" value="solo_ganador" icon={<ListChecks className="size-4" />} title="Solo ganador">
            Local, empate o visita: 1 pt por acierto.
          </Tile>
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-1.5 font-mono text-[0.6rem] uppercase tracking-[0.28em] text-[var(--color-muted-foreground)]">Cierre de pronósticos</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <Tile name="deadlineMode" value="per_match" defaultChecked icon={<Clock className="size-4" />} title="Por partido">
            Cada partido se cierra al empezar.
          </Tile>
          <Tile name="deadlineMode" value="per_round" icon={<CalendarClock className="size-4" />} title="Por jornada">
            Todo se cierra con el primer partido.
          </Tile>
        </div>
      </fieldset>
      <ErrorText state={state} />
      <Button type="submit" size="lg" disabled={pending || seasons.length === 0}>
        {pending ? "Creando…" : "Crear quiniela"}
      </Button>
    </form>
  );
}
