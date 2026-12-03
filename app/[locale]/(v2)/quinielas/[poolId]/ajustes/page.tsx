import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, Download, ImageIcon, Lock, Megaphone, PenLine, Users } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/auth/guards";
import { BRAND } from "@/lib/brand";
import { departmentsOf, poolMembersForAdmin } from "@/lib/v2/pool-admin";
import { getPoolForMember } from "@/lib/v2/pools";
import { canUse, type Feature } from "@/lib/v2/rules";
import { initials } from "@/lib/utils";
import { addDepartmentAction, assignDepartmentAction, brandLogoAction, deleteDepartmentAction, removeMemberAction, renameAction } from "./actions";
import { AnnouncementEditor } from "./announcement-editor";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Ajustes de la quiniela", robots: { index: false } };

function Block({ icon, title, description, plan, children }: { icon: React.ReactNode; title: string; description?: string; plan?: string; children: React.ReactNode }) {
  return (
    <section className="relative grid min-w-0 gap-4 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--color-arena)]/30 bg-[var(--color-arena)]/10 text-[var(--color-arena)]">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 font-display text-2xl tracking-tight">
            {title}
            {plan && <span className="rounded-full border border-[var(--color-arena)]/40 px-2 py-0.5 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-[var(--color-arena)]">{plan}</span>}
          </h2>
          {description && <p className="font-editorial text-sm italic text-[var(--color-muted-foreground)]">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Locked({ poolId, feature }: { poolId: number; feature: Feature }) {
  const plan = feature === "branding" ? "Pase 100" : "Pase 50";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--color-border)] p-4">
      <p className="flex items-center gap-2 text-sm text-[var(--color-muted-foreground)]">
        <Lock className="size-4" /> Disponible desde el {plan}.
      </p>
      <Button asChild size="sm">
        <Link href={`/quinielas/${poolId}/plan`}>Ampliar</Link>
      </Button>
    </div>
  );
}

/** Maqueta de la cabecera de la app con el logo, en tema oscuro y claro. */
function BrandMock({ dark, light }: { dark: string | null; light: string | null }) {
  const Mock = ({ src, theme }: { src: string | null; theme: "dark" | "light" }) => (
    <div className={`grid gap-2 rounded-xl border p-3 ${theme === "dark" ? "border-white/10 bg-[#0e1014] text-white" : "border-black/10 bg-[#f5efe6] text-black"}`}>
      <div className="flex h-10 items-center gap-2">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-8 w-auto max-w-[70%] object-contain" />
        ) : (
          <span className="font-display text-lg">{BRAND.name}</span>
        )}
        <span className="ml-auto size-6 rounded-full bg-current opacity-15" />
      </div>
      <span className="font-mono text-[0.55rem] uppercase tracking-[0.24em] opacity-60">{theme === "dark" ? "Tema oscuro" : "Tema claro"}</span>
    </div>
  );
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Mock src={dark} theme="dark" />
      <Mock src={light ?? dark} theme="light" />
    </div>
  );
}

