/**
 * Prepara N usuarios de prueba en STAGING (Auth + perfil + quiniela compartida
 * de pools de 10) y escribe loadtest/users.json con sus cookies de sesión.
 *   pnpm tsx --env-file=.env.local scripts/v2/loadtest-users.ts 500 semifinales
 */
import { writeFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { createClient } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { pools, seasons } from "@/lib/db/schema-v2";
import { createPool, joinPool } from "@/lib/v2/pools";
import { roundMatches } from "@/lib/v2/predictions";

const N = Number(process.argv[2] ?? 100);
const roundSlug = process.argv[3] ?? "semifinales";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!url.includes("mqowkfnftqfkaqszspbe")) throw new Error("Solo contra staging");
const ref = new URL(url).hostname.split(".")[0];
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });

const [season] = await db.select().from(seasons).where(eq(seasons.slug, "apertura-2026"));
const matchIds = (await roundMatches(season.id, roundSlug)).filter((m) => m.kickoffAt > new Date()).map((m) => m.id);
if (!matchIds.length) throw new Error(`No hay partidos abiertos en ${roundSlug}`);

const out: { cookie: string; poolId: number; matchIds: number[] }[] = [];
let pool: { id: number; code: string } | null = null;
for (let i = 0; i < N; i++) {
  const email = `lt${i}@quinifut.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  const uid = created.data.user?.id ?? (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === email)!.id;
  await db.insert(profiles).values({ id: uid, email, nickname: `LT ${i}` }).onConflictDoNothing();
  if (i % 10 === 0) {
    const r = await createPool(uid, { name: `Carga ${i / 10}`, seasonId: season.id, mode: "marcador", deadlineMode: "per_match" });
    if (!r.ok) throw new Error(r.error);
    const [p] = await db.select().from(pools).where(eq(pools.id, r.poolId));
    pool = { id: p.id, code: p.joinCode };
  } else await joinPool(uid, pool!.code);
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const v = await anon.auth.verifyOtp({ type: "magiclink", token_hash: link.data.properties!.hashed_token });
  out.push({ cookie: `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(v.data.session)).toString("base64url")}`, poolId: pool!.id, matchIds });
}
writeFileSync("loadtest/users.json", JSON.stringify(out));
console.log(`${out.length} usuarios en ${Math.ceil(N / 10)} quinielas · ${matchIds.length} partidos abiertos · loadtest/users.json`);
process.exit(0);
