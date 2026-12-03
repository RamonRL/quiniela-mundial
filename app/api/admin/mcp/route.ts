import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { logAdminAction } from "@/lib/admin/audit";
import { grantManualTier, matchesAroundNow, poolsForAdmin, setManualResult } from "@/lib/v2/admin";
import { adminDeleteMessage, kpis, poolDetail, providerQuota, recentChat, recordSyncRun, setBanned, syncHealth, usersSearch } from "@/lib/v2/ops";
import type { Tier } from "@/lib/v2/rules";
import { syncLive } from "@/lib/v2/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * MCP de operación de QuiniFut (docs/v2/PLAN-VISUAL.md §4.3.1): conector
 * personalizado de Claude para operar desde el móvil. JSON-RPC sobre HTTP
 * (Streamable HTTP en modo respuesta JSON, sin SSE). Auth: token secreto
 * `MCP_ADMIN_TOKEN` por cabecera Bearer o `?key=` (los conectores de Claude
 * solo piden una URL). Cada acción queda en audit_log como "mcp.*".
 * Sin borrados de cuentas ni de quinielas: eso, desde /gestion.
 */

const TIERS = ["team-20", "team-50", "team-100", "team-250", "enterprise"] as const;

type Tool = {
  name: string;
  description: string;
  inputSchema: { type: "object"; properties: Record<string, unknown>; required?: string[] };
  run: (args: Record<string, unknown>) => Promise<unknown>;
  audit?: boolean;
};

const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`Valor no válido: ${String(v)}`);
  return n;
};
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

const TOOLS: Tool[] = [
  {
    name: "resumen",
    description: "Estado general de QuiniFut: usuarios, quinielas, pases, ingresos del mes, salud del sync y uso de API-Football.",
    inputSchema: { type: "object", properties: {} },
    run: async () => ({ kpis: await kpis(), sync: await syncHealth(), apiFootball: await providerQuota() }),
  },
  {
    name: "partidos_cercanos",
    description: "Partidos de las últimas y próximas 36 horas con marcador, estado y si el resultado es automático o manual.",
    inputSchema: { type: "object", properties: {} },
    run: () => matchesAroundNow(),
  },
  {
    name: "corregir_resultado",
    description: "Fija a mano el marcador a los 90 minutos de un partido (lo saca del sync automático), recalcula puntos y publica el directo.",
    inputSchema: {
      type: "object",
      properties: { matchId: { type: "integer" }, local: { type: "integer", minimum: 0 }, visitante: { type: "integer", minimum: 0 }, terminado: { type: "boolean" } },
      required: ["matchId", "local", "visitante", "terminado"],
    },
    audit: true,
    run: (a) => setManualResult(int(a.matchId, 1), int(a.local, 0, 30), int(a.visitante, 0, 30), a.terminado === true),
  },
  {
    name: "forzar_sync",
    description: "Ejecuta ahora una pasada del sync en vivo con el proveedor.",
    inputSchema: { type: "object", properties: {} },
    audit: true,
    run: async () => {
      const t0 = Date.now();
      const report = await syncLive();
      await recordSyncRun({ ok: true, durationMs: Date.now() - t0, report });
      return report;
    },
  },
  {
    name: "buscar_quiniela",
    description: "Busca quinielas por nombre o código de 6 letras. Devuelve id, miembros y pases activos.",
    inputSchema: { type: "object", properties: { q: { type: "string" } }, required: ["q"] },
    run: (a) => poolsForAdmin(str(a.q, 60)),
  },
  {
    name: "detalle_quiniela",
    description: "Detalle de una quiniela: datos, pases (entitlements) y miembros.",
    inputSchema: { type: "object", properties: { poolId: { type: "integer" } }, required: ["poolId"] },
    run: (a) => poolDetail(int(a.poolId, 1)),
  },
  {
    name: "conceder_pase",
    description: "Activa un pase en una quiniela (venta por factura o cortesía). La referencia debe ser única (p. ej. FAC-2027-001).",
    inputSchema: {
      type: "object",
      properties: { poolId: { type: "integer" }, tier: { type: "string", enum: [...TIERS] }, referencia: { type: "string", minLength: 3 } },
      required: ["poolId", "tier", "referencia"],
    },
    audit: true,
    run: async (a) => {
      const tier = str(a.tier) as Tier;
      if (!TIERS.includes(tier as (typeof TIERS)[number])) throw new Error("Tier no válido");
      const ref = str(a.referencia, 80);
      if (ref.length < 3) throw new Error("Referencia demasiado corta");
      await grantManualTier(int(a.poolId, 1), tier, ref);
      return { ok: true };
    },
  },
  {
    name: "buscar_usuario",
    description: "Busca usuarios por email o apodo.",
    inputSchema: { type: "object", properties: { q: { type: "string" } }, required: ["q"] },
    run: (a) => usersSearch(str(a.q, 80)),
  },
  {
    name: "banear_usuario",
    description: "Banea (banear=true) o quita el baneo (banear=false) a un usuario por su id.",
    inputSchema: { type: "object", properties: { userId: { type: "string" }, banear: { type: "boolean" } }, required: ["userId", "banear"] },
    audit: true,
    run: async (a) => {
      const id = str(a.userId, 40);
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("userId no válido");
      await setBanned(id, a.banear === true);
      return { ok: true };
    },
  },
  {
    name: "mensajes_recientes",
    description: "Últimos mensajes de chat de todas las quinielas (para moderar).",
    inputSchema: { type: "object", properties: { limite: { type: "integer", minimum: 1, maximum: 100 } } },
    run: (a) => recentChat(a.limite ? int(a.limite, 1, 100) : 30),
  },
  {
    name: "borrar_mensaje",
    description: "Oculta un mensaje de chat por su id.",
    inputSchema: { type: "object", properties: { id: { type: "integer" } }, required: ["id"] },
    audit: true,
    run: async (a) => {
      await adminDeleteMessage(int(a.id, 1), null);
      return { ok: true };
    },
  },
];

