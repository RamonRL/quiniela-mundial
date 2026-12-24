"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookOpen, X } from "lucide-react";
import { Mascot } from "@/components/v2/mascot";
import { Button } from "@/components/ui/button";
import { markTutorialCompleted } from "@/lib/tutorial/actions";
import { shouldAutoStart, tutorialSteps, type TutorialStep } from "@/lib/tutorial/steps";
import { cn } from "@/lib/utils";

const SEEN_KEY = "qf:tour-visto";
const REPLAY_EVENT = "qf:tour";

/**
 * Tour de bienvenida. Vive en el layout: sobrevive a la navegación, y por eso
 * puede recordar que ya arrancó. Se da por visto AL EMPEZAR (BD + dispositivo),
 * no al terminar: cerrarlo, recargar o cambiar de pantalla nunca lo repite.
 */
export function Tutorial({ pools, completedAt }: { pools: { id: number; mode: string }[]; completedAt: string | null }) {
  const path = usePathname();
  const router = useRouter();
  const started = useRef(false);
  const [steps, setSteps] = useState<TutorialStep[] | null>(null);
  const [at, setAt] = useState(0);
  const pool = pools.find((p) => p.id === Number(path.match(/\/quinielas\/(\d+)/)?.[1])) ?? pools[0];

  const start = useCallback(() => {
    if (!pool) return;
    started.current = true;
    localStorage.setItem(SEEN_KEY, "1");
    void markTutorialCompleted().catch(() => {});
    setAt(0);
    setSteps(tutorialSteps(pool.id, pool.mode));
  }, [pool]);

  useEffect(() => {
    if (!pool || !shouldAutoStart({ path, seenAt: completedAt, seenHere: localStorage.getItem(SEEN_KEY) === "1", startedNow: started.current })) return;
    const t = setTimeout(start, 900);
    return () => clearTimeout(t);
  }, [path, completedAt, pool, start]);

  // "Ver el tutorial otra vez" (Mi cuenta): navega a la portada y arranca.
  useEffect(() => {
    if (!pool) return;
    let t: ReturnType<typeof setTimeout>;
    const on = () => {
      router.push(`/quinielas/${pool.id}`);
      t = setTimeout(start, 900);
    };
    window.addEventListener(REPLAY_EVENT, on);
    return () => {
      window.removeEventListener(REPLAY_EVENT, on);
      clearTimeout(t);
    };
  }, [pool, router, start]);

  const step = steps?.[at];
  if (!steps || !step) return null;
  const next = () => {
    if (at + 1 >= steps.length) return setSteps(null);
    if (step.goTo) router.push(step.goTo);
    setAt(at + 1);
  };
  return <Stop key={at} step={step} at={at} total={steps.length} onNext={next} onClose={() => setSteps(null)} />;
}

type Box = { top: number; left: number; width: number; height: number };

function Stop({ step, at, total, onNext, onClose }: { step: TutorialStep; at: number; total: number; onNext: () => void; onClose: () => void }) {
  const [box, setBox] = useState<Box | null>(null);
  const btn = useRef<HTMLButtonElement>(null);

  // Espera a que el elemento exista (el paso anterior pudo navegar) y lo sigue.
  useEffect(() => {
    const sel = step.anchor && (matchMedia("(max-width: 1023px)").matches && step.anchor.mobile ? step.anchor.mobile : step.anchor.desktop);
    if (!sel) return;
    let el: HTMLElement | undefined;
    let tries = 0;
    const measure = () => {
      if (!el?.isConnected) return;
      const r = el.getBoundingClientRect();
      setBox({ top: r.top - 6, left: r.left - 6, width: r.width + 12, height: Math.min(r.height, innerHeight * 0.55) + 12 });
    };
    const find = setInterval(() => {
      el = [...document.querySelectorAll<HTMLElement>(sel)].find((x) => x.offsetWidth > 0);
      if (el) {
        clearInterval(find);
        if (getComputedStyle(el.closest("nav") ?? el).position !== "fixed") el.scrollIntoView({ block: el.offsetHeight > innerHeight * 0.5 ? "start" : "center" });
        measure();
      } else if (++tries > 40) clearInterval(find);
    }, 80);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      clearInterval(find);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);

  // La tarjeta va en la mitad contraria al elemento iluminado.
  const onTop = !!box && box.top + box.height / 2 > innerHeight * 0.5;
  return (
    <div className="fixed inset-0 z-[120] touch-none" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {box ? (
        <div aria-hidden className="absolute rounded-2xl outline outline-2 outline-[var(--color-arena)] transition-[top,left,width,height] duration-300 ease-snap" style={{ ...box, boxShadow: "0 0 0 200vmax rgb(5 7 12 / 0.78)" }} />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-[rgb(5_7_12/0.78)]" />
      )}
      <div
        className={cn(
          "pop absolute inset-x-3 mx-auto flex max-w-md items-end gap-3 rounded-3xl bg-[var(--color-surface-3)] p-4 pr-5 shadow-[var(--shadow-elev-2)]",
          onTop ? "top-[calc(env(safe-area-inset-top)+0.75rem)]" : "bottom-[calc(env(safe-area-inset-bottom)+0.75rem)]",
        )}
      >
        <Mascot className="-mb-4 h-32 shrink-0" />
        <div className="grid min-w-0 flex-1 gap-2 pb-1">
          <p className="text-xs tabular text-[var(--color-muted-foreground)]">
            {at + 1} de {total}
          </p>
          <h2 id="tour-title" className="pr-6 font-display text-2xl">
            {step.title}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--color-muted-foreground)]">{step.body}</p>
          <Button ref={btn} type="button" className="mt-1 w-full" onClick={onNext}>
            {step.next}
          </Button>
        </div>
        <button type="button" onClick={onClose} aria-label="Saltar el tutorial" className="press absolute right-2 top-2 grid size-10 place-items-center rounded-full text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
          <X className="size-5" />
        </button>
      </div>
    </div>
  );
}

/** "Ver el tutorial otra vez". */
export function TutorialReplay() {
  return (
    <Button type="button" variant="outline" onClick={() => window.dispatchEvent(new Event(REPLAY_EVENT))}>
      <BookOpen className="size-4" /> Ver el tutorial otra vez
    </Button>
  );
}
