// Escenario "cierre de jornada" (ADR-001 §6): muchos usuarios guardando la
// jornada en pocos minutos. Usa sesiones de staging generadas por
// scripts/v2/loadtest-users.ts (loadtest/users.json, NO se sube al repo).
//   k6 run -e BASE=https://quiniela-mundial-git-v2-ramonrls-projects.vercel.app -e RATE=50 loadtest/close-round.js
import http from "k6/http";
import { check } from "k6";
import { SharedArray } from "k6/data";

const users = new SharedArray("users", () => JSON.parse(open("./users.json")));

export const options = {
  scenarios: {
    saves: { executor: "constant-arrival-rate", rate: Number(__ENV.RATE || 50), timeUnit: "1s", duration: __ENV.DURATION || "3m", preAllocatedVUs: 200, maxVUs: 2000 },
  },
  thresholds: { http_req_duration: ["p(95)<800"], http_req_failed: ["rate<0.001"] },
};

export default function () {
  const u = users[Math.floor(Math.random() * users.length)];
  const picks = u.matchIds.map((matchId) => ({ matchId, home: Math.floor(Math.random() * 4), away: Math.floor(Math.random() * 4) }));
  const res = http.put(`${__ENV.BASE}/api/v2/pools/${u.poolId}/picks`, JSON.stringify({ picks }), {
    headers: { "content-type": "application/json", cookie: u.cookie, ...(__ENV.BYPASS ? { "x-vercel-protection-bypass": __ENV.BYPASS } : {}) },
  });
  check(res, { "200": (r) => r.status === 200, "sin pérdidas": (r) => r.status !== 200 || r.json("saved") === picks.length });
}
