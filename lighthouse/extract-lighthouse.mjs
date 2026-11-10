#!/usr/bin/env node
/**
 * Ekstraksi metrik dari laporan JSON Lighthouse CI menjadi
 * results/summary/lighthouse_runs.csv (satu baris per iterasi), lalu
 * menampilkan median per rute (penyajian deskriptif, Bab 3.6).
 *
 * Metrik: LCP, CLS, TBT (proksi laboratorium INP), TTFB (audit
 * server-response-time), serta FCP, Speed Index, dan skor performa.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LH_DIR = join(ROOT, "results", "lighthouse");
const OUT = join(ROOT, "results", "summary", "lighthouse_runs.csv");

const num = (lhr, id) => lhr.audits[id]?.numericValue ?? NaN;

function median(values) {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return NaN;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const rows = [];
for (const route of ["csr", "ssr", "isr"]) {
  const manifestFile = join(LH_DIR, route, "manifest.json");
  if (!existsSync(manifestFile)) {
    console.warn(`Lewati ${route}: ${manifestFile} tidak ditemukan`);
    continue;
  }
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
  manifest.forEach((entry, i) => {
    const jsonPath = isAbsolute(entry.jsonPath) ? entry.jsonPath : join(LH_DIR, route, entry.jsonPath);
    const lhr = JSON.parse(readFileSync(jsonPath, "utf8"));
    rows.push({
      route,
      run: i + 1,
      lcp_ms: num(lhr, "largest-contentful-paint"),
      cls: num(lhr, "cumulative-layout-shift"),
      tbt_ms: num(lhr, "total-blocking-time"),
      ttfb_ms: num(lhr, "server-response-time"),
      fcp_ms: num(lhr, "first-contentful-paint"),
      speed_index_ms: num(lhr, "speed-index"),
      performance_score: (lhr.categories?.performance?.score ?? NaN) * 100,
      lighthouse_version: lhr.lighthouseVersion,
      fetch_time: lhr.fetchTime,
    });
  });
}

if (!rows.length) {
  console.error("Tidak ada data Lighthouse. Jalankan `npm run lh:run -- --route csr` dahulu.");
  process.exit(1);
}

mkdirSync(dirname(OUT), { recursive: true });
const cols = Object.keys(rows[0]);
writeFileSync(OUT, [cols.join(","), ...rows.map((r) => cols.map((c) => r[c]).join(","))].join("\n") + "\n");
console.log(`${rows.length} iterasi → ${OUT}\n\nMedian per rute:`);

const metrics = ["lcp_ms", "cls", "tbt_ms", "ttfb_ms", "fcp_ms", "performance_score"];
console.table(
  Object.fromEntries(
    ["csr", "ssr", "isr"]
      .filter((r) => rows.some((x) => x.route === r))
      .map((r) => [
        r.toUpperCase(),
        Object.fromEntries(
          metrics.map((m) => [m, Number(median(rows.filter((x) => x.route === r).map((x) => x[m])).toFixed(m === "cls" ? 4 : 1))]),
        ),
      ]),
  ),
);
