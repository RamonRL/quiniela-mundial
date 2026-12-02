import { requireUser } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NicknameForm } from "./nickname-form";
import { DeleteAccount } from "./delete-account";

export const metadata = { title: "Cuenta · QuiniFut", robots: { index: false } };

export default async function PerfilPage() {
  const me = await requireUser();
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-black">Cuenta</h1>
      <Card>
        <CardHeader><CardTitle>Apodo</CardTitle></CardHeader>
        <CardContent><NicknameForm current={me.nickname} /></CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Cuenta</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm">
          <p className="text-[var(--color-muted-foreground)]">{me.email}</p>
          <form action="/logout" method="post">
            <Button type="submit" variant="outline">Cerrar sesión</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Eliminar cuenta</CardTitle></CardHeader>
        <CardContent><DeleteAccount /></CardContent>
      </Card>
    </div>
  );
}
