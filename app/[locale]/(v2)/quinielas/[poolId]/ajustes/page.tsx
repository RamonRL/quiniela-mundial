import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, Upload } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Face } from "@/components/v2/ranking";
import { Section } from "@/components/v2/section";
import { requireUser } from "@/lib/auth/guards";
import { BRAND } from "@/lib/brand";
import { departmentsOf, poolMembersForAdmin } from "@/lib/v2/pool-admin";
import { getPoolForMember } from "@/lib/v2/pools";
import { canUse } from "@/lib/v2/rules";
import { addDepartmentAction, assignDepartmentAction, brandLogoAction, deleteDepartmentAction, removeMemberAction, renameAction } from "./actions";
import { AnnouncementEditor } from "./announcement-editor";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Ajustes de la quiniela", robots: { index: false } };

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
      <span className="text-xs opacity-60">{theme === "dark" ? "Tema oscuro" : "Tema claro"}</span>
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
  const announce = canUse(tier, "announcement");
  const brand = canUse(tier, "branding");
  const csv = canUse(tier, "csv_export");
  // Lo que aún no incluye el plan, junto y una sola vez.
  const locked = [
    !announce && "Un anuncio fijado arriba de todas las pantallas",
    !depts && "Departamentos con su propio ranking",
    !csv && "Descargar el ranking en CSV",
    !brand && "El logo de tu empresa en la app (Pase 100)",
  ].filter((x): x is string => !!x);

  return (
    <div className="grid grid-cols-1 gap-12">
      <PageHeader title="Ajustes" />

      <Section title="Nombre">
        <SettingsForm action={renameAction} poolId={id} submit="Guardar" className="flex-nowrap">
          <Input key={pool.name} name="name" defaultValue={pool.name} minLength={3} maxLength={60} required aria-label="Nombre de la quiniela" className="min-w-0 max-w-md flex-1" />
        </SettingsForm>
      </Section>

      {announce && (
        <Section title="Anuncio fijado">
          <AnnouncementEditor poolId={id} poolName={pool.name} current={pool.announcement ?? ""} />
        </Section>
      )}

      {brand && (
        <Section title="Tu marca">
          <p className="max-w-xl text-pretty text-[var(--color-muted-foreground)]">Tu logo sustituye al de QuiniFut para los miembros. PNG, JPG o WebP de hasta 1 MB; mejor horizontal y con fondo transparente.</p>
          <BrandMock dark={pool.brandLogoUrl} light={pool.brandLogoLightUrl} />
          <div className="grid gap-4 sm:grid-cols-2">
            {(["dark", "light"] as const).map((v) => {
              const current = v === "dark" ? pool.brandLogoUrl : pool.brandLogoLightUrl;
              return (
                <div key={v} className="flex flex-wrap items-center gap-2">
                  <SettingsForm action={brandLogoAction} poolId={id} submit="Subir" autoSubmit>
                    <input type="hidden" name="variant" value={v} />
                    <label className="press inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-surface-2)] px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-[var(--color-arena)] hover:bg-[var(--color-surface-3)]">
                      <Upload className="size-4" /> {v === "dark" ? "Logo principal" : "Logo para tema claro"}
                      <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" required className="sr-only" />
                    </label>
                  </SettingsForm>
                  {current && (
                    <SettingsForm action={brandLogoAction} poolId={id} submit="Quitar" variant="ghost">
                      <input type="hidden" name="variant" value={v} />
                      <input type="hidden" name="remove" value="1" />
                    </SettingsForm>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      )}

      {depts && (
        <Section title="Departamentos">
          <p className="max-w-xl text-pretty text-[var(--color-muted-foreground)]">Compiten entre sí con el promedio de puntos de su gente.</p>
          {departments.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {departments.map((d) => (
                <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-[var(--color-surface)] py-2 pl-4 pr-2">
                  <span aria-hidden className="grid size-9 place-items-center rounded-lg text-xl" style={{ background: d.color ? `color-mix(in oklch, ${d.color} 35%, transparent)` : "var(--color-surface-2)" }}>
                    {d.emoji}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{d.name}</span>
                  <SettingsForm action={deleteDepartmentAction} poolId={id} submit="Borrar" variant="ghost" confirm="¿Borrar?">
                    <input type="hidden" name="departmentId" value={d.id} />
                  </SettingsForm>
                </li>
              ))}
            </ul>
          )}
          <SettingsForm action={addDepartmentAction} poolId={id} submit="Añadir">
            <Input name="emoji" placeholder="🚀" maxLength={8} className="w-16 px-0 text-center text-xl" aria-label="Emoji" />
            <Input name="name" placeholder="Marketing, Ventas…" maxLength={40} required aria-label="Nombre del departamento" className="min-w-40 flex-1 sm:max-w-xs" />
            <input type="color" name="color" defaultValue="#e5484d" aria-label="Color" className="h-12 w-14 cursor-pointer rounded-xl border border-[var(--color-border-strong)] bg-transparent p-1.5" />
          </SettingsForm>
        </Section>
      )}

      {locked.length > 0 && (
        <section className="grid gap-5 rounded-3xl bg-[var(--color-surface)] p-6 sm:grid-cols-[1fr_auto] sm:items-end sm:p-8">
          <div className="grid gap-3">
            <h2 className="font-display text-3xl">Más para tu grupo</h2>
            <ul className="grid gap-1.5 text-[var(--color-muted-foreground)]">
              {locked.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <Button asChild size="lg">
            <Link href={`/quinielas/${id}/plan`}>Ampliar la quiniela</Link>
          </Button>
        </section>
      )}

      <Section title={members.length === 1 ? "1 participante" : `${members.length} participantes`}>
        <ul className="divide-y divide-[var(--color-border)]">
          {members.map((m) => {
            const name = m.nickname ?? "Sin apodo";
            return (
              <li key={m.userId} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <Face row={{ name, avatarUrl: m.avatarUrl }} className="size-10 text-sm" />
                <span className="min-w-32 flex-1">
                  <span className="block truncate font-semibold">{name}</span>
                  {m.role !== "member" && <span className="block text-sm text-[var(--color-muted-foreground)]">{m.role === "owner" ? "Creó la quiniela" : "Administra"}</span>}
                </span>
                {depts && departments.length > 0 && (
                  <SettingsForm action={assignDepartmentAction} poolId={id} submit="Asignar" autoSubmit>
                    <input type="hidden" name="memberId" value={m.userId} />
                    <select key={m.departmentId ?? 0} name="departmentId" defaultValue={m.departmentId ?? ""} aria-label={`Departamento de ${name}`} className="h-11 max-w-44 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface-2)] px-3 text-sm">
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
                  <SettingsForm action={removeMemberAction} poolId={id} submit="Expulsar" variant="ghost" confirm="¿Expulsar?">
                    <input type="hidden" name="memberId" value={m.userId} />
                  </SettingsForm>
                )}
              </li>
            );
          })}
        </ul>
        {csv && (
          <Button asChild variant="secondary" className="justify-self-start">
            <a href={`/api/v2/pools/${id}/ranking.csv`}>
              <Download /> Descargar ranking (CSV)
            </a>
          </Button>
        )}
      </Section>
    </div>
  );
}
