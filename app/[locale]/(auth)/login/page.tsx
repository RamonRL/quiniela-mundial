import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Mascot } from "@/components/v2/mascot";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { safeNext } from "@/lib/auth/post-signin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

// Sin indexar: GSC reportaba las variantes `/login?next=…` como duplicadas.
export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; reason?: string }> }) {
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims && !params.reason) redirect(safeNext(params.next));
  const invited = params.next?.startsWith("/i/");

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,34rem)]">
      <div className="plate relative hidden overflow-hidden lg:block" style={{ "--h": "#CE1126", "--a": "#0050B5", "--plate": "70%" } as React.CSSProperties}>
        <div className="absolute inset-0 grid content-center gap-6 p-16">
          <p className="max-w-[11ch] text-balance font-display text-8xl">Pronostica. Discute. Gana la jornada.</p>
        </div>
        <Mascot idle className="absolute -bottom-10 right-10 h-[58%]" />
      </div>
      <main className="mx-auto flex w-full max-w-md flex-col px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)] lg:max-w-none lg:px-16">
        <Link href="/" aria-label="Volver al inicio" className="w-fit">
          <BrandWordmark priority className="h-11 w-auto" />
        </Link>
        <div className="grid flex-1 content-center gap-8 py-10">
          {params.reason === "banned" && (
            <p role="alert" className="rounded-xl bg-[var(--color-danger)]/12 p-4 text-sm">
              Tu cuenta está suspendida. Si crees que es un error, escríbenos: el correo está en el aviso legal.
            </p>
          )}
          <LoginForm next={params.next} title={invited ? "Te esperan en la quiniela" : "Entra a QuiniFut"} />
        </div>
        <p className="text-center text-sm text-[var(--color-muted-foreground)]">
          Gratis y sin apuestas. Al entrar aceptas los{" "}
          <Link href="/terminos" className="underline underline-offset-4">
            términos
          </Link>{" "}
          y la{" "}
          <Link href="/privacidad" className="underline underline-offset-4">
            privacidad
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
