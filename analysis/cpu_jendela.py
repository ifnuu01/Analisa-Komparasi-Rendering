"""
CPU Next.js per jendela 10 detik saat Stress Test: nilai tertinggi dan rata-rata.
Sumber angka baris "Rata-rata CPU >= 90%" pada Tabel 4.11 dan Gambar 4.11.

Letakkan di folder analysis/, lalu jalankan dari folder repo:
    analysis\\.venv\\Scripts\\python.exe analysis\\cpu_jendela.py
(butuh matplotlib: pip install matplotlib)

Masukan : results/docker/*.csv, results/meta/*.json, results/summary/windows/*.csv
Keluaran: ringkasan di terminal dan results/grafik/42-stress-cpu-tertinggi-dan-rata-rata.png
"""
import json
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.lines import Line2D

RES = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "results"
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else RES / "grafik"
RUTE = ["csr", "ssr", "isr"]
BATAS_VCPU = 1.5
WARNA = {"csr": "#2a78d6", "ssr": "#eb6834", "isr": "#1baf7a"}
GARIS = {"csr": "#1b5fb4", "ssr": "#c94a17", "isr": "#0f8a5e"}
INK, INK2, MUTED, GRID = "#0b0b0b", "#52514e", "#8a8984", "#e6e5e1"


def jendela(rute, putaran):
    """Gabungkan sampel docker stats ke jendela 10 detik yang sama dengan summarize-k6.mjs."""
    tag = f"{rute}-stress-r{putaran}"
    w = pd.read_csv(RES / "summary" / "windows" / f"{tag}.csv").sort_values("t_s").reset_index(drop=True)
    meta = json.loads((RES / "meta" / f"{tag}.json").read_text(encoding="utf-8"))
    d = pd.read_csv(RES / "docker" / f"{tag}.csv")
    d = d[(d.container == "portal-bench-app") & d.ts_ms.between(meta["startedAt"], meta["endedAt"])]
    cpu = d.cpu_pct / BATAS_VCPU
    awal = int(meta["startedAt"] / 1000)
    # Awal jendela = detik permintaan k6 pertama. Dicari dengan mencocokkan nilai tertinggi.
    for t0 in range(awal - 1, awal + 8):
        i = np.floor((d.ts_ms / 1000 - t0) / 10).astype(int)
        g = cpu.groupby(i).agg(["max", "mean"]).reindex(range(len(w)))
        if np.nanmax(np.abs(g["max"].to_numpy() - w.cpu_app_pct.to_numpy())) < 0.01:
            break
    else:
        raise SystemExit(f"Awal jendela tidak ditemukan: {tag}")
    w["tertinggi"], w["rata"] = g["max"].to_numpy(), g["mean"].to_numpy()
    w["rute"], w["putaran"] = rute, putaran
    w["kunjungan"] = w.rps / (2 if rute == "csr" else 1)
    return w[w.t_s < 600]  # jendela terakhir yang tidak penuh dibuang


J = pd.concat([jendela(r, k) for r in RUTE for k in range(1, 6)])


def pertama(kolom):
    """Jumlah VUs saat kolom pertama kali >= 90% pada setiap putaran."""
    for r in RUTE:
        v = []
        for k in range(1, 6):
            x = J[(J.rute == r) & (J.putaran == k)]
            y = x.loc[x[kolom] >= 90, "vus"]
            v.append(int(y.iloc[0]) if len(y) else None)
        ada = [a for a in v if a is not None]
        med = f"{np.median(ada):g}" if len(ada) == 5 else "tidak tercapai"
        print(f"  {r.upper()}: {v}  median: {med}")


print("VUs saat nilai CPU tertinggi per jendela pertama kali >= 90% (Tabel 3.3):")
pertama("tertinggi")
print("VUs saat rata-rata CPU per jendela pertama kali >= 90%:")
pertama("rata")
print("Rata-rata CPU pada 800-1.000 VUs, median lima putaran (%):")
t = J[J.vus >= 800].groupby(["rute", "putaran"]).rata.mean().groupby("rute").median()
print("  " + ", ".join(f"{r.upper()} {t[r]:.1f}" for r in RUTE))
c = J[J.rute == "csr"]
for a, b in ((500, 560), (560, 620)):
    s = c[c.vus.between(a, b)]
    print(f"Siklus kunjungan CSR pada {a}-{b} VUs (VUs / kunjungan per detik): median {(s.vus / s.kunjungan).median():.2f} detik")

plt.rcParams.update({
    "font.family": "DejaVu Sans", "font.size": 9, "axes.labelsize": 9, "axes.titlesize": 9,
    "xtick.labelsize": 8, "ytick.labelsize": 8, "legend.fontsize": 8.5, "legend.frameon": False,
    "axes.edgecolor": MUTED, "axes.labelcolor": INK2, "axes.linewidth": 0.8, "text.color": INK,
    "xtick.color": INK2, "ytick.color": INK2, "axes.spines.top": False, "axes.spines.right": False,
})
fig, axs = plt.subplots(1, 3, figsize=(5.78, 2.95), sharey=True, layout="constrained")
for ax, r in zip(axs, RUTE):
    g = J[J.rute == r].groupby("t_s").agg(
        v=("vus", "median"), t=("tertinggi", "median"), m=("rata", "median"), lo=("rata", "min"), hi=("rata", "max"))
    ax.axhline(90, color=INK2, lw=1, ls=(0, (4, 3)), zorder=1)
    ax.fill_between(g.v, g.lo, g.hi, color=WARNA[r], alpha=0.16, lw=0, zorder=2)
    ax.plot(g.v, g.t, color=GARIS[r], lw=1.1, ls=(0, (1.3, 1.3)), zorder=3)
    ax.plot(g.v, g.m, color=GARIS[r], lw=2.2, zorder=4)
    ax.set_title(r.upper(), fontweight="bold")
    ax.set(xlim=(170, 1030), ylim=(0, 115), yticks=range(0, 101, 20))
    ax.set_xticks([200, 600, 1000], ["200", "600", "1.000"])
    ax.set_xticks([400, 800], minor=True)
    ax.grid(axis="y", color=GRID, lw=0.7)
    ax.set_axisbelow(True)
axs[0].set_ylabel("CPU Next.js (% dari batas 1,5 vCPU)")
axs[1].set_xlabel("Jumlah virtual user (VU)")
fig.legend(handles=[
    Line2D([], [], color=INK2, lw=1.1, ls=(0, (1.3, 1.3)), label="nilai tertinggi"),
    Line2D([], [], color=INK2, lw=2.2, label="rata-rata"),
    Line2D([], [], color=INK2, lw=1, ls=(0, (4, 3)), label="ambang jenuh CPU = 90%"),
], loc="outside upper center", ncols=3, handlelength=2.4)
nama = OUT / "42-stress-cpu-tertinggi-dan-rata-rata.png"
fig.savefig(nama, dpi=300, bbox_inches="tight", facecolor="white")
print("Gambar disimpan:", nama.name)