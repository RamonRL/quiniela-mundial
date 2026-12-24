"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Loader2, Users } from "lucide-react";
import { TutorialConfetti } from "@/components/tutorial/confetti";
import { CodeInput } from "@/components/v2/code-input";
import { FocusFrame } from "@/components/v2/focus-frame";
import { Mascot } from "@/components/v2/mascot";
import { Button } from "@/components/ui/button";
import { joinPoolAction, previewPoolAction, type PoolPreview } from "../actions";

/** Unirse: código → qué quiniela es → dentro. Desde un enlace de invitación empieza en el segundo paso. */
export function JoinFlow({ invite }: { invite?: { code: string; pool: PoolPreview | null } }) {
  const router = useRouter();
  const [code, setCode] = useState(invite && !invite.pool ? "" : (invite?.code ?? ""));
  const [pool, setPool] = useState<PoolPreview | null>(invite?.pool ?? null);
  const [error, setError] = useState(invite && !invite.pool ? "Esa invitación ya no es válida. Pide un código nuevo o escríbelo aquí." : "");
  const [joined, setJoined] = useState(false);
  const [party, setParty] = useState(true);
  const [pending, start] = useTransition();

  // Con las 6 casillas llenas se busca sola: sin botón de por medio.
  useEffect(() => {
    if (pool || code.length !== 6) return;
    start(async () => {
      const r = await previewPoolAction(code).catch(() => ({ error: "Sin conexión. Inténtalo de nuevo." }));
      if ("pool" in r) return r.pool.isMember ? router.push(`/quinielas/${r.pool.id}`) : setPool(r.pool);
      setError(r.error);
    });
  }, [code, pool, router]);

  if (joined && pool)
    return (
      <FocusFrame
        footer={
          <>
            <Button asChild size="lg">
              <Link href={`/quinielas/${pool.id}/jornada`}>Hacer mis pronósticos</Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href={`/quinielas/${pool.id}`}>Ver la quiniela</Link>
            </Button>
          </>
        }
      >
        {party && <TutorialConfetti onDone={() => setParty(false)} />}
        <div className="pop grid justify-items-center gap-4 text-center">
          <Mascot idle className="h-52" />
          <h1 className="text-balance font-display text-5xl">¡Ya estás dentro!</h1>
          <p className="max-w-[36ch] text-[var(--color-muted-foreground)]">
            {pool.mode === "marcador" ? "Pon el marcador de cada partido: 5 puntos si lo clavas, y menos si te acercas." : "Elige local, empate o visita en cada partido: un punto por acierto."} Los puntos se suman solos.
          </p>
        </div>
      </FocusFrame>
    );

  if (pool)
    return (
      <FocusFrame
        onBack={() => {
          setPool(null);
          setCode("");
        }}
        closeHref="/quinielas"
        footer={
          pool.isMember ? (
            <Button asChild size="lg">
              <Link href={`/quinielas/${pool.id}`}>Ya participas: ir a la quiniela</Link>
            </Button>
          ) : (
          <Button
            size="lg"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await joinPoolAction(code).catch(() => ({ error: "Sin conexión. Inténtalo de nuevo." }));
                if ("poolId" in r) setJoined(true);
                else setError(r.error);
              })
            }
          >
            {pending && <Loader2 className="animate-spin" />} Entrar a la quiniela
          </Button>
          )
        }
      >
        <div className="step-next grid justify-items-center gap-5 text-center">
          <p className="text-lg text-[var(--color-muted-foreground)]">{pool.owner ? <><b className="text-[var(--color-foreground)]">{pool.owner}</b> te invita a</> : "Te invitan a"}</p>
          <h1 className="text-balance break-words font-display text-6xl">{pool.name}</h1>
          <p className="flex items-center gap-2">
            <Users className="size-5 text-[var(--color-arena)]" /> {pool.members === 1 ? "1 participante" : `${pool.members} participantes`}
          </p>
          <p className="text-[var(--color-muted-foreground)]">
            {pool.competitionName}, {pool.seasonName}. {pool.mode === "marcador" ? "Se juega a marcador" : "Se juega a solo ganador"}. Gratis y sin apuestas.
          </p>
          {error && <p role="alert" className="text-sm text-[var(--color-danger)]">{error}</p>}
        </div>
      </FocusFrame>
    );

  return (
    <FocusFrame closeHref="/quinielas">
      <div className="grid gap-8 pb-[18dvh]">
        <div className="grid gap-2">
          <h1 className="text-balance font-display text-5xl">Escribe el código</h1>
          <p className="text-[var(--color-muted-foreground)]">Son 6 letras o números. Te lo pasa quien creó la quiniela.</p>
        </div>
        <CodeInput
          label="Código de la quiniela"
          value={code}
          invalid={!!error && code.length === 6}
          onChange={(v) => {
            setError("");
            setCode(v);
          }}
        />
        <p role="status" className="min-h-6 text-center text-sm">
          {pending ? (
            <span className="inline-flex items-center gap-2 text-[var(--color-muted-foreground)]">
              <Loader2 className="size-4 animate-spin" /> Buscando
            </span>
          ) : (
            <span className="text-[var(--color-danger)]">{error}</span>
          )}
        </p>
      </div>
    </FocusFrame>
  );
}
