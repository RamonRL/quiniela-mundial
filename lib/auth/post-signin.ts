import { getCurrentUser } from "@/lib/auth/guards";

export const DEFAULT_AFTER_LOGIN = "/quinielas";

/** Solo rutas internas: evita redirecciones abiertas (`//evil.com`, `https://…`). */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : DEFAULT_AFTER_LOGIN;
}

/**
 * Destino tras iniciar sesión (Google, enlace mágico u OTP). Llamar después de
 * que Supabase haya fijado las cookies de sesión.
 *
 * v2: `getCurrentUser()` crea el perfil en el primer acceso; el apodo lo pide
 * el layout de (v2) y las invitaciones van por `/i/[código]` como `next`, así
 * que basta con respetar `next`.
 */
export async function resolvePostSignInRedirect(next: string): Promise<string> {
  await getCurrentUser();
  return safeNext(next);
}
