"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CalendarCheck, Check, Loader2, Timer } from "lucide-react";
import { TutorialConfetti } from "@/components/tutorial/confetti";
import { FocusFrame } from "@/components/v2/focus-frame";
import { InviteBox } from "@/components/v2/invite-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { scorePick, type Mode, type Pick } from "@/lib/scoring/quiniela";
import { cn } from "@/lib/utils";
import { createPoolAction } from "../actions";

type Season = { id: number; name: string; competitionName: string };
const IDEAS = ["La oficina", "La familia", "Los cuates", "La cascarita"];

export function CreateFlow({ seasons }: { seasons: Season[] }) {
  const router = useRouter();
  const steps = ["name", ...(seasons.length > 1 ? ["season"] : []), "mode", "deadline"] as const;
  const [at, setAt] = useState(0);
  const [dir, setDir] = useState("step-next");
  const [name, setName] = useState("");
  const [seasonId, setSeasonId] = useState(seasons[0]?.id);
  const [mode, setMode] = useState<Mode>("marcador");
  const [deadlineMode, setDeadline] = useState<"per_match" | "per_round">("per_match");
  const [error, setError] = useState<string>();
  const [created, setCreated] = useState<{ poolId: number; code: string }>();
  const [party, setParty] = useState(true);
  const [pending, start] = useTransition();
  const step = steps[at];
  const ready = name.trim().length >= 3;

  const go = (to: number) => {
    setDir(to > at ? "step-next" : "step-prev");
    setAt(to);
  };
  const next = () => {
    setError(undefined);
    if (at < steps.length - 1) return go(at + 1);
    start(async () => {
      const r = await createPoolAction({ name, seasonId: seasonId!, mode, deadlineMode }).catch(() => ({ error: "No se pudo crear. Revisa tu conexión e inténtalo de nuevo." }));
      if ("poolId" in r) return setCreated(r);
      setError(r.error);
      if ("field" in r && r.field === "name") go(0);
    });
  };

  if (!seasons.length)
    return (
      <FocusFrame closeHref="/quinielas">
        <h1 className="font-display text-5xl">Entre torneos</h1>
        <p className="mt-3 text-[var(--color-muted-foreground)]">Ahora mismo no hay ningún torneo abierto. En cuanto se publique el siguiente calendario podrás crear tu quiniela.</p>
      </FocusFrame>
    );

  if (created)
    return (
      <FocusFrame
        footer={
          <Button size="lg" variant="outline" onClick={() => router.push(`/quinielas/${created.poolId}`)}>
            Ir a mi quiniela
          </Button>
        }
      >
        {party && <TutorialConfetti onDone={() => setParty(false)} />}
        <div className="pop grid gap-2 text-center">
          <h1 className="text-balance font-display text-5xl">{name.trim()} ya existe</h1>
          <p className="text-[var(--color-muted-foreground)]">Ahora falta la gente. Pásales el código o el enlace.</p>
        </div>
        <InviteBox code={created.code} className="mt-8" />
      </FocusFrame>
    );

  return (
    <FocusFrame
      step={at + 1}
      total={steps.length}
      onBack={at > 0 ? () => go(at - 1) : undefined}
      closeHref="/quinielas"
      footer={
        <Button size="lg" onClick={next} disabled={!ready || pending}>
          {pending && <Loader2 className="animate-spin" />}
          {at < steps.length - 1 ? "Continuar" : pending ? "Creando" : "Crear quiniela"}
        </Button>
      }
    >
      <div key={step} className={cn("grid gap-7", dir)}>
        {step === "name" && (
          <form
            className="grid gap-7"
            onSubmit={(e) => {
              e.preventDefault();
              if (ready) next();
            }}
          >
            <Heading title="¿Cómo se llama tu quiniela?">Es lo primero que verá tu grupo.</Heading>
            <div className="grid gap-3">
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus aria-label="Nombre de la quiniela" enterKeyHint="next" placeholder="Los del jueves" className="h-16 px-5 !text-2xl font-semibold" />
              <div className="flex flex-wrap gap-2">
                {IDEAS.map((i) => (
                  <button key={i} type="button" onClick={() => setName(i)} className="press h-10 rounded-full bg-[var(--color-surface-2)] px-4 text-sm hover:bg-[var(--color-surface-3)]">
                    {i}
                  </button>
                ))}
              </div>
              {error && <p role="alert" className="text-sm text-[var(--color-danger)]">{error}</p>}
            </div>
          </form>
        )}
        {step === "season" && (
          <>
            <Heading title="¿Qué torneo juegan?" />
            <div className="grid gap-3" role="radiogroup" aria-label="Torneo">
              {seasons.map((s) => (
                <Choice key={s.id} on={seasonId === s.id} onPick={() => setSeasonId(s.id)} title={s.competitionName}>
                  <p className="text-sm text-[var(--color-muted-foreground)]">{s.name}</p>
                </Choice>
              ))}
            </div>
          </>
        )}
        {step === "mode" && (
          <>
            <Heading title="¿Cómo se juega?">Ejemplo con un partido que termina 2-1.</Heading>
            <div className="grid gap-3" role="radiogroup" aria-label="Modo de juego">
              <Choice on={mode === "marcador"} onPick={() => setMode("marcador")} title="Marcador">
                <p className="text-sm text-[var(--color-muted-foreground)]">Pronostican los goles. Hay puntos aunque no lo claves.</p>
                <Examples mode="marcador" picks={[[{ home: 2, away: 1 }, "2-1"], [{ home: 2, away: 0 }, "2-0"], [{ home: 3, away: 0 }, "3-0"], [{ home: 1, away: 1 }, "1-1"]]} />
              </Choice>
              <Choice on={mode === "solo_ganador"} onPick={() => setMode("solo_ganador")} title="Solo ganador">
                <p className="text-sm text-[var(--color-muted-foreground)]">Local, empate o visita. Rápido y para todos.</p>
                <Examples mode="solo_ganador" picks={[[{ outcome: "H" }, "Local"], [{ outcome: "D" }, "Empate"], [{ outcome: "A" }, "Visita"]]} />
              </Choice>
            </div>
          </>
        )}
        {step === "deadline" && (
          <>
            <Heading title="¿Hasta cuándo se puede cambiar?">Al cerrar, todos ven lo que puso el resto.</Heading>
            <div className="grid gap-3" role="radiogroup" aria-label="Cierre de pronósticos">
              <Choice on={deadlineMode === "per_match"} onPick={() => setDeadline("per_match")} title="Partido a partido" icon={<Timer className="size-6" />}>
                <p className="text-sm text-[var(--color-muted-foreground)]">Cada partido cierra cuando empieza. Lo más cómodo si alguien llega tarde.</p>
              </Choice>
              <Choice on={deadlineMode === "per_round"} onPick={() => setDeadline("per_round")} title="Toda la jornada" icon={<CalendarCheck className="size-6" />}>
                <p className="text-sm text-[var(--color-muted-foreground)]">Todo cierra con el primer partido. Nadie juega con ventaja.</p>
              </Choice>
            </div>
            {error && <p role="alert" className="text-sm text-[var(--color-danger)]">{error}</p>}
          </>
        )}
      </div>
    </FocusFrame>
  );
}

