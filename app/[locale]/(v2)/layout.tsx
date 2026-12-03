import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth/guards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { V2Shell, Wordmark } from "@/components/v2/shell";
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
      <div className="grid min-h-dvh place-items-center bg-[var(--color-bg)] px-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <Wordmark priority className="h-10" />
            <CardTitle className="pt-2">¿Cómo te llamamos?</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <p className="text-sm text-[var(--color-muted-foreground)]">Tu apodo aparece en el ranking de tus quinielas. {BRAND.tagline}.</p>
            <NicknameForm current={null} />
          </CardContent>
        </Card>
      </div>
    );
  }

  const [pools, jar] = await Promise.all([myPools(me.id), cookies()]);
  return (
    <V2Shell
      pools={pools}
      user={{ nickname: me.nickname, email: me.email, avatarUrl: me.avatarUrl, isAdmin: me.role === "admin" }}
      defaultCollapsed={jar.get("qf_sidebar")?.value === "1"}
    >
      {children}
    </V2Shell>
  );
}