export default async function AjustesPage({ params }: { params: Promise<{ poolId: string }> }) {
  const me = await requireUser();
  const data = await getPoolForMember(me.id, Number((await params).poolId));
  if (!data) notFound();
  const { pool, tier, role } = data;
  if (role !== "owner" && role !== "admin") notFound();
  const [members, departments] = await Promise.all([poolMembersForAdmin(pool.id), departmentsOf(pool.id)]);
  const id = pool.id;
  const depts = canUse(tier, "departments");

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow={pool.name} title="Ajustes" description="Personaliza tu quiniela y gestiona a sus participantes." />

      <Block icon={<PenLine className="size-5" />} title="Nombre">
        <SettingsForm action={renameAction} poolId={id} submit="Guardar" inline>
          <Input name="name" defaultValue={pool.name} minLength={3} maxLength={60} required className="h-11 max-w-sm flex-1" />
        </SettingsForm>
      </Block>

      <Block icon={<Megaphone className="size-5" />} title="Anuncio fijado" plan="Pase 50" description="Aparece arriba en todas las pantallas de la quiniela.">
        {canUse(tier, "announcement") ? <AnnouncementEditor poolId={id} poolName={pool.name} current={pool.announcement ?? ""} /> : <Locked poolId={id} feature="announcement" />}
      </Block>

      <Block icon={<ImageIcon className="size-5" />} title="Tu marca" plan="Pase 100" description="Tu logo sustituye al de QuiniFut para los miembros. PNG, JPG o WebP, máx. 1 MB; mejor horizontal y con fondo transparente.">
        {canUse(tier, "branding") ? (
          <div className="grid gap-4">
            <BrandMock dark={pool.brandLogoUrl} light={pool.brandLogoLightUrl} />
            <div className="grid gap-3 sm:grid-cols-2">
              {(["dark", "light"] as const).map((v) => {
                const current = v === "dark" ? pool.brandLogoUrl : pool.brandLogoLightUrl;
                return (
                  <div key={v} className="grid gap-2 rounded-xl border border-[var(--color-border)] p-3">
                    <p className="font-mono text-[0.58rem] uppercase tracking-[0.24em] text-[var(--color-muted-foreground)]">{v === "dark" ? "Logo principal (tema oscuro)" : "Variante para tema claro (opcional)"}</p>
                    <SettingsForm action={brandLogoAction} poolId={id} submit="Subir" inline>
                      <input type="hidden" name="variant" value={v} />
                      <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" required className="min-w-0 flex-1 text-xs" />
                    </SettingsForm>
                    {current && (
                      <SettingsForm action={brandLogoAction} poolId={id} submit="Quitar" variant="outline" inline>
                        <input type="hidden" name="variant" value={v} />
                        <input type="hidden" name="remove" value="1" />
                      </SettingsForm>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <Locked poolId={id} feature="branding" />
        )}
      </Block>

      <Block icon={<Building2 className="size-5" />} title="Departamentos" plan="Pase 50" description="Ranking por áreas con la media de puntos de cada una.">
        {depts ? (
          <div className="grid gap-3">
            {departments.length > 0 && (
              <ul className="grid gap-2 sm:grid-cols-2">
                {departments.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: d.color ? `color-mix(in oklch, ${d.color} 50%, transparent)` : undefined }}>
                    <span className="text-2xl" aria-hidden>
                      {d.emoji ?? "🏢"}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">{d.name}</span>
                    <SettingsForm action={deleteDepartmentAction} poolId={id} submit="Borrar" variant="outline" inline>
                      <input type="hidden" name="departmentId" value={d.id} />
                    </SettingsForm>
                  </li>
                ))}
              </ul>
            )}
            <SettingsForm action={addDepartmentAction} poolId={id} submit="Añadir" inline>
              <Input name="emoji" placeholder="🚀" maxLength={8} className="h-11 w-16 text-center text-xl" aria-label="Emoji" />
              <Input name="name" placeholder="Marketing, Ventas…" maxLength={40} required className="h-11 min-w-0 flex-1" />
              <input type="color" name="color" defaultValue="#e5484d" aria-label="Color" className="h-11 w-12 cursor-pointer rounded-md border border-[var(--color-border)] bg-transparent p-1" />
            </SettingsForm>
          </div>
        ) : (
          <Locked poolId={id} feature="departments" />
        )}
      </Block>

      <Block icon={<Users className="size-5" />} title={`Participantes (${members.length})`}>
        <ul className="divide-y divide-[var(--color-border)] overflow-hidden rounded-xl border border-[var(--color-border)]">
          {members.map((m) => (
            <li key={m.userId} className="flex flex-wrap items-center gap-3 px-3 py-2.5 text-sm">
              <Avatar className="size-8 border border-[var(--color-border)]">
                {m.avatarUrl ? <AvatarImage src={m.avatarUrl} alt="" /> : null}
                <AvatarFallback className="text-[0.6rem]">{initials(m.nickname ?? m.email)}</AvatarFallback>
              </Avatar>
              <span className="min-w-28 flex-1 truncate">
                {m.nickname ?? m.email.split("@")[0]}
                {m.role !== "member" && <span className="ml-2 font-mono text-[0.55rem] uppercase tracking-[0.2em] text-[var(--color-arena)]">{m.role === "owner" ? "dueño" : "admin"}</span>}
              </span>
              <span className="flex flex-wrap items-center gap-2">
                {depts && departments.length > 0 && (
                  <SettingsForm action={assignDepartmentAction} poolId={id} submit="Asignar" variant="outline" inline>
                    <input type="hidden" name="memberId" value={m.userId} />
                    <select name="departmentId" defaultValue={m.departmentId ?? ""} className="h-8 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 text-xs">
                      <option value="">Sin departamento</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.emoji ? `${d.emoji} ` : ""}
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </SettingsForm>
                )}
                {m.role !== "owner" && (
                  <SettingsForm action={removeMemberAction} poolId={id} submit="Expulsar" variant="outline" inline>
                    <input type="hidden" name="memberId" value={m.userId} />
                  </SettingsForm>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Block>

      <Block icon={<Download className="size-5" />} title="Exportar ranking" plan="Pase 50">
        {canUse(tier, "csv_export") ? (
          <Button asChild variant="outline" className="justify-self-start">
            <a href={`/api/v2/pools/${id}/ranking.csv`}>
              <Download className="size-4" /> Descargar CSV
            </a>
          </Button>
        ) : (
          <Locked poolId={id} feature="csv_export" />
        )}
      </Block>
    </div>
  );
}