function Heading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <h1 className="text-balance font-display text-5xl">{title}</h1>
      {children && <p className="text-[var(--color-muted-foreground)]">{children}</p>}
    </div>
  );
}

function Choice({ on, onPick, title, icon, children }: { on: boolean; onPick: () => void; title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onPick}
      className={cn("press grid gap-2 rounded-2xl border-2 p-5 text-left", on ? "border-[var(--color-arena)] bg-[var(--color-surface-3)]" : "border-transparent bg-[var(--color-surface-2)] hover:bg-[var(--color-surface-3)]")}
    >
      <span className="flex items-center gap-3 font-display text-2xl">
        {icon}
        {title}
        <span className={cn("ml-auto grid size-7 place-items-center rounded-full transition-colors", on ? "bg-[var(--color-brand)] text-white" : "bg-[var(--color-foreground)]/10")}>{on && <Check className="pop size-4" strokeWidth={3} />}</span>
      </span>
      {children}
    </button>
  );
}

/** Los puntos salen del mismo motor que puntúa los partidos: el ejemplo no puede mentir. */
function Examples({ mode, picks }: { mode: Mode; picks: [Pick, string][] }) {
  return (
    <span className="mt-1 flex gap-2">
      {picks.map(([p, label]) => {
        const pts = scorePick(mode, p, { home: 2, away: 1 })?.points ?? 0;
        return (
          <span key={label} className="grid flex-1 justify-items-center rounded-xl bg-[var(--color-bg)]/60 py-2">
            <span className="text-sm text-[var(--color-muted-foreground)]">{label}</span>
            <span className={cn("font-display text-2xl tabular", pts ? "text-[var(--color-foreground)]" : "text-[var(--color-muted-foreground)]")}>+{pts}</span>
          </span>
        );
      })}
    </span>
  );
}
