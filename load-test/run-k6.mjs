#!/usr/bin/env node
/**
 * Orkestrator SATU putaran uji sisi peladen (Gambar 3.4, fase sisi peladen):
 *   1. restart kontainer app & db           (kecuali --no-restart)
 *   2. tunggu aplikasi siap + warm-up rute
 *   3. rekam `docker stats` (CPU & memori tiap kontainer) di latar belakang
 *   4. jalankan skenario k6
 *   5. hentikan perekaman, periksa OOMKilled, simpan metadata
 *
 * Dijalankan dari PERANGKAT PENGUJI (Windows) dengan Docker CLI yang
 * diarahkan ke peladen lewat SSH, sehingga seluruh stempel waktu berasal
 * dari satu jam yang sama:
 *   set DOCKER_HOST=ssh://user@192.168.10.1        (cmd)
 *   $env:DOCKER_HOST="ssh://user@192.168.10.1"     (PowerShell)
 *
 * Contoh:
 *   node load-test/run-k6.mjs --route ssr --scenario load --run 1
 *   node load-test/run-k6.mjs --route isr --scenario stress --run 3 --base-url http://192.168.10.1:3000
 *
 * Keluaran (folder results/):
 *   k6/<route>-<scenario>-r<run>.csv.gz        deret waktu k6
 *   k6/<route>-<scenario>-r<run>-summary.json  ringkasan k6
 *   docker/<route>-<scenario>-r<run>.csv       sampel docker stats (~1 detik)
 *   meta/<route>-<scenario>-r<run>.json        metadata + status OOMKilled
 */
import { spawn, execFileSync } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const { values: args } = parseArgs({
  options: {
    route: { type: "string" },
    scenario: { type: "string", default: "load" },
    run: { type: "string", default: "1" },
    "base-url": { type: "string", default: "http://192.168.10.1:3000" },
    "app-container": { type: "string", default: "portal-bench-app" },
    "db-container": { type: "string", default: "portal-bench-db" },
    "k6-bin": { type: "string", default: process.env.K6_BIN ?? "k6" },
    "k6-base-url": { type: "string" },
    warmup: { type: "string", default: "50" },
    "no-restart": { type: "boolean", default: false },
    "no-stats": { type: "boolean", default: false },
    "out-dir": { type: "string", default: join(ROOT, "results") },
  },
});

const route = args.route?.toLowerCase();
if (!["csr", "ssr", "isr"].includes(route ?? "")) {
  console.error("Gunakan --route csr|ssr|isr");
  process.exit(1);
}
const scenario = args.scenario.toLowerCase();
if (!["smoke", "load", "stress"].includes(scenario)) {
  console.error("Gunakan --scenario smoke|load|stress");
  process.exit(1);
}

