"""
Analisis statistik komparasi CSR, SSR, dan ISR (Subbab 3.6, Tabel 3.4).

Alur per metrik:
  1. Statistik deskriptif (median sebagai ringkasan utama).
  2. Uji asumsi: Shapiro-Wilk (normalitas, per kelompok) dan Levene (homogenitas varians).
  3. Kedua asumsi terpenuhi (p >= 0,05)  -> One-Way ANOVA, post-hoc Tukey HSD.
     Salah satu tidak terpenuhi (p < 0,05) -> Kruskal-Wallis, post-hoc Dunn.
  4. H0 ditolak bila p uji utama < 0,05; post-hoc hanya dijalankan bila H0 ditolak.
  Metrik yang nilainya sama di semua pengulangan (mis. error rate 0%) hanya
  disajikan deskriptif.

Masukan (dihasilkan oleh skrip Node):
  results/summary/lighthouse_runs.csv   (n = 30 per rute)  -> rumusan masalah 1
  results/summary/server_runs.csv       (r = 5 per rute, skenario Load Test) -> rumusan masalah 2

Keluaran:
  results/summary/statistics_results.csv
  results/summary/statistics_report.md
  results/summary/capacity_planning_matrix.md   (draf, data untuk rumusan masalah 3)

Pemakaian:
  python -m venv .venv && .venv\\Scripts\\activate     (Windows)
  pip install -r analysis/requirements.txt
  python analysis/stats_analysis.py
"""

from __future__ import annotations

import argparse
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
import scikit_posthocs as sp
from scipy import stats

ROOT = Path(__file__).resolve().parent.parent
SUMMARY = ROOT / "results" / "summary"
ROUTES = ["csr", "ssr", "isr"]
ALPHA = 0.05

CLIENT_METRICS = {
    "lcp_ms": "LCP (ms)",
    "cls": "CLS",
    "tbt_ms": "TBT (ms) - proksi INP",
    "ttfb_ms": "TTFB (ms)",
}
SERVER_METRICS = {
    "throughput_rps": "Throughput (req/s)",
    "p95_ms": "P95 Latency (ms)",
    "error_rate_pct": "Error Rate (%)",
    "cpu_app_avg_pct": "CPU Next.js rata-rata (% dari batas)",
    "mem_app_avg_mb": "Memori Next.js rata-rata (MB)",
    "cpu_db_avg_pct": "CPU PostgreSQL rata-rata (% dari batas)",
    "mem_db_avg_mb": "Memori PostgreSQL rata-rata (MB)",
}

# Ambang kategori Core Web Vitals / Lighthouse (baik, perlu perbaikan)
CWV_THRESHOLDS = {
    "lcp_ms": (2500, 4000),
    "cls": (0.1, 0.25),
    "tbt_ms": (200, 600),
    "ttfb_ms": (800, 1800),
}


def cwv_category(metric: str, value: float) -> str:
    good, poor = CWV_THRESHOLDS[metric]
    if np.isnan(value):
        return "-"
    if value <= good:
        return "Baik"
    if value <= poor:
        return "Perlu Perbaikan"
    return "Buruk"


def fmt_p(p: float) -> str:
    if p is None or np.isnan(p):
        return "-"
    return "< 0,001" if p < 0.001 else f"{p:.4f}".replace(".", ",")


def safe_shapiro(values: np.ndarray) -> float:
    if len(values) < 3 or np.ptp(values) == 0:
        return float("nan")  # tidak dapat diuji -> dianggap asumsi tidak terpenuhi
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        return float(stats.shapiro(values).pvalue)


