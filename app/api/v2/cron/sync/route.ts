import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { syncLive } from "@/lib/v2/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Cron del sync en vivo v2 (cada minuto en producción). El cron por minuto
 * requiere Vercel Pro: se añadirá a vercel.json al lanzar (decisión pendiente,
 * ver PROGRESS.md). Protegido por
 * CRON_SECRET (Vercel envía `Authorization: Bearer <CRON_SECRET>`).
 * Si algo cambia, revalida calendario y tabla públicos al momento.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const report = await syncLive();
  if (report.changed > 0) {
    revalidatePath("/[locale]/(v2-public)/[competition]/calendario", "page");
    revalidatePath("/[locale]/(v2-public)/[competition]/tabla", "page");
  }
  return NextResponse.json(report);
}
