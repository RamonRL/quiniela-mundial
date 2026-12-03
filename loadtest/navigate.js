// Escenario "navegación" (rework visual, docs/v2/PLAN-VISUAL.md §0): usuarios
// con sesión abriendo la portada de su quiniela, el ranking y la jornada. Son
// las páginas que más consultas hacen tras el rework. Sesiones de staging de
// scripts/v2/loadtest-users.ts (loadtest/users.json, NO se sube al repo).
//   k6 run -e BASE=https://…vercel.app -e BYPASS=… -e RATE=30 loadtest/navigate.js
import http from "k6/http";
import { check } from "k6";
import { SharedArray } from "k6/data";

const users = new SharedArray("users", () => JSON.parse(open("./users.json")));
const PAGES = ["", "/ranking", "/jornada/semifinales"];

export const options = {
  scenarios: {
    pages: { executor: "constant-arrival-rate", rate: Number(__ENV.RATE || 30), timeUnit: "1s", duration: __ENV.DURATION || "2m", preAllocatedVUs: 100, maxVUs: 1000 },
  },
  thresholds: { http_req_duration: ["p(95)<1200"], http_req_failed: ["rate<0.001"] },
};

export default function () {
  const u = users[Math.floor(Math.random() * users.length)];
  const page = PAGES[Math.floor(Math.random() * PAGES.length)];
  const res = http.get(`${__ENV.BASE}/quinielas/${u.poolId}${page}`, {
    headers: { cookie: u.cookie, ...(__ENV.BYPASS ? { "x-vercel-protection-bypass": __ENV.BYPASS } : {}) },
    redirects: 0,
    tags: { page: page || "/" },
  });
  check(res, { "200": (r) => r.status === 200, "es QuiniFut": (r) => r.body.includes("QuiniFut") });
}
