import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth/guards";
import { V2Shell } from "@/components/v2/shell";
import { Tutorial } from "@/components/v2/tutorial";
import { myPools } from "@/lib/v2/pools";
import { Welcome } from "./cuenta/welcome";

/**
 * Shell de QuiniFut v2. Si el usuario no tiene apodo (cuenta nueva, también
 * quien llega por un enlace de invitación), se pide antes de mostrar nada:
 * el ranking necesita un nombre.
 */
export default async function V2Layout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();

  if (!me.nickname) return <Welcome avatarUrl={me.avatarUrl} />;

  const [pools, jar] = await Promise.all([myPools(me.id), cookies()]);
  return (
    <>
      <V2Shell
        pools={pools}
        user={{ nickname: me.nickname, email: me.email, avatarUrl: me.avatarUrl, isAdmin: me.role === "admin" }}
        defaultCollapsed={jar.get("qf_sidebar")?.value === "1"}
      >
        {children}
      </V2Shell>
      <Tutorial pools={pools.map((p) => ({ id: p.id, mode: p.mode }))} completedAt={me.tutorialCompletedAt?.toISOString() ?? null} />
    </>
  );
}
