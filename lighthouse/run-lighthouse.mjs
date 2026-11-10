#!/usr/bin/env node
/**
 * Fase sisi klien (Bab 3.6): audit Google Lighthouse CI pada Halaman Detail
 * Artikel saat peladen idle, n = 30 iterasi per rute.
 *
 * Konfigurasi Lighthouse = bawaan (preset perangkat seluler, simulated
 * throttling: jaringan 4G lambat + perlambatan CPU 4x), identik untuk ketiga rute.
 *
 * Contoh (dari perangkat penguji):
 *   node lighthouse/run-lighthouse.mjs --route csr
 *   node lighthouse/run-lighthouse.mjs --route ssr --restart      (restart kontainer via DOCKER_HOST)
 *   node lighthouse/run-lighthouse.mjs --route isr --runs 30 --base-url http://192.168.10.1:3000
 *
 * Keluaran: results/lighthouse/<route>/  (laporan JSON + HTML + manifest.json)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, rmSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values: args } = parseArgs({
  options: {
    route: { type: "string" },
    runs: { type: "string", default: "30" },
    slug: { type: "string" },
    "base-url": { type: "string", default: "http://192.168.10.1:3000" },
    restart: { type: "boolean", default: false },
    "app-container": { type: "string", default: "portal-bench-app" },
    "db-container": { type: "string", default: "portal-bench-db" },
    "out-dir": { type: "string", default: join(ROOT, "results", "lighthouse") },
  },
});

const route = args.route?.toLowerCase();
if (!["csr", "ssr", "isr"].includes(route ?? "")) {
  console.error("Gunakan --route csr|ssr|isr");
  process.exit(1);
}
const baseUrl = args["base-url"].replace(/\/$/, "");
// Slug yang sama untuk ketiga rute (default: slug pertama hasil seed).
const slug = args.slug ?? JSON.parse(readFileSync(join(ROOT, "load-test", "k6", "slugs.json"), "utf8"))[0];
const url = `${baseUrl}/${route}/${slug}`;
const outDir = join(resolve(args["out-dir"]), route);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);

async function waitUntilReady(timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(5000) })).ok) return;
    } catch {
      /* belum siap */
    }
    await sleep(1000);
  }
  throw new Error(`Aplikasi tidak siap: ${url}`);
}

function lhci(cliArgs) {
  const res = spawnSync("npx", ["lhci", ...cliArgs], {
    cwd: ROOT,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (res.status !== 0) throw new Error(`lhci ${cliArgs[0]} gagal (exit ${res.status})`);
}

async function main() {
  if (args.restart) {
    log(`Restart kontainer ${args["db-container"]}, ${args["app-container"]}`);
    execFileSync("docker", ["restart", args["db-container"], args["app-container"]], { stdio: "inherit" });
  }
  await waitUntilReady();

  log("Warm-up rute…");
  for (let i = 0; i < 5; i++) {
    await fetch(url).then((r) => r.arrayBuffer());
    if (route === "csr") await fetch(`${baseUrl}/api/artikel/${slug}`).then((r) => r.arrayBuffer());
  }

  rmSync(join(ROOT, ".lighthouseci"), { recursive: true, force: true });
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  log(`Lighthouse CI ${args.runs}x → ${url}`);
  lhci([
    "collect",
    `--url=${url}`,
    `--numberOfRuns=${args.runs}`,
    "--settings.chromeFlags=--headless=new --no-first-run --disable-extensions",
  ]);
  lhci(["upload", "--target=filesystem", `--outputDir=${outDir}`]);
  log(`Selesai. Laporan di ${outDir}. Lanjutkan dengan: npm run lh:extract`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
