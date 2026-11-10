/**
 * Skrip uji beban Grafana k6 (Bab 3.6, Tabel 3.2).
 *
 * Variabel lingkungan:
 *   ROUTE     csr | ssr | isr                (wajib)
 *   SCENARIO  smoke | load | stress          (default: smoke)
 *   BASE_URL  default http://192.168.10.1:3000
 *   SEED      seed urutan acak slug (default 2026, sama untuk ketiga rute)
 *   SUMMARY   path berkas ringkasan JSON (opsional)
 *
 * Contoh:
 *   k6 run -e ROUTE=ssr -e SCENARIO=load --out csv=results/k6/ssr-load-r1.csv.gz load-test/k6/rendering-test.js
 *
 * Perilaku per iterasi Virtual User:
 *   1. Pilih slug acak dari 10.000 artikel dengan PRNG ber-seed tetap
 *      (urutan identik untuk /csr, /ssr, /isr).
 *   2. GET dokumen HTML /{ROUTE}/{slug}.
 *   3. Khusus /csr: GET /api/artikel/{slug} karena kueri DB CSR terjadi di sana.
 *   4. Khusus /isr: catat header x-nextjs-cache (HIT / STALE / MISS).
 *   5. Jeda 1 detik.
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";
import { Counter, Rate } from "k6/metrics";

const ROUTE = (__ENV.ROUTE || "").toLowerCase();
const SCENARIO = (__ENV.SCENARIO || "smoke").toLowerCase();
const BASE_URL = (__ENV.BASE_URL || "http://192.168.10.1:3000").replace(/\/$/, "");
const SEED = Number(__ENV.SEED || 2026);
const REQUEST_TIMEOUT = "60s"; // batas kegagalan sistem (Tabel 3.3)

if (!["csr", "ssr", "isr"].includes(ROUTE)) {
  throw new Error("ROUTE wajib diisi: csr | ssr | isr");
}

const SCENARIOS = {
  // 10 VUs selama 1 menit — memastikan skrip & sistem berjalan normal
  smoke: { executor: "constant-vus", vus: 10, duration: "1m" },
  // 50 → 200 VUs selama 5 menit — lalu lintas harian normal
  load: {
    executor: "ramping-vus",
    startVUs: 50,
    stages: [{ duration: "5m", target: 200 }],
    gracefulRampDown: "30s",
  },
  // 200 → 1.000 VUs selama 10 menit — mencari titik jenuh & titik kegagalan
  stress: {
    executor: "ramping-vus",
    startVUs: 200,
    stages: [{ duration: "10m", target: 1000 }],
    gracefulRampDown: "30s",
  },
};

if (!SCENARIOS[SCENARIO]) {
  throw new Error("SCENARIO harus salah satu dari: smoke | load | stress");
}

export const options = {
  scenarios: { [SCENARIO]: SCENARIOS[SCENARIO] },
  discardResponseBodies: true,
  summaryTrendStats: ["avg", "min", "med", "max", "p(90)", "p(95)", "p(99)"],
  tags: { route: ROUTE, test_type: SCENARIO },
  // Ambang hanya sebagai penanda di ringkasan; pengujian TIDAK dihentikan
  // agar titik kegagalan dapat diamati.
  thresholds: {
    "http_req_duration{kind:document}": ["p(95)<2000"],
    server_errors: ["rate<0.05"],
  },
};

const slugs = new SharedArray("slugs", () => JSON.parse(open("./slugs.json")));

// PRNG mulberry32 — di-seed per VU sehingga urutan slug setiap VU
// identik antar rute dan antar pengulangan.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(SEED * 10007 + __VU);

const serverErrors = new Rate("server_errors"); // 5xx, timeout, koneksi ditolak
const timeouts = new Counter("request_timeouts");
const isrHit = new Counter("isr_cache_hit");
const isrStale = new Counter("isr_cache_stale");
const isrMiss = new Counter("isr_cache_miss");
const isrOther = new Counter("isr_cache_other");

const REQUEST_TIMEOUT_CODE = 1050;

function record(res) {
  const failed = res.status === 0 || res.status >= 500;
  serverErrors.add(failed);
  if (res.error_code === REQUEST_TIMEOUT_CODE) timeouts.add(1);
  check(res, { "status 200": (r) => r.status === 200 });
}

function header(res, name) {
  const target = name.toLowerCase();
  for (const key in res.headers) {
    if (key.toLowerCase() === target) return res.headers[key];
  }
  return undefined;
}

export default function iteration() {
  const slug = slugs[Math.floor(rand() * slugs.length)];

  const page = http.get(`${BASE_URL}/${ROUTE}/${slug}`, {
    timeout: REQUEST_TIMEOUT,
    tags: { name: `/${ROUTE}/[slug]`, kind: "document" },
  });
  record(page);

  if (ROUTE === "isr" && page.status === 200) {
    const cache = (header(page, "x-nextjs-cache") || "").toUpperCase();
    if (cache === "HIT") isrHit.add(1);
    else if (cache === "STALE") isrStale.add(1);
    else if (cache === "MISS") isrMiss.add(1);
    else isrOther.add(1);
  }

  if (ROUTE === "csr") {
    const api = http.get(`${BASE_URL}/api/artikel/${slug}`, {
      timeout: REQUEST_TIMEOUT,
      tags: { name: "/api/artikel/[slug]", kind: "api" },
    });
    record(api);
  }

  sleep(1);
}

export function handleSummary(data) {
  const m = data.metrics;
  const val = (name, key) => (m[name] && m[name].values[key] !== undefined ? m[name].values[key] : 0);
  const lines = [
    `Rute ${ROUTE.toUpperCase()} | skenario ${SCENARIO}`,
    `  permintaan      : ${val("http_reqs", "count")} (${val("http_reqs", "rate").toFixed(2)} req/s)`,
    `  P95 latensi     : ${val("http_req_duration", "p(95)").toFixed(1)} ms`,
    `  error rate      : ${(val("server_errors", "rate") * 100).toFixed(3)} %`,
    `  timeout (60 s)  : ${val("request_timeouts", "count")}`,
  ];
  if (ROUTE === "isr") {
    lines.push(
      `  x-nextjs-cache  : HIT=${val("isr_cache_hit", "count")} STALE=${val("isr_cache_stale", "count")} MISS=${val("isr_cache_miss", "count")} lain=${val("isr_cache_other", "count")}`,
    );
  }
  const out = { stdout: lines.join("\n") + "\n" };
  if (__ENV.SUMMARY) out[__ENV.SUMMARY] = JSON.stringify(data, null, 2);
  return out;
}