function authorized(req: NextRequest) {
  const expected = process.env.MCP_ADMIN_TOKEN;
  if (!expected || expected.length < 32) return false;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? req.nextUrl.searchParams.get("key") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

type RpcRequest = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };
const ok = (id: RpcRequest["id"], result: unknown) => ({ jsonrpc: "2.0" as const, id: id ?? null, result });
const fail = (id: RpcRequest["id"], code: number, message: string) => ({ jsonrpc: "2.0" as const, id: id ?? null, error: { code, message } });

async function handle(msg: RpcRequest) {
  switch (msg.method) {
    case "initialize":
      return ok(msg.id, {
        protocolVersion: (msg.params?.protocolVersion as string) ?? "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "quinifut-ops", version: "1.0.0" },
        instructions: "Herramientas de operación de QuiniFut (quinielas de futbol sin apuestas). Las acciones que cambian datos quedan auditadas.",
      });
    case "ping":
      return ok(msg.id, {});
    case "tools/list":
      return ok(msg.id, { tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === msg.params?.name);
      if (!tool) return fail(msg.id, -32602, "Herramienta desconocida");
      const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        const result = await tool.run(args);
        if (tool.audit) await logAdminAction({ adminId: null, action: `mcp.${tool.name}`, payload: args });
        return ok(msg.id, { content: [{ type: "text", text: JSON.stringify(result, null, 1) }] });
      } catch (e) {
        return ok(msg.id, { content: [{ type: "text", text: `Error: ${(e as Error).message}` }], isError: true });
      }
    }
    default:
      return msg.id == null ? null : fail(msg.id, -32601, "Método no soportado");
  }
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json(fail(null, -32001, "No autorizado"), { status: 401 });
  const body = (await req.json().catch(() => null)) as RpcRequest | RpcRequest[] | null;
  if (!body) return NextResponse.json(fail(null, -32700, "JSON no válido"), { status: 400 });
  const batch = Array.isArray(body) ? body : [body];
  const out = (await Promise.all(batch.map(handle))).filter((r) => r !== null);
  // Notificaciones (sin id): 202 sin cuerpo.
  if (!out.length) return new NextResponse(null, { status: 202 });
  return NextResponse.json(Array.isArray(body) ? out : out[0], { headers: { "cache-control": "no-store" } });
}

export async function GET() {
  // Sin canal SSE: el servidor solo responde a POST.
  return new NextResponse(null, { status: 405, headers: { allow: "POST" } });
}
