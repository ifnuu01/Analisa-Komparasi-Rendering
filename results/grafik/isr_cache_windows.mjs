// Porsi HIT/STALE/MISS ISR per jendela 10 detik dari data mentah k6 (results/k6/isr-*.csv.gz).
// Keluaran: results/grafik/data/isr-cache-<skenario>-r<n>.csv  (t_s, vus, hit, stale, miss, hit_pct)
// Pemakaian (dari folder repo): node results/grafik/isr_cache_windows.mjs
import { createReadStream, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { createGunzip } from "node:zlib";

const RES = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(RES, "grafik", "data");
mkdirSync(OUT, { recursive: true });
const WINDOW = 10;

for (const scen of ["load", "stress"]) {
  for (let run = 1; run <= 5; run++) {
    const file = join(RES, "k6", `isr-${scen}-r${run}.csv.gz`);
    const rl = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
    const win = new Map();
    let t0 = Infinity;
    const get = (w) => win.get(w) ?? win.set(w, { hit: 0, stale: 0, miss: 0, vus: 0 }).get(w);
    const rows = [];
    let first = true;
    for await (const line of rl) {
      if (first) { first = false; continue; }
      const c = line.split(",", 3);
      const name = c[0];
      if (name !== "isr_cache_hit" && name !== "isr_cache_stale" && name !== "isr_cache_miss" && name !== "vus" && name !== "http_reqs") continue;
      const ts = Number(c[1]);
      rows.push([name, ts, Number(c[2])]);
      if (name === "http_reqs" && ts < t0) t0 = ts;
    }
    for (const [name, ts, v] of rows) {
      if (name === "http_reqs") continue;
      const w = Math.floor((ts - t0) / WINDOW);
      if (w < 0) continue;
      const o = get(w);
      if (name === "vus") o.vus = Math.max(o.vus, v);
      else if (name === "isr_cache_hit") o.hit += v;
      else if (name === "isr_cache_stale") o.stale += v;
      else o.miss += v;
    }
    const lines = ["t_s,vus,hit,stale,miss,hit_pct"];
    for (const w of [...win.keys()].sort((a, b) => a - b)) {
      const o = win.get(w);
      const tot = o.hit + o.stale + o.miss;
      if (!tot) continue;
      lines.push([w * WINDOW, o.vus, o.hit, o.stale, o.miss, ((o.hit / tot) * 100).toFixed(2)].join(","));
    }
    writeFileSync(join(OUT, `isr-cache-${scen}-r${run}.csv`), lines.join("\n") + "\n");
    console.log(`ok isr-cache-${scen}-r${run}: ${lines.length - 1} jendela`);
  }
}
