#!/usr/bin/env node
/**
 * Mengolah hasil seluruh putaran uji beban menjadi:
 *   results/summary/server_runs.csv          satu baris per putaran (untuk uji statistik)
 *   results/summary/windows/<tag>.csv        deret waktu per jendela 10 detik (untuk grafik)
 *
 * Kriteria titik jenuh & titik kegagalan mengikuti Tabel 3.3:
 *   SATURASI  (pertama kali salah satu terpenuhi dalam satu jendela):
 *     - P95 latensi  > 2.000 ms
 *     - error rate   > 0 % (HTTP 5xx, timeout, koneksi ditolak)
 *     - CPU kontainer ≥ 90 % dari batas cgroups
 *   KEGAGALAN (breaking point):
 *     - ada permintaan yang melampaui timeout k6 60 detik
 *     - error rate   > 5 %
 *     - kontainer OOMKilled (dilaporkan pada kolom oom_killed)
 *
 * Pemakaian:  npm run k6:summarize   [-- --window 10]
 */
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createGunzip } from "node:zlib";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({
  options: {
    "results-dir": { type: "string", default: join(ROOT, "results") },
    window: { type: "string", default: "10" },
  },
});
const RESULTS = resolve(args["results-dir"]);
const WINDOW_S = Number(args.window);

const SAT_P95_MS = 2000;
const SAT_CPU_PCT = 90;
const BREAK_ERROR_RATE = 0.05;
const TIMEOUT_CODE = "1050";

/** Parser CSV minimal yang mendukung kolom berkutip. */
function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

function percentile(values, p) {
  if (!values.length) return NaN;
  const sorted = Float64Array.from(values).sort();
  const rank = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (rank - lo);
}
const mean = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);
const max = (v) => v.reduce((m, x) => (x > m || Number.isNaN(m) ? x : m), NaN);
const min = (v) => v.reduce((m, x) => (x < m || Number.isNaN(m) ? x : m), NaN);
const fmt = (n, d = 3) => (Number.isFinite(n) ? Number(n.toFixed(d)) : "");

async function readK6(file) {
  const reqs = []; // { t, status, errorCode, kind }
  const durations = []; // { t, ms, kind }
  const vus = []; // { t, v }
  const isr = { HIT: 0, STALE: 0, MISS: 0, OTHER: 0 };
  const rl = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
  let header = null;
  for await (const line of rl) {
    if (!line) continue;
    const cols = parseCsvLine(line);
    if (!header) {
      header = Object.fromEntries(cols.map((c, i) => [c, i]));
      continue;
    }
    const metric = cols[header.metric_name];
    const t = Number(cols[header.timestamp]);
    const extra = cols[header.extra_tags] ?? "";
    const kind = /kind=api/.test(extra) ? "api" : "document";
    if (metric === "http_reqs") {
      reqs.push({ t, status: Number(cols[header.status] || 0), errorCode: cols[header.error_code], kind });
    } else if (metric === "http_req_duration") {
      durations.push({ t, ms: Number(cols[header.metric_value]), kind });
    } else if (metric === "vus") {
      vus.push({ t, v: Number(cols[header.metric_value]) });
    } else if (metric === "isr_cache_hit") isr.HIT++;
    else if (metric === "isr_cache_stale") isr.STALE++;
    else if (metric === "isr_cache_miss") isr.MISS++;
    else if (metric === "isr_cache_other") isr.OTHER++;
  }
  return { reqs, durations, vus, isr };
}

function readDocker(file) {
  if (!existsSync(file)) return [];
  const [head, ...lines] = readFileSync(file, "utf8").trim().split(/\r?\n/);
  const cols = head.split(",");
  return lines.map((l) => {
    const v = l.split(",");
    const row = Object.fromEntries(cols.map((c, i) => [c, v[i]]));
    return {
      t: Number(row.ts_ms) / 1000,
      container: row.container,
      cpu: Number(row.cpu_pct),
      mem: Number(row.mem_used_mb),
    };
  });
}

const isFailure = (r) => r.status === 0 || r.status >= 500;

