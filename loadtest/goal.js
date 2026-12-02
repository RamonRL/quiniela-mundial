// Escenario "gol" (ADR-001 §6): N clientes consultando live.json cada 15 s ± 5 s.
// Mide latencia y tasa de aciertos de caché del CDN; la BD no debe notarlo.
//   k6 run -e LIVE_URL=https://data-staging.quinifut.com/v1/liga-mx/apertura-2026/live.json -e VUS=2000 loadtest/goal.js
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate } from "k6/metrics";

const cacheHit = new Rate("cdn_cache_hit");

export const options = {
  scenarios: {
    poll: { executor: "ramping-vus", stages: [{ duration: "1m", target: Number(__ENV.VUS || 1000) }, { duration: __ENV.HOLD || "5m", target: Number(__ENV.VUS || 1000) }, { duration: "30s", target: 0 }] },
  },
  thresholds: { http_req_duration: ["p(95)<300"], http_req_failed: ["rate<0.001"], cdn_cache_hit: ["rate>0.95"] },
};

export default function () {
  const res = http.get(__ENV.LIVE_URL, { headers: { Origin: "https://quinifut.com" } });
  check(res, { "200/304": (r) => r.status === 200 || r.status === 304 });
  cacheHit.add(["HIT", "REVALIDATED", "UPDATING", "STALE"].includes(res.headers["Cf-Cache-Status"]));
  sleep(15 + Math.random() * 10 - 5);
}