def analyse_metric(df: pd.DataFrame, metric: str, label: str, scope: str, p_adjust: str) -> dict:
    groups = {r: df.loc[df["route"] == r, metric].dropna().to_numpy(dtype=float) for r in ROUTES}
    groups = {r: v for r, v in groups.items() if len(v) > 0}
    row: dict = {"scope": scope, "metric": metric, "label": label}

    for r, v in groups.items():
        row[f"n_{r}"] = len(v)
        row[f"median_{r}"] = float(np.median(v))
        row[f"mean_{r}"] = float(np.mean(v))
        row[f"sd_{r}"] = float(np.std(v, ddof=1)) if len(v) > 1 else float("nan")
        row[f"q1_{r}"] = float(np.percentile(v, 25))
        row[f"q3_{r}"] = float(np.percentile(v, 75))
        row[f"shapiro_p_{r}"] = safe_shapiro(v)

    if len(groups) < 2:
        row["note"] = "kelompok kurang dari dua"
        return row

    all_values = np.concatenate(list(groups.values()))
    if np.ptp(all_values) == 0:
        row["note"] = "seluruh nilai sama, disajikan deskriptif"
        row["test"] = "-"
        return row

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        levene_p = float(stats.levene(*groups.values(), center="mean").pvalue)
    row["levene_p"] = levene_p

    normal = all((not np.isnan(row[f"shapiro_p_{r}"])) and row[f"shapiro_p_{r}"] >= ALPHA for r in groups)
    homogeneous = (not np.isnan(levene_p)) and levene_p >= ALPHA
    names = list(groups.keys())
    k, n = len(groups), len(all_values)

    if normal and homogeneous:
        res = stats.f_oneway(*groups.values())
        row.update(test="One-Way ANOVA", statistic=float(res.statistic), p_value=float(res.pvalue))
        # eta kuadrat
        grand = all_values.mean()
        ss_between = sum(len(v) * (v.mean() - grand) ** 2 for v in groups.values())
        ss_total = ((all_values - grand) ** 2).sum()
        row["effect_size"] = float(ss_between / ss_total) if ss_total else float("nan")
        row["effect_size_name"] = "eta^2"
        if res.pvalue < ALPHA:
            tukey = stats.tukey_hsd(*groups.values())
            row["posthoc"] = "Tukey HSD"
            for i in range(k):
                for j in range(i + 1, k):
                    row[f"posthoc_p_{names[i]}_vs_{names[j]}"] = float(tukey.pvalue[i, j])
    else:
        res = stats.kruskal(*groups.values())
        row.update(test="Kruskal-Wallis", statistic=float(res.statistic), p_value=float(res.pvalue))
        # epsilon kuadrat = H / ((n^2 - 1) / (n + 1))
        row["effect_size"] = float(res.statistic * (n + 1) / (n**2 - 1))
        row["effect_size_name"] = "epsilon^2"
        if res.pvalue < ALPHA:
            long = pd.DataFrame(
                [(r, x) for r, v in groups.items() for x in v], columns=["route", "value"]
            )
            dunn = sp.posthoc_dunn(long, val_col="value", group_col="route", p_adjust=p_adjust)
            row["posthoc"] = f"Dunn ({p_adjust})"
            for i in range(k):
                for j in range(i + 1, k):
                    row[f"posthoc_p_{names[i]}_vs_{names[j]}"] = float(dunn.loc[names[i], names[j]])

    row["significant"] = bool(row["p_value"] < ALPHA)
    row["assumption_normal"] = normal
    row["assumption_homogeneous"] = homogeneous
    return row


