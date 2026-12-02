// Escenario "gol" (ADR-001 §6): N clientes consultando live.json cada ~15 s.
// 50.000 clientes ≈ 3.300 peticiones/s; se generan a ritmo constante (un
// solo PC no puede mantener 50.000 VUs). Mide latencia y aciertos de caché.
//   k6 run -e LIVE_URL=https://data-staging.quinifut.com/v1/liga-mx/apertura-2026/live.json -e RPS=3300 loadtest/goal.js
import http from "k6/http";
import { check } from "k6";
import { Rate, Trend } from "k6/metrics";

const cacheHit = new Rate("cdn_cache_hit");
// Segundos desde que el sync publicó el dato que recibe el cliente.
const staleness = new Trend("staleness_s");
const RPS = Number(__ENV.RPS || 1000);

export const options = {
  scenarios: {
    gol: {
      executor: "ramping-arrival-rate",
      startRate: Math.round(RPS / 10),
      timeUnit: "1s",
      preAllocatedVUs: 500,
      maxVUs: 3000,
      stages: [
        { duration: "1m", target: RPS },
        { duration: __ENV.HOLD || "3m", target: RPS },
        { duration: "20s", target: 0 },
      ],
    },
  },
  thresholds: { http_req_duration: ["p(95)<300"], http_req_failed: ["rate<0.001"], cdn_cache_hit: ["rate>0.95"], staleness_s: ["p(95)<45"] },
};

export default function () {
  const res = http.get(__ENV.LIVE_URL, { headers: { Origin: "https://quinifut.com" } });
  check(res, { "200/304": (r) => r.status === 200 || r.status === 304 });
  cacheHit.add(["HIT", "REVALIDATED", "UPDATING", "STALE"].includes(res.headers["Cf-Cache-Status"]));
  if (__ENV.MEASURE_STALENESS && res.status === 200) staleness.add((Date.now() - Date.parse(res.json("updatedAt"))) / 1000);
}
