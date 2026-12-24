/**
 * Escenario de demo en STAGING para revisar el diseño con datos creíbles:
 * 12 miembros, dos quinielas (torneo terminado con puntos y torneo por jugar),
 * una cuenta sin apodo y otra sin quinielas. Escribe loadtest/demo.json.
 *   pnpm tsx --env-file=.env.local scripts/v2/demo-users.ts            (crea lo que falte y renueva sesiones)
 */
import { writeFileSync } from "node:fs";
import { and, asc, eq, sql } from "drizzle-orm";
import { createClient } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { chatMessages, competitions, entitlements, matches, pools, predictions, seasons } from "@/lib/db/schema-v2";
import { createPool, joinPool } from "@/lib/v2/pools";
import { rebuildLeaderboards, rescoreMatch } from "@/lib/v2/scoring";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!url.includes("mqowkfnftqfkaqszspbe")) throw new Error("Solo contra staging");
const ref = new URL(url).hostname.split(".")[0];
const opts = { auth: { persistSession: false } };
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, opts);

const NAMES = ["Ramón", "La Güera", "Chava", "Maximiliano Hernández", "Pau", "Toño R.", "Ing. Castañeda", "Lupita", "El Profe", "Moni", "Beto", "Xime"];

async function user(email: string, nickname: string | null) {
  const [found] = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, email));
  let id = found?.id;
  if (!id) {
    const r = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (!r.data.user) throw new Error(r.error?.message);
    id = r.data.user.id;
  }
  await db.insert(profiles).values({ id, email, nickname, tutorialCompletedAt: new Date() }).onConflictDoUpdate({ target: profiles.id, set: { nickname, tutorialCompletedAt: new Date() } });
  return id;
}

async function cookie(email: string) {
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  const v = await createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, opts).auth.verifyOtp({ type: "magiclink", token_hash: link.data.properties!.hashed_token });
  if (!v.data.session) throw new Error(v.error?.message);
  return `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(v.data.session)).toString("base64url")}`;
}

const season = async (slug: string) =>
  (await db.select({ id: seasons.id }).from(seasons).innerJoin(competitions, eq(competitions.id, seasons.competitionId)).where(and(eq(seasons.slug, slug), eq(competitions.slug, "liga-mx"))))[0].id;

async function pool(owner: string, members: string[], name: string, seasonId: number, mode: "marcador" | "solo_ganador") {
  let [p] = await db.select().from(pools).where(and(eq(pools.ownerId, owner), eq(pools.name, name)));
  if (!p) {
    const r = await createPool(owner, { name, seasonId, mode, deadlineMode: "per_match" });
    if (!r.ok) throw new Error(r.error);
    [p] = await db.select().from(pools).where(eq(pools.id, r.poolId));
  }
  await db.insert(entitlements).values({ poolId: p.id, tier: "team-20", source: "manual", externalId: `demo-${p.id}` }).onConflictDoNothing();
  for (const m of members) await joinPool(m, p.joinCode);
  return p;
}

async function main() {
  const ids: string[] = [];
  for (const [i, n] of NAMES.entries()) ids.push(await user(`demo${i}@quinifut.test`, n));
  await user("demo-nuevo@quinifut.test", null);
  await user("demo-vacio@quinifut.test", "Recién llegada");

  const past = await pool(ids[0], ids.slice(1), "Los cuates de la oficina", await season("apertura-2026"), "marcador");
  const next = await pool(ids[0], ids.slice(1), "Clausura con los cuates", await season("clausura-2027"), "marcador");
  const winner = await pool(ids[0], ids.slice(1, 5), "Primos", await season("clausura-2027"), "solo_ganador");

  const done = await db.select().from(matches).where(and(eq(matches.seasonId, past.seasonId), eq(matches.status, "finished"))).orderBy(asc(matches.kickoffAt));
  // Pseudoaleatorio fijo: mismas capturas en cada ejecución.
  let s = 7;
  const rnd = (n: number) => (s = (s * 48271) % 2147483647) % n;
  const rows = done.slice(-60).flatMap((m) =>
    ids.flatMap((userId, k) => {
      if (rnd(12) === 0) return [];
      const near = rnd(10) < 5 - (k % 4);
      return [{ poolId: past.id, userId, matchId: m.id, homeScore: near ? m.homeScore! : rnd(4), awayScore: near && rnd(3) ? m.awayScore! : rnd(3) }];
    }),
  );
  await db.insert(predictions).values(rows).onConflictDoNothing();
  for (const m of done.slice(-60)) await rescoreMatch(m.id);
  await rebuildLeaderboards([past.id]);

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(chatMessages).where(eq(chatMessages.poolId, past.id));
  if (!n)
    await db.insert(chatMessages).values(
      ["¿Quién puso 3-0 al América? 👀", "Yo mero", "Se les va a caer el teatrito en la vuelta", "Acuérdense de pronosticar antes de las 7", "Voy en primero, disfruten la vista 😎"].map((body, i) => ({
        poolId: past.id,
        userId: ids[[1, 2, 8, 0, 4][i]],
        body,
        createdAt: new Date(Date.now() - (5 - i) * 420_000),
      })),
    );

  const out = [];
  for (const email of ["demo0@quinifut.test", "demo-nuevo@quinifut.test", "demo-vacio@quinifut.test"]) out.push({ email, cookie: await cookie(email), pools: { past: past.id, next: next.id, winner: winner.id } });
  writeFileSync("loadtest/demo.json", JSON.stringify(out));
  console.log("Quinielas", out[0].pools, "· sesiones en loadtest/demo.json");
  process.exit(0);
}
void main().catch((e) => { console.error(e); process.exit(1); });
