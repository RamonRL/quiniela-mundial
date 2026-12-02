import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { COMPETITIONS } from "@/lib/v2/competitions";
import { seedSeason } from "@/lib/v2/seed";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Refresco diario del calendario (liguilla publicada, partidos reprogramados)
 * de las competiciones habilitadas. Protegido por CRON_SECRET.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const report: string[] = [];
  for (const comp of COMPETITIONS.filter((c) => c.enabled)) {
    for (const season of comp.seasons) report.push(await seedSeason(comp, season));
  }
  revalidatePath("/[locale]/(v2-public)/[competition]/calendario", "page");
  return NextResponse.json({ report });
}
