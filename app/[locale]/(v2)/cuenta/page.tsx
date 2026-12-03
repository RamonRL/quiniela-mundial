import { LogOut } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { TutorialReplay } from "@/components/v2/tutorial-host";
import { requireUser } from "@/lib/auth/guards";
import { myPools } from "@/lib/v2/pools";
import { DeleteAccount } from "./delete-account";
import { NicknameForm } from "./nickname-form";
import { AvatarPicker, ThemePicker, TimezonePicker } from "./profile-widgets";

export const metadata = { title: "Mi cuenta", robots: { index: false } };

function Block({
  title,
  description,
  children,
  danger,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section
      className={`grid gap-4 rounded-2xl border bg-[var(--color-surface)] p-5 sm:p-6 ${danger ? "border-[var(--color-danger)]/40" : "border-[var(--color-border)]"}`}
    >
      <div>
        <h2 className="font-display text-2xl tracking-tight">{title}</h2>
        {description && (
          <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

export default async function CuentaPage() {
  const me = await requireUser();
  const pools = await myPools(me.id);
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={me.email}
        title="Mi cuenta"
        description="Cómo te ven en los rankings y cómo ves la app."
      />
      <Block
        title="Tu perfil"
        description="Tu foto y tu apodo aparecen en todas tus quinielas."
      >
        <AvatarPicker url={me.avatarUrl} name={me.nickname ?? me.email} />
        <NicknameForm current={me.nickname} />
      </Block>
      <div className="grid gap-6 lg:grid-cols-2">
        <Block
          title="Tema"
          description="El estadio de noche o el periódico de la mañana."
        >
          <ThemePicker />
        </Block>
        <Block title="Horarios" description="En qué hora ves los partidos.">
          <TimezonePicker current={me.timezone} />
        </Block>
      </div>
      <Block title="Sesión">
        <div className="flex flex-wrap gap-2">
          {pools[0] && <TutorialReplay poolId={pools[0].id} />}
          <form action="/logout" method="post">
            <Button type="submit" variant="outline">
              <LogOut className="size-4" /> Cerrar sesión
            </Button>
          </form>
        </div>
      </Block>
      <Block title="Eliminar cuenta" danger>
        <DeleteAccount />
      </Block>
    </div>
  );
}
