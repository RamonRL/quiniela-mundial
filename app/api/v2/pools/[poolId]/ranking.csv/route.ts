import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/guards";
import { departmentsOf, poolMembersForAdmin } from "@/lib/v2/pool-admin";
import { getPoolForMember, poolRanking } from "@/lib/v2/pools";
import { canUse } from "@/lib/v2/rules";

/** CSV del ranking (Pase 50+), solo para quien administra la quiniela. */
export async function GET(_: Request, { params }: { params: Promise<{ poolId: string }> }) {
  const me = await getCurrentUser();
  if (!me) return new NextResponse("Unauthorized", { status: 401 });
  const p = await getPoolForMember(me.id, Number((await params).poolId));
  if (!p || (p.role !== "owner" && p.role !== "admin")) return new NextResponse("Not found", { status: 404 });
  if (!canUse(p.tier, "csv_export")) return new NextResponse("Plan", { status: 403 });

  const [ranking, members, departments] = await Promise.all([poolRanking(p.pool.id), poolMembersForAdmin(p.pool.id), departmentsOf(p.pool.id)]);
  const deptOf = new Map(members.map((m) => [m.userId, departments.find((d) => d.id === m.departmentId)?.name ?? ""]));
  // Escapa comillas y neutraliza fórmulas (CSV injection) en campos de texto.
  const cell = (v: string | number) => {
    const s = String(v);
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = [
    ["Posición", "Apodo", "Departamento", "Puntos", "Exactos"].map(cell).join(","),
    ...ranking.map((r, i) => [r.rank ?? i + 1, r.nickname ?? r.email.split("@")[0], deptOf.get(r.userId) ?? "", r.points, r.exactCount].map(cell).join(",")),
  ];
  const filename = `ranking-${p.pool.name.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}.csv`;
  return new NextResponse("﻿" + lines.join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}"` },
  });
}