async function summarize(meta) {
  const k6File = join(RESULTS, "k6", `${meta.tag}.csv.gz`);
  if (!existsSync(k6File)) return null;
  const { reqs, durations, vus, isr } = await readK6(k6File);
  if (!reqs.length) return null;

  const [app, db] = meta.containers ?? [];
  const cpuNorm = (c, pct) => (c && c.cpuLimit > 0 ? pct / c.cpuLimit : pct);
  const stats = readDocker(join(RESULTS, "docker", `${meta.tag}.csv`)).filter(
    (s) => s.t >= meta.startedAt / 1000 && s.t <= meta.endedAt / 1000,
  );
  const appStats = stats.filter((s) => app && s.container === app.name);
  const dbStats = stats.filter((s) => db && s.container === db.name && db.name !== app?.name);

  const t0 = min(reqs.map((r) => r.t));
  const t1 = max(reqs.map((r) => r.t));
  const durationS = Math.max(1, t1 - t0 + 1);
  const ok = reqs.filter((r) => r.status >= 200 && r.status < 400).length;
  const failures = reqs.filter(isFailure).length;
  const timeouts = reqs.filter((r) => r.errorCode === TIMEOUT_CODE).length;
  const allMs = durations.map((d) => d.ms);

  // ---- jendela waktu ----
  const windows = [];
  for (let start = t0; start <= t1; start += WINDOW_S) {
    const end = start + WINDOW_S;
    const inW = (x) => x.t >= start && x.t < end;
    const wReqs = reqs.filter(inW);
    const wDur = durations.filter(inW).map((d) => d.ms);
    const wVus = vus.filter(inW).map((v) => v.v);
    const wApp = appStats.filter(inW);
    const wDb = dbStats.filter(inW);
    const wFail = wReqs.filter(isFailure).length;
    windows.push({
      t_s: start - t0,
      vus: max(wVus),
      requests: wReqs.length,
      rps: wReqs.filter((r) => !isFailure(r)).length / WINDOW_S,
      p95_ms: percentile(wDur, 95),
      error_rate: wReqs.length ? wFail / wReqs.length : 0,
      timeouts: wReqs.filter((r) => r.errorCode === TIMEOUT_CODE).length,
      cpu_app_pct: max(wApp.map((s) => cpuNorm(app, s.cpu))),
      cpu_db_pct: max(wDb.map((s) => cpuNorm(db, s.cpu))),
      mem_app_mb: max(wApp.map((s) => s.mem)),
      mem_db_mb: max(wDb.map((s) => s.mem)),
    });
  }

  let saturation = null;
  let breaking = null;
  for (const w of windows) {
    if (!saturation) {
      const reasons = [];
      if (w.p95_ms > SAT_P95_MS) reasons.push("P95>2000ms");
      if (w.error_rate > 0) reasons.push("error>0%");
      if (w.cpu_app_pct >= SAT_CPU_PCT) reasons.push("CPU app>=90%");
      if (w.cpu_db_pct >= SAT_CPU_PCT) reasons.push("CPU db>=90%");
      if (reasons.length) saturation = { vus: w.vus, t: w.t_s, reason: reasons.join("+") };
    }
    if (!breaking) {
      const reasons = [];
      if (w.timeouts > 0) reasons.push("timeout 60s");
      if (w.error_rate > BREAK_ERROR_RATE) reasons.push("error>5%");
      if (reasons.length) breaking = { vus: w.vus, t: w.t_s, reason: reasons.join("+") };
    }
  }
  const oomKilled = (meta.containers ?? []).filter((c) => c.oomKilled).map((c) => c.name);

  mkdirSync(join(RESULTS, "summary", "windows"), { recursive: true });
  const wCols = Object.keys(windows[0]);
  writeFileSync(
    join(RESULTS, "summary", "windows", `${meta.tag}.csv`),
    [wCols.join(","), ...windows.map((w) => wCols.map((c) => fmt(w[c])).join(","))].join("\n") + "\n",
  );

  const isrTotal = isr.HIT + isr.STALE + isr.MISS + isr.OTHER;
  return {
    tag: meta.tag,
    route: meta.route,
    scenario: meta.scenario,
    run: meta.run,
    duration_s: durationS,
    requests: reqs.length,
    requests_ok: ok,
    throughput_rps: ok / durationS,
    p95_ms: percentile(allMs, 95),
    p95_document_ms: percentile(durations.filter((d) => d.kind === "document").map((d) => d.ms), 95),
    p95_api_ms: percentile(durations.filter((d) => d.kind === "api").map((d) => d.ms), 95),
    avg_ms: mean(allMs),
    error_rate_pct: (failures / reqs.length) * 100,
    timeouts,
    cpu_app_avg_pct: mean(appStats.map((s) => cpuNorm(app, s.cpu))),
    cpu_app_max_pct: max(appStats.map((s) => cpuNorm(app, s.cpu))),
    cpu_db_avg_pct: mean(dbStats.map((s) => cpuNorm(db, s.cpu))),
    cpu_db_max_pct: max(dbStats.map((s) => cpuNorm(db, s.cpu))),
    mem_app_avg_mb: mean(appStats.map((s) => s.mem)),
    mem_app_max_mb: max(appStats.map((s) => s.mem)),
    mem_db_avg_mb: mean(dbStats.map((s) => s.mem)),
    mem_db_max_mb: max(dbStats.map((s) => s.mem)),
    isr_hit_pct: isrTotal ? (isr.HIT / isrTotal) * 100 : "",
    isr_stale_pct: isrTotal ? (isr.STALE / isrTotal) * 100 : "",
    isr_miss_pct: isrTotal ? (isr.MISS / isrTotal) * 100 : "",
    saturation_vus: saturation?.vus ?? "",
    saturation_reason: saturation?.reason ?? "",
    breaking_vus: breaking?.vus ?? "",
    breaking_reason: breaking?.reason ?? "",
    oom_killed: oomKilled.join("|"),
  };
}

async function main() {
  const metaDir = join(RESULTS, "meta");
  if (!existsSync(metaDir)) throw new Error(`Folder ${metaDir} tidak ada. Jalankan run-k6.mjs terlebih dahulu.`);
  const metas = readdirSync(metaDir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(metaDir, f), "utf8")))
    .sort((a, b) => a.tag.localeCompare(b.tag));

  const rows = [];
  for (const meta of metas) {
    process.stdout.write(`Mengolah ${meta.tag}… `);
    const row = await summarize(meta);
    console.log(row ? "ok" : "dilewati (tidak ada data k6)");
    if (row) rows.push(row);
  }
  if (!rows.length) return console.log("Tidak ada data.");

  const cols = Object.keys(rows[0]);
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => (typeof r[c] === "number" ? fmt(r[c]) : r[c])).join(","))];
  const out = join(RESULTS, "summary", "server_runs.csv");
  writeFileSync(out, csv.join("\n") + "\n");
  console.log(`\nRingkasan ${rows.length} putaran → ${out}`);
  console.table(
    rows.map((r) => ({
      tag: r.tag,
      rps: fmt(r.throughput_rps, 1),
      p95: fmt(r.p95_ms, 1),
      "err%": fmt(r.error_rate_pct, 2),
      "cpu app%": fmt(r.cpu_app_avg_pct, 1),
      jenuh: r.saturation_vus,
      gagal: r.breaking_vus,
    })),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
