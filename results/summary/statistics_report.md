# Laporan Uji Statistik

alpha = 0.05; Levene center = mean; Dunn p-adjust = bonferroni

## Metrik sisi klien

| Metrik | Median CSR | Median SSR | Median ISR | Normal? | Homogen? | Uji | Statistik | p | H0 ditolak? | Post-hoc (p) |
|---|---|---|---|---|---|---|---|---|---|---|
| LCP (ms) | 2237 | 2210 | 2212 | Tidak | Tidak | Kruskal-Wallis | 15.6602 | < 0,001 | Ya | CSR-SSR=0,0011, CSR-ISR=0,0033, SSR-ISR=1,0000 |
| CLS | 0 | 0 | 0 | - | - | - | - | - | - | seluruh nilai sama, disajikan deskriptif |
| TBT (ms) - proksi INP | 173 | 162.5 | 158.5 | Ya | Ya | One-Way ANOVA | 2.2096 | 0,1159 | Tidak | - |
| TTFB (ms) | 6 | 15 | 3 | Tidak | Ya | Kruskal-Wallis | 80.7548 | < 0,001 | Ya | CSR-SSR=< 0,001, CSR-ISR=< 0,001, SSR-ISR=< 0,001 |

## Metrik sisi peladen (load)

| Metrik | Median CSR | Median SSR | Median ISR | Normal? | Homogen? | Uji | Statistik | p | H0 ditolak? | Post-hoc (p) |
|---|---|---|---|---|---|---|---|---|---|---|
| Throughput (req/s) | 242.9 | 115.3 | 123.6 | Ya | Ya | One-Way ANOVA | 217185.0603 | < 0,001 | Ya | CSR-SSR=< 0,001, CSR-ISR=< 0,001, SSR-ISR=< 0,001 |
| P95 Latency (ms) | 34.24 | 180.1 | 15.6 | Ya | Ya | One-Way ANOVA | 2053.1246 | < 0,001 | Ya | CSR-SSR=< 0,001, CSR-ISR=< 0,001, SSR-ISR=< 0,001 |
| Error Rate (%) | 0 | 0 | 0 | - | - | - | - | - | - | seluruh nilai sama, disajikan deskriptif |
| CPU Next.js rata-rata (% dari batas) | 24.34 | 24.94 | 45.93 | Tidak | Tidak | Kruskal-Wallis | 10.8200 | 0,0045 | Ya | CSR-SSR=0,6880, CSR-ISR=0,0034, SSR-ISR=0,1209 |
| Memori Next.js rata-rata (MB) | 329.4 | 345.7 | 457.7 | Tidak | Tidak | Kruskal-Wallis | 10.8200 | 0,0045 | Ya | CSR-SSR=0,6880, CSR-ISR=0,0034, SSR-ISR=0,1209 |
| CPU PostgreSQL rata-rata (% dari batas) | 11.14 | 11.49 | 8.011 | Ya | Tidak | Kruskal-Wallis | 12.5000 | 0,0019 | Ya | CSR-SSR=0,2313, CSR-ISR=0,2313, SSR-ISR=0,0012 |
| Memori PostgreSQL rata-rata (MB) | 65.62 | 66.02 | 54.28 | Tidak | Ya | Kruskal-Wallis | 9.6200 | 0,0081 | Ya | CSR-SSR=1,0000, CSR-ISR=0,0486, SSR-ISR=0,0112 |
