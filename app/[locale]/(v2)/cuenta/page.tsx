import { ChevronDown, LogOut } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/v2/section";
import { TutorialReplay } from "@/components/v2/tutorial";
import { requireUser } from "@/lib/auth/guards";
import { myPools } from "@/lib/v2/pools";
import { DeleteAccount } from "./delete-account";
import { NicknameForm } from "./nickname-form";
import { AvatarPicker, ThemePicker, TimezonePicker } from "./profile-widgets";

export const metadata = { title: "Mi cuenta", robots: { index: false } };

export default async function CuentaPage() {
  const me = await requireUser();
  const pools = await myPools(me.id);
  return (
    <div className="grid grid-cols-1 gap-12">
      <PageHeader title="Mi cuenta" />
      <section aria-label="Tu perfil" className="grid gap-6 rounded-3xl bg-[var(--color-surface)] p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10 sm:p-8">
        <AvatarPicker url={me.avatarUrl} name={me.nickname ?? me.email} />
        <div className="grid gap-2">
          <NicknameForm current={me.nickname} />
          <p className="text-sm text-[var(--color-muted-foreground)]">Así te ven en todas tus quinielas. Entras con {me.email}, y tu correo solo lo ves tú.</p>
        </div>
      </section>
      <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-8">
        <Section title="Tema">
          <ThemePicker />
        </Section>
        <Section title="Horarios">
          <TimezonePicker current={me.timezone} />
        </Section>
      </div>
      <Section title="Sesión">
        <div className="flex flex-wrap gap-2">
          {pools[0] && <TutorialReplay />}
          <form action="/logout" method="post">
            <Button type="submit" variant="outline">
              <LogOut className="size-4" /> Cerrar sesión
            </Button>
          </form>
        </div>
      </Section>
      <details className="group border-t border-[var(--color-border)] pt-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-[var(--color-muted-foreground)] hover:text-[var(--color-foreground)] [&::-webkit-details-marker]:hidden">
          Eliminar mi cuenta <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div className="max-w-2xl pt-3">
          <DeleteAccount />
        </div>
      </details>
    </div>
  );
}
