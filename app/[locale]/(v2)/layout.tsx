import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth/guards";
import { Mascot } from "@/components/v2/mascot";
import { V2Shell, Wordmark } from "@/components/v2/shell";
import { TutorialHost } from "@/components/v2/tutorial-host";
import { BRAND } from "@/lib/brand";
import { myPools } from "@/lib/v2/pools";
import { NicknameForm } from "./cuenta/nickname-form";

/**
 * Shell de QuiniFut v2. Si el usuario no tiene apodo (cuenta nueva, también
 * quien llega por un enlace de invitación), se pide antes de mostrar nada:
 * el ranking necesita un nombre.
 */
export default async function V2Layout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();

  if (!me.nickname) {
    return (
      <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-[var(--color-bg)] px-4 py-10">
        <div aria-hidden className="onboarding-orb pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-[var(--color-arena)]/20 blur-3xl" />
        <div aria-hidden className="onboarding-orb-2 pointer-events-none absolute -bottom-32 -right-20 size-[28rem] rounded-full bg-[var(--color-pitch)]/15 blur-3xl" />
        <div className="onb-step relative w-full max-w-md">
          <div className="grid justify-items-center gap-4 text-center">
            <Wordmark priority className="h-10" />
            <Mascot idle halo className="h-40" />
            <div className="grid gap-1">
              <p className="font-mono text-[0.62rem] uppercase tracking-[0.32em] text-[var(--color-arena)]">Paso 1 de 2</p>
              <h1 className="font-display text-5xl leading-none tracking-tight">¿Cómo te llamamos?</h1>
              <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">Tu apodo aparece en el ranking de tus quinielas. {BRAND.tagline}.</p>
            </div>
            <div className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-left">
              <NicknameForm current={null} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const [pools, jar] = await Promise.all([myPools(me.id), cookies()]);
  return (
    <TutorialHost pools={pools.map((p) => ({ id: p.id, mode: p.mode }))} completedAt={me.tutorialCompletedAt?.toISOString() ?? null}>
      <V2Shell
        pools={pools}
        user={{ nickname: me.nickname, email: me.email, avatarUrl: me.avatarUrl, isAdmin: me.role === "admin" }}
        defaultCollapsed={jar.get("qf_sidebar")?.value === "1"}
      >
        {children}
      </V2Shell>
    </TutorialHost>
  );
}