const baseUrl = args["base-url"].replace(/\/$/, "");
const containers = [args["app-container"], args["db-container"]];
const tag = `${route}-${scenario}-r${args.run}`;
const outDir = resolve(args["out-dir"]);
for (const d of ["k6", "docker", "meta"]) mkdirSync(join(outDir, d), { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);

function docker(...cmdArgs) {
  return execFileSync("docker", cmdArgs, { encoding: "utf8" }).trim();
}

async function waitUntilReady(timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/${route}`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) return;
    } catch {
      /* belum siap */
    }
    await sleep(1000);
  }
  throw new Error(`Aplikasi tidak siap dalam ${timeoutMs / 1000} detik: ${baseUrl}`);
}

async function warmUp(count) {
  const slugs = JSON.parse(readFileSync(join(ROOT, "load-test", "k6", "slugs.json"), "utf8"));
  for (const slug of slugs.slice(0, count)) {
    await fetch(`${baseUrl}/${route}/${slug}`).then((r) => r.arrayBuffer());
    if (route === "csr") await fetch(`${baseUrl}/api/artikel/${slug}`).then((r) => r.arrayBuffer());
  }
}

// ---------- perekam docker stats ----------
const UNITS = { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4 };
function toMB(text) {
  const m = /([\d.]+)\s*([a-z]+)/i.exec(text.trim());
  if (!m) return NaN;
  return (Number(m[1]) * (UNITS[m[2].toLowerCase()] ?? 1)) / 1024 ** 2;
}

function startStatsRecorder(file) {
  const out = createWriteStream(file);
  out.write("ts_ms,container,cpu_pct,mem_used_mb,mem_limit_mb,mem_pct,pids\n");
  // Polling `docker stats --no-stream`: setiap panggilan menghitung delta CPU
  // baru (~1–2 detik per sampel). Mode streaming terbukti dapat mengulang
  // nilai lama/0 selama perekaman panjang, sehingga tidak dipakai.
  let running = true;
  const sampleOnce = () =>
    new Promise((resolveSample) => {
      const proc = spawn("docker", ["stats", "--no-stream", "--format", "{{json .}}", ...containers], {
        stdio: ["ignore", "pipe", "inherit"],
      });
      let text = "";
      proc.stdout.on("data", (chunk) => (text += chunk.toString("utf8")));
      proc.on("close", () => {
        const now = Date.now();
        for (const raw of text.split(/\r?\n/)) {
          const line = raw.trim();
          if (!line.startsWith("{")) continue;
          try {
            const s = JSON.parse(line);
            const [used, limit] = String(s.MemUsage).split("/");
            out.write(
              [
                now,
                s.Name,
                parseFloat(s.CPUPerc),
                toMB(used).toFixed(2),
                toMB(limit).toFixed(2),
                parseFloat(s.MemPerc),
                s.PIDs,
              ].join(",") + "\n",
            );
          } catch {
            /* abaikan baris tidak lengkap */
          }
        }
        resolveSample();
      });
    });
  const loop = (async () => {
    while (running) await sampleOnce();
  })();
  return async () => {
    running = false;
    await loop;
    await new Promise((r) => out.end(r));
  };
}

function inspect(name) {
  const json = JSON.parse(docker("inspect", name))[0];
  return {
    name,
    status: json.State.Status,
    oomKilled: json.State.OOMKilled,
    restartCount: json.RestartCount,
    exitCode: json.State.ExitCode,
    cpuLimit: json.HostConfig.NanoCpus / 1e9,
    memoryLimitMB: json.HostConfig.Memory / 1024 ** 2,
  };
}

function runK6() {
  const [bin, ...prefix] = args["k6-bin"].split(" ").filter(Boolean);
  const k6Args = [
    ...prefix,
    "run",
    "-e", `ROUTE=${route}`,
    "-e", `SCENARIO=${scenario}`,
    "-e", `BASE_URL=${args["k6-base-url"] ?? baseUrl}`,
    "-e", `SUMMARY=results/k6/${tag}-summary.json`,
    "--out", `csv=results/k6/${tag}.csv.gz`,
    "load-test/k6/rendering-test.js",
  ];
  log(`k6 ${k6Args.join(" ")}`);
  return new Promise((resolveRun) => {
    const proc = spawn(bin, k6Args, { cwd: ROOT, stdio: "inherit", shell: process.platform === "win32" });
    proc.on("exit", (code) => resolveRun(code ?? -1));
  });
}

async function main() {
  log(`Putaran ${tag} → ${baseUrl}`);

  if (!args["no-restart"]) {
    log(`Restart kontainer: ${containers.join(", ")}`);
    docker("restart", ...containers.slice().reverse());
  }
  await waitUntilReady();
  log(`Warm-up ${args.warmup} permintaan…`);
  await warmUp(Number(args.warmup));

  const stopStats = args["no-stats"] ? async () => {} : startStatsRecorder(join(outDir, "docker", `${tag}.csv`));
  await sleep(3000); // baseline idle singkat sebelum beban
  const startedAt = Date.now();
  const k6Exit = await runK6();
  const endedAt = Date.now();
  await sleep(3000);
  await stopStats();

  const meta = {
    tag,
    route,
    scenario,
    run: Number(args.run),
    baseUrl,
    startedAt,
    endedAt,
    k6ExitCode: k6Exit,
    containers: args["no-stats"] ? [] : containers.map(inspect),
  };
  writeFileSync(join(outDir, "meta", `${tag}.json`), JSON.stringify(meta, null, 2));
  const oom = meta.containers.filter((c) => c.oomKilled);
  log(`Selesai (k6 exit ${k6Exit}).${oom.length ? " PERINGATAN OOMKilled: " + oom.map((c) => c.name).join(", ") : ""}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
