import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { recordSyncRun } from "@/lib/v2/ops";
import { syncLive } from "@/lib/v2/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Cron del sync en vivo v2 (cada minuto en producción; requiere Vercel Pro).
 * Protegido por
 * CRON_SECRET (Vercel envía `Authorization: Bearer <CRON_SECRET>`).
 * Si algo cambia, revalida calendario y tabla públicos al momento.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const t0 = Date.now();
  let report;
  try {
    report = await syncLive();
  } catch (e) {
    await recordSyncRun({ ok: false, durationMs: Date.now() - t0, error: e instanceof Error ? e.message : String(e) }).catch(() => {});
    throw e;
  }
  await recordSyncRun({ ok: true, durationMs: Date.now() - t0, report }).catch((e) => console.error("[sync] health", e));
  if (report.changed > 0) {
    revalidatePath("/[locale]/(v2-public)/[competition]/calendario", "page");
    revalidatePath("/[locale]/(v2-public)/[competition]/tabla", "page");
  }
  return NextResponse.json(report);
}