def markdown_table(results: list[dict]) -> str:
    lines = [
        "| Metrik | Median CSR | Median SSR | Median ISR | Normal? | Homogen? | Uji | Statistik | p | H0 ditolak? | Post-hoc (p) |",
        "|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    for r in results:
        med = [f"{r.get(f'median_{x}', float('nan')):.4g}" if f"median_{x}" in r else "-" for x in ROUTES]
        post = ", ".join(
            f"{key.replace('posthoc_p_', '').replace('_vs_', '-').upper()}={fmt_p(val)}"
            for key, val in r.items()
            if key.startswith("posthoc_p_")
        ) or "-"
        if r.get("note"):
            lines.append(f"| {r['label']} | {' | '.join(med)} | - | - | - | - | - | - | {r['note']} |")
            continue
        lines.append(
            f"| {r['label']} | {' | '.join(med)} | {'Ya' if r['assumption_normal'] else 'Tidak'} | "
            f"{'Ya' if r['assumption_homogeneous'] else 'Tidak'} | {r['test']} | {r['statistic']:.4f} | "
            f"{fmt_p(r['p_value'])} | {'Ya' if r['significant'] else 'Tidak'} | {post} |"
        )
    return "\n".join(lines)


def capacity_matrix(client: pd.DataFrame | None, server: pd.DataFrame | None, results: list[dict]) -> str:
    sig = {r["metric"]: r for r in results}
    lines = [
        "# Draf Matriks Perencanaan Kapasitas (Capacity Planning Matrix)",
        "",
        "Dihasilkan otomatis dari data pengujian. Kolom rekomendasi diisi peneliti berdasarkan analisis.",
        "",
        "| Aspek | CSR | SSR | ISR |",
        "|---|---|---|---|",
    ]
    if client is not None:
        for m, label in CLIENT_METRICS.items():
            cells = []
            for route in ROUTES:
                v = client.loc[client["route"] == route, m].dropna()
                cells.append(f"{v.median():.4g} ({cwv_category(m, v.median())})" if len(v) else "-")
            lines.append(f"| {label} - median (kategori) | {' | '.join(cells)} |")
            if m in sig and "p_value" in sig[m]:
                lines.append(f"| {label} - uji {sig[m]['test']} | p = {fmt_p(sig[m]['p_value'])} | | |")
    if server is not None:
        stress = server[server["scenario"] == "stress"]
        load = server[server["scenario"] == "load"]
        for col, label in [("saturation_vus", "Titik jenuh (VUs, median Stress Test)"),
                           ("breaking_vus", "Titik kegagalan (VUs, median Stress Test)")]:
            cells = []
            for route in ROUTES:
                v = pd.to_numeric(stress.loc[stress["route"] == route, col], errors="coerce").dropna()
                n_runs = int((stress["route"] == route).sum())
                cells.append(f"{v.median():.0f} ({len(v)}/{n_runs} putaran)" if len(v) else
                             ("tidak tercapai" if n_runs else "-"))
            lines.append(f"| {label} | {' | '.join(cells)} |")
        for m in ["throughput_rps", "p95_ms", "cpu_app_avg_pct", "mem_app_avg_mb"]:
            cells = []
            for route in ROUTES:
                v = load.loc[load["route"] == route, m].dropna()
                cells.append(f"{v.median():.4g}" if len(v) else "-")
            lines.append(f"| {SERVER_METRICS[m]} - median Load Test | {' | '.join(cells)} |")
    lines.append("| Rekomendasi volume lalu lintas | _(diisi)_ | _(diisi)_ | _(diisi)_ |")
    return "\n".join(lines) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--summary-dir", type=Path, default=SUMMARY)
    parser.add_argument("--server-scenario", default="load", help="skenario untuk uji statistik sisi peladen")
    parser.add_argument("--p-adjust", default="bonferroni", help="koreksi p-value uji Dunn (bonferroni/holm/...)")
    args = parser.parse_args()

    results: list[dict] = []
    client = server = None

    lh_file = args.summary_dir / "lighthouse_runs.csv"
    if lh_file.exists():
        client = pd.read_csv(lh_file)
        for m, label in CLIENT_METRICS.items():
            results.append(analyse_metric(client, m, label, "klien", args.p_adjust))
    else:
        print(f"[lewati] {lh_file} tidak ada")

    srv_file = args.summary_dir / "server_runs.csv"
    if srv_file.exists():
        server = pd.read_csv(srv_file)
        subset = server[server["scenario"] == args.server_scenario]
        for m, label in SERVER_METRICS.items():
            results.append(analyse_metric(subset, m, label, f"peladen ({args.server_scenario})", args.p_adjust))
    else:
        print(f"[lewati] {srv_file} tidak ada")

    if not results:
        raise SystemExit("Tidak ada data untuk dianalisis.")

    out_csv = args.summary_dir / "statistics_results.csv"
    pd.DataFrame(results).to_csv(out_csv, index=False)

    report = ["# Laporan Uji Statistik", "", f"alpha = {ALPHA}; Levene center = mean; Dunn p-adjust = {args.p_adjust}", ""]
    for scope in dict.fromkeys(r["scope"] for r in results):
        report += [f"## Metrik sisi {scope}", "", markdown_table([r for r in results if r["scope"] == scope]), ""]
    (args.summary_dir / "statistics_report.md").write_text("\n".join(report), encoding="utf-8")
    (args.summary_dir / "capacity_planning_matrix.md").write_text(
        capacity_matrix(client, server, results), encoding="utf-8"
    )

    print("\n".join(report))
    print(f"\nTersimpan: {out_csv}")


if __name__ == "__main__":
    main()
