import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/guards";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getPoolForMember } from "@/lib/v2/pools";
import { departmentsOf, poolMembersForAdmin } from "@/lib/v2/pool-admin";
import { canUse, type Feature } from "@/lib/v2/rules";
import {
  addDepartmentAction,
  announcementAction,
  brandLogoAction,
  assignDepartmentAction,
  deleteDepartmentAction,
  removeMemberAction,
  renameAction,
} from "./actions";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Ajustes de la quiniela", robots: { index: false } };

function Locked({ poolId, feature }: { poolId: number; feature: Feature }) {
  const plan = feature === "branding" ? "Pase 100" : "Pase 50";
  return (
    <p className="text-sm text-[var(--color-muted-foreground)]">
      Disponible desde el {plan}. <Link className="underline" href={`/quinielas/${poolId}/plan`}>Ampliar</Link>
    </p>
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

  return (
    <div className="grid gap-5">
      <div className="grid gap-1">
        <Link href={`/quinielas/${id}`} className="text-xs text-[var(--color-muted-foreground)] hover:underline">← {pool.name}</Link>
        <h1 className="text-2xl font-black">Ajustes</h1>
      </div>

      <Card>
        <CardHeader><CardTitle>Nombre</CardTitle></CardHeader>
        <CardContent>
          <SettingsForm action={renameAction} poolId={id} submit="Guardar" inline>
            <Input name="name" defaultValue={pool.name} minLength={3} maxLength={60} required className="max-w-sm" />
          </SettingsForm>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Anuncio fijado</CardTitle></CardHeader>
        <CardContent>
          {canUse(tier, "announcement") ? (
            <SettingsForm action={announcementAction} poolId={id} submit="Guardar anuncio">
              <Textarea name="announcement" defaultValue={pool.announcement ?? ""} maxLength={280} rows={3} placeholder="Avisos, normas y fechas para todo el grupo" />
            </SettingsForm>
          ) : (
            <Locked poolId={id} feature="announcement" />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Logo de tu empresa</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          {canUse(tier, "branding") ? (
            <>
              {pool.brandLogoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pool.brandLogoUrl} alt="Logo actual" className="h-12 w-auto self-start rounded bg-[var(--color-surface-2)] p-1" />
              )}
              <p className="text-xs text-[var(--color-muted-foreground)]">Sustituye el logo de QuiniFut para los miembros de esta quiniela. PNG, JPG o WebP, máx. 1 MB; mejor horizontal y con fondo transparente.</p>
              <SettingsForm action={brandLogoAction} poolId={id} submit="Subir logo" inline>
                <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" required className="text-sm" />
              </SettingsForm>
              {pool.brandLogoUrl && (
                <SettingsForm action={brandLogoAction} poolId={id} submit="Quitar logo" variant="outline" inline>
                  <input type="hidden" name="remove" value="1" />
                </SettingsForm>
              )}
            </>
          ) : (
            <Locked poolId={id} feature="branding" />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Departamentos</CardTitle></CardHeader>
        <CardContent className="grid gap-3">
          {canUse(tier, "departments") ? (
            <>
              <ul className="grid gap-1">
                {departments.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 text-sm">
                    <span>{d.name}</span>
                    <SettingsForm action={deleteDepartmentAction} poolId={id} submit="Borrar" variant="outline" inline>
                      <input type="hidden" name="departmentId" value={d.id} />
                    </SettingsForm>
                  </li>
                ))}
              </ul>
              <SettingsForm action={addDepartmentAction} poolId={id} submit="Añadir" inline>
                <Input name="name" placeholder="Marketing, Ventas…" maxLength={40} required className="max-w-xs" />
              </SettingsForm>
            </>
          ) : (
            <Locked poolId={id} feature="departments" />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Miembros ({members.length})</CardTitle></CardHeader>
        <CardContent>
          <ul className="grid gap-2">
            {members.map((m) => (
              <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="min-w-32 truncate">
                  {m.nickname ?? m.email.split("@")[0]}
                  {m.role !== "member" && <span className="ml-1 text-xs text-[var(--color-muted-foreground)]">({m.role === "owner" ? "dueño" : "admin"})</span>}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {canUse(tier, "departments") && departments.length > 0 && (
                    <SettingsForm action={assignDepartmentAction} poolId={id} submit="Asignar" variant="outline" inline>
                      <input type="hidden" name="memberId" value={m.userId} />
                      <select name="departmentId" defaultValue={m.departmentId ?? ""} className="h-8 rounded-md border border-[var(--color-border-strong)] bg-transparent px-2 text-xs">
                        <option value="">Sin departamento</option>
                        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                      </select>
                    </SettingsForm>
                  )}
                  {m.role !== "owner" && (
                    <SettingsForm action={removeMemberAction} poolId={id} submit="Expulsar" variant="destructive" inline>
                      <input type="hidden" name="memberId" value={m.userId} />
                    </SettingsForm>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Exportar ranking</CardTitle></CardHeader>
        <CardContent>
          {canUse(tier, "csv_export") ? (
            <a className="text-sm underline" href={`/api/v2/pools/${id}/ranking.csv`}>Descargar CSV</a>
          ) : (
            <Locked poolId={id} feature="csv_export" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
