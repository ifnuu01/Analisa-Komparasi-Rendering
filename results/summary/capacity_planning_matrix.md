# Draf Matriks Perencanaan Kapasitas (Capacity Planning Matrix)

Dihasilkan otomatis dari data pengujian. Kolom rekomendasi diisi peneliti berdasarkan analisis.

| Aspek | CSR | SSR | ISR |
|---|---|---|---|
| LCP (ms) - median (kategori) | 2237 (Baik) | 2210 (Baik) | 2212 (Baik) |
| LCP (ms) - uji Kruskal-Wallis | p = < 0,001 | | |
| CLS - median (kategori) | 0 (Baik) | 0 (Baik) | 0 (Baik) |
| TBT (ms) - proksi INP - median (kategori) | 173 (Baik) | 162.5 (Baik) | 158.5 (Baik) |
| TBT (ms) - proksi INP - uji One-Way ANOVA | p = 0,1159 | | |
| TTFB (ms) - median (kategori) | 6 (Baik) | 15 (Baik) | 3 (Baik) |
| TTFB (ms) - uji Kruskal-Wallis | p = < 0,001 | | |
| Titik jenuh (VUs, median Stress Test) | 585 (5/5 putaran) | 438 (5/5 putaran) | 211 (5/5 putaran) |
| Titik kegagalan (VUs, median Stress Test) | tidak tercapai | tidak tercapai | tidak tercapai |
| Throughput (req/s) - median Load Test | 242.9 | 115.3 | 123.6 |
| P95 Latency (ms) - median Load Test | 34.24 | 180.1 | 15.6 |
| CPU Next.js rata-rata (% dari batas) - median Load Test | 24.34 | 24.94 | 45.93 |
| Memori Next.js rata-rata (MB) - median Load Test | 329.4 | 345.7 | 457.7 |
| Rekomendasi volume lalu lintas | _(diisi)_ | _(diisi)_ | _(diisi)_ |
