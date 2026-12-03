"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo } from "react";
import { BookOpen } from "lucide-react";
import { TutorialAutoStart } from "@/components/tutorial/auto-start";
import { TUTORIAL_REPLAY_KEY } from "@/components/tutorial/replay-button";
import { TutorialProvider } from "@/components/tutorial/tutorial-provider";
import { Button } from "@/components/ui/button";
import type { TutorialStep } from "@/lib/tutorial/steps";

/** Pasos del tour de QuiniFut (textos en messages/es.json → "tutorial.v2*"). */
function v2Steps(poolId: number, mode: string): TutorialStep[] {
  return [
    { id: "welcome", kind: "centered", titleKey: "v2WelcomeTitle", bodyKey: "v2WelcomeBody" },
    { id: "hero", kind: "spotlight", titleKey: "v2HeroTitle", bodyKey: "v2HeroBody", anchor: { desktop: '[data-tutorial-id="v2-hero"]' } },
    { id: "switcher", kind: "spotlight", titleKey: "switcherTitle", bodyKey: "v2SwitcherBody", anchor: { desktop: '[data-tutorial-id="league-switcher"]' } },
    {
      id: "nav",
      kind: "spotlight",
      titleKey: "v2NavTitle",
      bodyKey: mode === "solo_ganador" ? "v2NavBodySoloGanador" : "v2NavBodyMarcador",
      anchor: { desktop: '[data-tutorial-id="nav-pronosticar"]', mobile: '[data-tutorial-id="nav-pronosticar-mobile"]' },
      navigateTo: `/quinielas/${poolId}/jornada`,
      nextLabelKey: "v2NavNext",
      mobileCardPosition: "top",
    },
    { id: "picks", kind: "spotlight", titleKey: "v2PicksTitle", bodyKey: "v2PicksBody", anchor: { desktop: '[data-tutorial-id="v2-picks"]' } },
    { id: "rounds", kind: "spotlight", titleKey: "v2RoundsTitle", bodyKey: "v2RoundsBody", anchor: { desktop: '[data-tutorial-id="v2-rounds"]' }, mobileCardPosition: "bottom" },
    { id: "install", kind: "centered", titleKey: "installTitle", bodyKey: "installBody", slot: "install" },
    { id: "finish", kind: "centered", titleKey: "v2FinishTitle", bodyKey: "v2FinishBody", cta: { labelKey: "v2FinishCta", href: `/quinielas/${poolId}/jornada` }, fanfare: true },
  ];
}

// El tour de la v1 no cuenta: quien lo vio antes del lanzamiento de QuiniFut lo verá una vez.
const V2_LAUNCH = Date.parse("2026-12-01T00:00:00Z");

export function TutorialHost({
  pools,
  completedAt,
  children,
}: {
  pools: { id: number; mode: string }[];
  completedAt: string | null;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const id = Number(path.match(/\/quinielas\/(\d+)/)?.[1]);
  const pool = pools.find((p) => p.id === id) ?? pools[0];
  const steps = useMemo(() => (pool ? v2Steps(pool.id, pool.mode) : undefined), [pool]);
  const onPoolHome = /\/quinielas\/\d+$/.test(path);
  const firstSeen = !completedAt || Date.parse(completedAt) < V2_LAUNCH;
  if (!pool) return <>{children}</>;
  return (
    <TutorialProvider steps={steps}>
      {children}
      {onPoolHome && <TutorialAutoStart firstSeen={firstSeen} holdForWelcome={/bienvenida=/.test(typeof window === "undefined" ? "" : window.location.search)} />}
    </TutorialProvider>
  );
}

/** "Ver el tutorial otra vez": arranca el tour en la portada de la quiniela. */
export function TutorialReplay({ poolId }: { poolId: number }) {
  const router = useRouter();
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => {
        window.sessionStorage.setItem(TUTORIAL_REPLAY_KEY, "1");
        router.push(`/quinielas/${poolId}`);
      }}
    >
      <BookOpen className="size-4" /> Ver el tutorial otra vez
    </Button>
  );
}
