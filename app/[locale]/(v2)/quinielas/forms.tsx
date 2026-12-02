"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPoolAction, joinPoolAction, type ActionState } from "./actions";

const initial: ActionState = {};

function ErrorText({ state }: { state: ActionState }) {
  return state.error ? <p className="text-sm text-[var(--color-danger)]">{state.error}</p> : null;
}

export function JoinForm({ defaultCode = "" }: { defaultCode?: string }) {
  const [state, action, pending] = useActionState(joinPoolAction, initial);
  return (
    <form action={action} className="flex flex-col gap-2 sm:flex-row">
      <Input name="code" defaultValue={defaultCode} placeholder="Código (p. ej. 7C4PUE)" autoCapitalize="characters" maxLength={40} required className="sm:max-w-56 uppercase" />
      <Button type="submit" variant="outline" disabled={pending}>Unirme</Button>
      <ErrorText state={state} />
    </form>
  );
}

export function CreateForm({ seasons }: { seasons: { id: number; name: string; competitionName: string }[] }) {
  const [state, action, pending] = useActionState(createPoolAction, initial);
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="name">Nombre</Label>
        <Input id="name" name="name" placeholder="Quiniela de la oficina" minLength={3} maxLength={60} required />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="seasonId">Torneo</Label>
        <select id="seasonId" name="seasonId" className="h-10 rounded-md border border-[var(--color-border-strong)] bg-transparent px-3 text-sm">
          {seasons.map((s) => (
            <option key={s.id} value={s.id}>{s.competitionName} · {s.name}</option>
          ))}
        </select>
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Modo de juego</legend>
        <label className="flex items-start gap-2 text-sm">
          <input type="radio" name="mode" value="marcador" defaultChecked className="mt-1" />
          <span><b>Marcador</b> — pronostica el resultado exacto (5 pts exacto, 3, 2 o 1 si te acercas).</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="radio" name="mode" value="solo_ganador" className="mt-1" />
          <span><b>Solo ganador</b> — local, empate o visitante (1 pt por acierto).</span>
        </label>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Cierre de pronósticos</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="deadlineMode" value="per_match" defaultChecked /> Hasta el inicio de cada partido
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="deadlineMode" value="per_round" /> Hasta el primer partido de la jornada
        </label>
      </fieldset>
      <ErrorText state={state} />
      <Button type="submit" disabled={pending || seasons.length === 0}>Crear quiniela</Button>
    </form>
  );
}
