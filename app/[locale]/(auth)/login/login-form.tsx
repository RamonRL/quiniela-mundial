"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { GoogleIcon } from "@/components/icons/google";
import { CodeInput } from "@/components/v2/code-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendEmailOtp, signInWithGoogle, verifyEmailOtp } from "./actions";
import { isGmailAddress } from "./gmail";

const RESEND_S = 45;

export function LoginForm({ next, title }: { next?: string; title: string }) {
  const [draft, setDraft] = useState("");
  const [email, setEmail] = useState<string | null>(null);
  const [sendState, send, sending] = useActionState(sendEmailOtp, { ok: false });
  const gmail = isGmailAddress(draft);

  useEffect(() => {
    if (sendState.ok && sendState.email) setEmail(sendState.email);
  }, [sendState]);

  if (email)
    return (
      <CodeStep
        key={email}
        email={email}
        next={next}
        resend={() => {
          const fd = new FormData();
          fd.set("email", email);
          startTransition(() => send(fd));
        }}
        resendError={sendState.error}
        onBack={() => setEmail(null)}
      />
    );

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-balance font-display text-6xl">{title}</h1>
        <p className="text-[var(--color-muted-foreground)]">Sin contraseñas. Si es tu primera vez, la cuenta se crea sola.</p>
      </div>
      <form action={signInWithGoogle}>
        {next && <input type="hidden" name="next" value={next} />}
        <GoogleButton highlight={gmail} />
      </form>
      <div className="flex items-center gap-4 text-sm text-[var(--color-muted-foreground)]">
        <span className="h-px flex-1 bg-[var(--color-border)]" />o con tu correo
        <span className="h-px flex-1 bg-[var(--color-border)]" />
      </div>
      <form action={send} className="grid gap-3">
        <Input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          enterKeyHint="send"
          required
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Correo electrónico"
          placeholder="tu@empresa.com"
          className="h-13 px-4"
        />
        <Button type="submit" variant="secondary" size="lg" disabled={sending || gmail}>
          {sending && <Loader2 className="animate-spin" />} Enviarme un código
        </Button>
        <p role="status" className="min-h-5 text-sm">
          {gmail ? "Con Gmail entras más rápido: usa el botón de Google." : <span className="text-[var(--color-danger)]">{sendState.error}</span>}
        </p>
      </form>
    </div>
  );
}

function GoogleButton({ highlight }: { highlight: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className={`w-full bg-white text-[#1f1f1f] shadow-[inset_0_0_0_1px_#747775] hover:bg-[#f2f2f2] ${highlight ? "ring-2 ring-[var(--color-arena)] ring-offset-2 ring-offset-[var(--color-bg)]" : ""}`}>
      {pending ? <Loader2 className="animate-spin" /> : <GoogleIcon className="!size-5" />} Continuar con Google
    </Button>
  );
}

function CodeStep({ email, next, resend, resendError, onBack }: { email: string; next?: string; resend: () => void; resendError?: string; onBack: () => void }) {
  const [code, setCode] = useState("");
  const [state, verify, verifying] = useActionState(verifyEmailOtp, { ok: false });
  const [failed, setFailed] = useState(false);
  const [wait, setWait] = useState(RESEND_S);

  useEffect(() => {
    if (state.error) setFailed(true);
  }, [state]);
  useEffect(() => {
    const t = setInterval(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = (token: string) => {
    const fd = new FormData();
    fd.set("email", email);
    fd.set("token", token);
    if (next) fd.set("next", next);
    startTransition(() => verify(fd));
  };

  return (
    <form
      className="step-next grid gap-7"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length >= 6) submit(code);
      }}
    >
      <div className="grid gap-2">
        <h1 className="text-balance font-display text-6xl">Revisa tu correo</h1>
        <p className="text-[var(--color-muted-foreground)]">
          Mandamos un código a <b className="break-all text-[var(--color-foreground)]">{email}</b>. Si no aparece, mira en spam.
        </p>
      </div>
      <CodeInput
        numeric
        max={8}
        label="Código de acceso"
        value={code}
        invalid={failed}
        disabled={verifying}
        onChange={(v) => {
          setFailed(false);
          setCode(v);
          // Al completar las 6 cifras entra solo.
          if (code.length < 6 && v.length >= 6) submit(v);
        }}
      />
      <p role="status" className="-mt-2 min-h-5 text-center text-sm text-[var(--color-danger)]">
        {failed ? state.error : resendError}
      </p>
      <Button type="submit" size="lg" disabled={code.length < 6 || verifying}>
        {verifying && <Loader2 className="animate-spin" />} Entrar
      </Button>
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={onBack} className="press flex h-11 items-center gap-1.5 text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)]">
          <ArrowLeft className="size-4" /> Cambiar correo
        </button>
        <button
          type="button"
          disabled={wait > 0}
          onClick={() => {
            setWait(RESEND_S);
            setCode("");
            setFailed(false);
            resend();
          }}
          className="press h-11 font-semibold tabular disabled:font-normal disabled:text-[var(--color-muted-foreground)]"
        >
          {wait > 0 ? `Reenviar en ${wait} s` : "Reenviar código"}
        </button>
      </div>
    </form>
  );
}
