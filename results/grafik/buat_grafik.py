"""
Grafik Bab IV dari hasil uji resmi 21 November 2026.
Jalankan dari folder repo:
    analysis\\.venv\\Scripts\\python.exe results\\grafik\\buat_grafik.py
Masukan : results/summary/lighthouse_runs.csv, server_runs.csv, windows/*.csv
Keluaran: results/grafik/*.png (300 dpi, lebar 16 cm)
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.ticker import FuncFormatter

RES = Path(__file__).resolve().parents[1]
OUT = RES / "grafik"
SUM = RES / "summary"

R = ["csr", "ssr", "isr"]
LABEL = {"csr": "CSR", "ssr": "SSR", "isr": "ISR"}
# Palet kategori tervalidasi (3 slot pertama, lolos semua pasangan CVD)
COLOR = {"csr": "#2a78d6", "ssr": "#eb6834", "isr": "#1baf7a"}
MARKER = {"csr": "o", "ssr": "s", "isr": "^"}
LINE = {"csr": "-", "ssr": "--", "isr": ":"}
HATCH = {"csr": "", "ssr": "///", "isr": "..."}
INK, INK2, MUTED, GRID = "#0b0b0b", "#52514e", "#8a8984", "#e6e5e1"

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 9.5,
    "axes.edgecolor": MUTED, "axes.labelcolor": INK2, "axes.linewidth": 0.8,
    "xtick.color": INK2, "ytick.color": INK2, "text.color": INK,
    "axes.spines.top": False, "axes.spines.right": False,
    "axes.grid": True, "axes.grid.axis": "y", "grid.color": GRID, "grid.linewidth": 0.7,
    "axes.axisbelow": True, "hatch.color": "white", "hatch.linewidth": 0.9,
    "legend.frameon": False, "savefig.facecolor": "white", "figure.facecolor": "white",
})
W = 6.3  # inci, ~16 cm


def idn(x, d=0):
    s = f"{x:,.{d}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


AXFMT = FuncFormatter(lambda v, _: idn(v, 0 if float(v).is_integer() else 1))


def save(fig, name):
    fig.savefig(OUT / f"{name}.png", dpi=300, bbox_inches="tight")
    plt.close(fig)
    print("ok", name)


def threshold(ax, y, text):
    # Keterangan ambang masuk legenda (di atas area plot) agar tidak menimpa data.
    ax.axhline(y, color=INK2, lw=1, ls=(0, (4, 3)), zorder=1, label=text)


def top_legend(ax, ncols=4):
    ax.legend(loc="lower left", bbox_to_anchor=(0, 1.01), ncols=ncols, handlelength=2.6,
              borderaxespad=0, fontsize=8.5)


def end_labels(ax, ends, min_gap):
    """Label langsung di ujung garis, digeser agar tidak bertumpuk."""
    ends = sorted(ends, key=lambda e: e[2])
    ys = [e[2] for e in ends]
    for i in range(1, len(ys)):
        ys[i] = max(ys[i], ys[i - 1] + min_gap)
    for (r, x, _), y in zip(ends, ys):
        ax.annotate(LABEL[r], xy=(x, y), xytext=(6, 0), textcoords="offset points",
                    va="center", fontsize=9, fontweight="bold", color=INK)


# ---------------------------------------------------------------- sisi klien
lh = pd.read_csv(SUM / "lighthouse_runs.csv")


def box_metric(col, ylabel, name, thr=None, thr_text=None, d=0):
    fig, ax = plt.subplots(figsize=(W, 3.5))
    data = [lh.loc[lh.route == r, col].to_numpy() for r in R]
    bp = ax.boxplot(data, positions=range(3), widths=0.5, patch_artist=True, showfliers=False,
                    whis=(0, 100), medianprops={"lw": 2}, whiskerprops={"lw": 1}, capprops={"lw": 1})
    rng = np.random.default_rng(7)
    for i, r in enumerate(R):
        c = COLOR[r]
        bp["boxes"][i].set(facecolor=c + "2e", edgecolor=c, lw=1.4, hatch=None)
        bp["medians"][i].set(color=c)
        for k in (2 * i, 2 * i + 1):
            bp["whiskers"][k].set(color=c)
            bp["caps"][k].set(color=c)
        x = i + rng.uniform(-0.13, 0.13, len(data[i]))
        ax.scatter(x, data[i], s=16, marker=MARKER[r], color=c, alpha=0.75,
                   edgecolor="white", linewidth=0.5, zorder=3)
        med = np.median(data[i])
        ax.annotate(f"median {idn(med, d)}", xy=(i, data[i].max()), xytext=(0, 5),
                    textcoords="offset points", ha="center", va="bottom", fontsize=8.5, color=INK2)
    # Garis batas hanya digambar bila dekat rentang data (agar sumbu tidak terlalu memampat).
    if thr is not None and thr <= 1.6 * max(x.max() for x in data):
        threshold(ax, thr, thr_text)
        top_legend(ax)
    ax.margins(y=0.12)
    ax.set_xticks(range(3), [LABEL[r] for r in R], fontsize=10, fontweight="bold", color=INK)
    ax.set_xlim(-0.6, 2.6)
    ax.set_ylabel(ylabel)
    ax.yaxis.set_major_formatter(AXFMT)
    save(fig, name)


box_metric("lcp_ms", "LCP (ms)", "01-lighthouse-lcp", 2500, "batas kategori Baik = 2.500 ms")
box_metric("tbt_ms", "TBT (ms)", "02-lighthouse-tbt", 200, "batas kategori Baik = 200 ms")
box_metric("ttfb_ms", "TTFB (ms)", "03-lighthouse-ttfb")

# ---------------------------------------------------------------- sisi peladen: deret waktu
def windows(route, scen, col):
    fr = [pd.read_csv(SUM / "windows" / f"{route}-{scen}-r{k}.csv") for k in range(1, 6)]
    n = min(len(f) for f in fr)
    # Jendela terakhir yang tidak penuh (permintaan < 50% median) dibuang: bukan pengukuran utuh.
    req = np.median([f["requests"].to_numpy()[:n] for f in fr], axis=0)
    while n > 1 and req[n - 1] < 0.5 * np.median(req[max(0, n - 6):n - 1]):
        n -= 1
    vus = np.median([f["vus"].to_numpy()[:n] for f in fr], axis=0)
    y = np.array([f[col].to_numpy()[:n] for f in fr], dtype=float)
    cut = int(np.argmax(vus)) + 1  # buang fase ramp-down
    return vus[:cut], np.median(y, 0)[:cut], y.min(0)[:cut], y.max(0)[:cut]


def line_vs_vu(scen, col, ylabel, name, thr=None, thr_text=None, ylim=None):
    fig, ax = plt.subplots(figsize=(W, 3.6))
    ends = []
    for r in R:
        x, med, lo, hi = windows(r, scen, col)
        ax.fill_between(x, lo, hi, color=COLOR[r], alpha=0.13, lw=0)
        ax.plot(x, med, color=COLOR[r], lw=2, ls=LINE[r], marker=MARKER[r], markevery=max(1, len(x) // 8),
                ms=6, markeredgecolor="white", markeredgewidth=0.8, label=LABEL[r], zorder=3)
        ends.append((r, x[-1], med[-1]))
    if thr is not None:
        threshold(ax, thr, thr_text)
    if ylim:
        ax.set_ylim(*ylim)
    lo_, hi_ = ax.get_ylim()
    end_labels(ax, ends, (hi_ - lo_) * 0.06)
    ax.set_xlabel("Jumlah virtual user (VU)")
    ax.set_ylabel(ylabel)
    ax.xaxis.set_major_formatter(AXFMT)
    ax.yaxis.set_major_formatter(AXFMT)
    top_legend(ax)
    save(fig, name)


line_vs_vu("stress", "p95_ms", "P95 latensi (ms)", "04-stress-p95-vs-vu", 2000, "ambang jenuh P95 = 2.000 ms")
line_vs_vu("stress", "cpu_app_pct", "CPU Next.js (% dari batas 1,5 vCPU)", "05-stress-cpu-app-vs-vu",
           90, "ambang jenuh CPU = 90%", (0, 115))
line_vs_vu("load", "p95_ms", "P95 latensi (ms)", "06-load-p95-vs-vu")
line_vs_vu("load", "cpu_app_pct", "CPU Next.js (% dari batas 1,5 vCPU)", "07-load-cpu-app-vs-vu",
           90, "ambang jenuh CPU = 90%", (0, 100))

# ---------------------------------------------------------------- sisi peladen: per putaran
sr = pd.read_csv(SUM / "server_runs.csv")
load = sr[sr.scenario == "load"]
stress = sr[sr.scenario == "stress"]


def bars(ax, df, col, ylabel, d=1):
    rng = np.random.default_rng(3)
    for i, r in enumerate(R):
        v = df.loc[df.route == r, col].to_numpy(dtype=float)
        med = np.median(v)
        ax.bar(i, med, width=0.58, color=COLOR[r], hatch=HATCH[r], edgecolor="white", lw=0, zorder=2)
        ax.scatter(i + rng.uniform(-0.12, 0.12, len(v)), v, s=14, facecolor="white", edgecolor=INK,
                   linewidth=0.8, zorder=4)
        ax.annotate(idn(med, d), xy=(i, max(med, v.max())), xytext=(0, 4), textcoords="offset points",
                    ha="center", va="bottom", fontsize=8.5, color=INK)
    ax.set_xticks(range(3), [LABEL[r] for r in R], fontweight="bold", color=INK)
    ax.set_ylabel(ylabel)
    ax.yaxis.set_major_formatter(AXFMT)
    ax.margins(y=0.15)


fig, ax = plt.subplots(figsize=(W * 0.62, 3.3))
bars(ax, load, "throughput_rps", "Throughput (permintaan/detik)")
save(fig, "08-load-throughput")

fig, ax = plt.subplots(figsize=(W * 0.62, 3.3))
bars(ax, load, "p95_ms", "P95 latensi (ms)")
save(fig, "09-load-p95")

fig, axs = plt.subplots(2, 2, figsize=(W, 5.0))
for ax, (col, lab, d) in zip(axs.flat, [
        ("cpu_app_avg_pct", "CPU Next.js (% dari batas)", 1),
        ("mem_app_avg_mb", "Memori Next.js (MB)", 0),
        ("cpu_db_avg_pct", "CPU PostgreSQL (% dari batas)", 1),
        ("mem_db_avg_mb", "Memori PostgreSQL (MB)", 0)]):
    bars(ax, load, col, lab, d)
fig.tight_layout(h_pad=1.6, w_pad=2.0)
save(fig, "10-load-sumber-daya")

fig, ax = plt.subplots(figsize=(W * 0.62, 3.3))
bars(ax, stress, "saturation_vus", "Titik jenuh (VU)", 0)
save(fig, "11-stress-titik-jenuh")

# ---------------------------------------------------------------- komposisi cache ISR
isr = sr[sr.route == "isr"]
fig, ax = plt.subplots(figsize=(W, 1.9))
rows = [("Load\n(50→200 VU)", isr[isr.scenario == "load"]), ("Stress\n(200→1.000 VU)", isr[isr.scenario == "stress"])]
seg = [("isr_hit_pct", "HIT (dari cache)", "#1baf7a", ""), ("isr_stale_pct", "STALE (lama, diregenerasi)", "#b8e6d2", "///"),
       ("isr_miss_pct", "MISS", "#52514e", "")]
for j, (name, df) in enumerate(rows):
    left = 0.0
    for col, lab, c, h in seg:
        v = float(np.median(df[col]))
        if v <= 0:
            continue
        ax.barh(j, v, left=left, height=0.55, color=c, hatch=h, edgecolor="white", lw=2,
                label=lab if j == 0 else None)
        if v >= 6:
            ax.text(left + v / 2, j, f"{idn(v, 1)}%", ha="center", va="center", fontsize=9,
                    color="white" if c == "#1baf7a" else INK, fontweight="bold")
        left += v
ax.set_yticks(range(len(rows)), [n for n, _ in rows])
ax.invert_yaxis()
ax.set_xlim(0, 100)
ax.set_xlabel("Porsi respons halaman ISR (%), median 5 putaran")
ax.grid(axis="y", visible=False)
ax.grid(axis="x", visible=True)
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.45), ncols=3)
save(fig, "12-isr-komposisi-cache")



# =====================================================================
# TAMBAHAN: semua grafik lain yang bisa dibuat dari hasil uji
# =====================================================================
import json
from matplotlib.patches import Patch

# ---------------------------------------------------------------- klien: metrik pelengkap
box_metric("fcp_ms", "FCP (ms)", "13-lighthouse-fcp", 1800, "batas kategori Baik = 1.800 ms")
box_metric("speed_index_ms", "Speed Index (ms)", "14-lighthouse-speed-index", 3400, "batas kategori Baik = 3.400 ms")
box_metric("performance_score", "Skor performa Lighthouse", "15-lighthouse-skor", 90, "batas kategori Baik = 90")


def per_iter(col, ylabel, name, thr=None, thr_text=None):
    fig, ax = plt.subplots(figsize=(W, 3.4))
    ends = []
    for r in R:
        g = lh[lh.route == r].sort_values("run")
        ax.plot(g["run"], g[col], color=COLOR[r], lw=1.6, ls=LINE[r], marker=MARKER[r], ms=4.5,
                markeredgecolor="white", markeredgewidth=0.6, label=LABEL[r])
        ends.append((r, g["run"].iloc[-1], g[col].iloc[-1]))
    if thr is not None:
        threshold(ax, thr, thr_text)
    lo_, hi_ = ax.get_ylim()
    end_labels(ax, ends, (hi_ - lo_) * 0.07)
    ax.set_xlabel("Iterasi audit ke-")
    ax.set_xticks([1, 5, 10, 15, 20, 25, 30])
    ax.set_ylabel(ylabel)
    ax.yaxis.set_major_formatter(AXFMT)
    top_legend(ax)
    save(fig, name)


per_iter("lcp_ms", "LCP (ms)", "16-lighthouse-lcp-per-iterasi", 2500, "batas kategori Baik = 2.500 ms")
per_iter("tbt_ms", "TBT (ms)", "17-lighthouse-tbt-per-iterasi", 200, "batas kategori Baik = 200 ms")

fig, axs = plt.subplots(2, 3, figsize=(W, 4.6))
for ax, (col, lab, d) in zip(axs.flat, [
        ("lcp_ms", "LCP (ms)", 0), ("fcp_ms", "FCP (ms)", 0), ("speed_index_ms", "Speed Index (ms)", 0),
        ("tbt_ms", "TBT (ms)", 0), ("ttfb_ms", "TTFB (ms)", 0), ("performance_score", "Skor performa", 0)]):
    bars(ax, lh, col, lab, d)
    ax.yaxis.label.set_size(8.5)
    ax.tick_params(labelsize=8)
fig.tight_layout(h_pad=1.4, w_pad=1.2)
save(fig, "18-lighthouse-ringkasan-median")

# ---------------------------------------------------------------- data dari ringkasan k6
rows = []
for f in sorted((RES / "k6").glob("*-summary.json")):
    route, scen, run = f.name[: -len("-summary.json")].split("-")
    m = json.loads(f.read_text(encoding="utf-8"))["metrics"]
    it, rx = m["iterations"]["values"], m["data_received"]["values"]
    rows.append({"route": route, "scenario": scen, "run": int(run[1:]),
                 "visits_ps": it["rate"], "kb_visit": rx["count"] / it["count"] / 1024,
                 "mbps": rx["rate"] * 8 / 1e6})
k6s = pd.DataFrame(rows)


def single(df, col, ylabel, name, d=1, wide=0.62):
    fig, ax = plt.subplots(figsize=(W * wide, 3.3))
    bars(ax, df, col, ylabel, d)
    save(fig, name)


def grid4(df, cols, name):
    fig, axs = plt.subplots(2, 2, figsize=(W, 5.0))
    for ax, (col, lab, d) in zip(axs.flat, cols):
        bars(ax, df, col, lab, d)
    fig.tight_layout(h_pad=1.6, w_pad=2.0)
    save(fig, name)


def doc_api(df, name):
    items = [("CSR\ndokumen", "csr", "p95_document_ms", COLOR["csr"], HATCH["csr"]),
             ("CSR\nAPI", "csr", "p95_api_ms", "#86b6ef", "xx"),
             ("SSR\ndokumen", "ssr", "p95_document_ms", COLOR["ssr"], HATCH["ssr"]),
             ("ISR\ndokumen", "isr", "p95_document_ms", COLOR["isr"], HATCH["isr"])]
    fig, ax = plt.subplots(figsize=(W * 0.78, 3.4))
    rng = np.random.default_rng(5)
    for i, (lab, r, col, c, h) in enumerate(items):
        v = df.loc[df.route == r, col].to_numpy(dtype=float)
        med = np.median(v)
        ax.bar(i, med, width=0.6, color=c, hatch=h, edgecolor="white", lw=0, zorder=2)
        ax.scatter(i + rng.uniform(-0.12, 0.12, len(v)), v, s=14, facecolor="white", edgecolor=INK, lw=0.8, zorder=4)
        ax.annotate(idn(med, 1), xy=(i, max(med, v.max())), xytext=(0, 4), textcoords="offset points",
                    ha="center", va="bottom", fontsize=8.5)
    ax.set_xticks(range(len(items)), [t[0] for t in items], fontweight="bold", color=INK)
    ax.set_ylabel("P95 latensi (ms)")
    ax.yaxis.set_major_formatter(AXFMT)
    ax.margins(y=0.15)
    save(fig, name)


RES_AVG = [("cpu_app_avg_pct", "CPU Next.js (% dari batas)", 1), ("mem_app_avg_mb", "Memori Next.js (MB)", 0),
           ("cpu_db_avg_pct", "CPU PostgreSQL (% dari batas)", 1), ("mem_db_avg_mb", "Memori PostgreSQL (MB)", 0)]
RES_MAX = [("cpu_app_max_pct", "CPU Next.js puncak (%)", 1), ("mem_app_max_mb", "Memori Next.js puncak (MB)", 0),
           ("cpu_db_max_pct", "CPU PostgreSQL puncak (%)", 1), ("mem_db_max_mb", "Memori PostgreSQL puncak (MB)", 0)]

# ---------------------------------------------------------------- load: per putaran
kl, ks = k6s[k6s.scenario == "load"], k6s[k6s.scenario == "stress"]
single(kl, "visits_ps", "Kunjungan halaman per detik", "19-load-kunjungan-per-detik")
doc_api(load, "20-load-p95-dokumen-vs-api")
single(load, "avg_ms", "Rata-rata latensi (ms)", "21-load-rata-rata-latensi")
single(kl, "kb_visit", "Data diterima per kunjungan (KB)", "22-ukuran-respons-per-kunjungan")
single(kl, "mbps", "Lalu lintas dari peladen (Mbit/s)", "23-load-lalu-lintas-jaringan")
grid4(load, RES_MAX, "24-load-sumber-daya-puncak")

# ---------------------------------------------------------------- stress: per putaran
single(stress, "throughput_rps", "Throughput (permintaan/detik)", "25-stress-throughput")
single(ks, "visits_ps", "Kunjungan halaman per detik", "26-stress-kunjungan-per-detik")
single(stress, "p95_ms", "P95 latensi seluruh uji (ms)", "27-stress-p95")
doc_api(stress, "28-stress-p95-dokumen-vs-api")
single(ks, "mbps", "Lalu lintas dari peladen (Mbit/s)", "29-stress-lalu-lintas-jaringan")
grid4(stress, RES_AVG, "30-stress-sumber-daya-rata-rata")
grid4(stress, RES_MAX, "31-stress-sumber-daya-puncak")

# ---------------------------------------------------------------- deret waktu tambahan
line_vs_vu("stress", "rps", "Throughput (permintaan/detik)", "32-stress-throughput-vs-vu")
line_vs_vu("stress", "cpu_db_pct", "CPU PostgreSQL (% dari batas 0,5 vCPU)", "33-stress-cpu-db-vs-vu")
line_vs_vu("stress", "mem_app_mb", "Memori Next.js (MB)", "34-stress-memori-app-vs-vu")
line_vs_vu("stress", "mem_db_mb", "Memori PostgreSQL (MB)", "35-stress-memori-db-vs-vu")
line_vs_vu("load", "rps", "Throughput (permintaan/detik)", "36-load-throughput-vs-vu")
line_vs_vu("load", "cpu_db_pct", "CPU PostgreSQL (% dari batas 0,5 vCPU)", "37-load-cpu-db-vs-vu")
line_vs_vu("load", "mem_app_mb", "Memori Next.js (MB)", "38-load-memori-app-vs-vu")

# ---------------------------------------------------------------- ISR: cache per jendela & per putaran
fig, axs = plt.subplots(1, 2, figsize=(W, 3.2), sharey=True)
for ax, scen, title in zip(axs, ["load", "stress"], ["Load (50→200 VU)", "Stress (200→1.000 VU)"]):
    fr = [pd.read_csv(OUT / "data" / f"isr-cache-{scen}-r{k}.csv") for k in range(1, 6)]
    n = min(len(f) for f in fr)
    tot = np.median([(f.hit + f.stale + f.miss).to_numpy()[:n] for f in fr], axis=0)
    while n > 1 and tot[n - 1] < 0.5 * np.median(tot[max(0, n - 6):n - 1]):
        n -= 1
    vus = np.median([f.vus.to_numpy()[:n] for f in fr], axis=0)
    y = np.array([f.hit_pct.to_numpy()[:n] for f in fr])
    ax.fill_between(vus, y.min(0), y.max(0), color=COLOR["isr"], alpha=0.15, lw=0)
    ax.plot(vus, np.median(y, 0), color=COLOR["isr"], lw=2, marker="^", markevery=max(1, n // 8), ms=6,
            markeredgecolor="white")
    ax.set_title(title, fontsize=9.5, color=INK, loc="left")
    ax.set_xlabel("Jumlah virtual user (VU)")
    ax.xaxis.set_major_formatter(AXFMT)
    ax.set_ylim(0, 100)
axs[0].set_ylabel("Porsi respons HIT ISR (%)")
fig.tight_layout(w_pad=1.5)
save(fig, "39-isr-hit-vs-vu")

fig, ax = plt.subplots(figsize=(W, 3.6))
labels = []
j = 0
for scen, nm in [("load", "Load"), ("stress", "Stress")]:
    for _, row in isr[isr.scenario == scen].sort_values("run").iterrows():
        left = 0.0
        for col, lab, c, h in seg:
            v = float(row[col])
            if v <= 0:
                continue
            ax.barh(j, v, left=left, height=0.62, color=c, hatch=h, edgecolor="white", lw=1.5,
                    label=lab if j == 0 else None)
            if v >= 8:
                ax.text(left + v / 2, j, f"{idn(v, 1)}%", ha="center", va="center", fontsize=8,
                        color="white" if c == "#1baf7a" else INK, fontweight="bold")
            left += v
        labels.append(f"{nm} putaran {int(row['run'])}")
        j += 1
ax.set_yticks(range(j), labels, fontsize=8.5)
ax.invert_yaxis()
ax.set_xlim(0, 100)
ax.set_xlabel("Porsi respons halaman ISR (%)")
ax.grid(axis="y", visible=False)
ax.grid(axis="x", visible=True)
ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.16), ncols=3)
save(fig, "40-isr-komposisi-cache-per-putaran")

# ---------------------------------------------------------------- statistik: ukuran efek
st = pd.read_csv(SUM / "statistics_results.csv").dropna(subset=["effect_size"])
st = st.iloc[::-1].reset_index(drop=True)
fig, ax = plt.subplots(figsize=(W, 0.36 * len(st) + 0.9))
for i, row in st.iterrows():
    sig = str(row["significant"]).strip().lower() in ("true", "1", "ya", "yes")
    ax.barh(i, row["effect_size"], height=0.6, color="#2a78d6" if sig else "white",
            edgecolor="#2a78d6", lw=1.2, zorder=2)
    p = row["p_value"]
    ptxt = "p < 0,001" if p < 0.001 else f"p = {idn(p, 3)}"
    ax.annotate(f"{idn(row['effect_size'], 3)}  ({ptxt})", xy=(row["effect_size"], i), xytext=(4, 0),
                textcoords="offset points", va="center", fontsize=8, color=INK2)
ax.set_yticks(range(len(st)), [f"{str(s)[:1].upper() + str(s)[1:]}: {l} [{n}]" for s, l, n in
                               zip(st["scope"], st["label"], st["effect_size_name"])], fontsize=8)
ax.set_xlim(0, 1.2)
ax.set_xlabel("Ukuran efek (0 = tidak ada, 1 = sangat besar)")
ax.grid(axis="y", visible=False)
ax.grid(axis="x", visible=True)
ax.legend(handles=[Patch(facecolor="#2a78d6", edgecolor="#2a78d6", label="H0 ditolak (p < 0,05)"),
                   Patch(facecolor="white", edgecolor="#2a78d6", label="H0 diterima")],
          loc="lower left", bbox_to_anchor=(0, 1.01), ncols=2, fontsize=8.5)
save(fig, "41-statistik-ukuran-efek")
