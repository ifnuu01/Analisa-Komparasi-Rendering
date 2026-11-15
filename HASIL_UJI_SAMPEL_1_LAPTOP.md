# Hasil Uji Sampel 1 Laptop & Evaluasi Teknis

Dokumen ini berisi hasil eksekusi **sampel uji** menggunakan lingkungan server benchmark yang identik dengan Bab III ([docker-compose.bench.yml](file:///home/ifnuumar/Kuliah%20Tua/Analisa-Komparasi-Rendering/docker-compose.bench.yml)), dengan penguji (Google Lighthouse CI, Grafana k6, dan `stats_analysis.py`) dijalankan dari laptop yang sama (`http://127.0.0.1:3000`) sementara menunggu adapter LAN untuk pengujian 2 perangkat.

---

## 1. Lingkungan & Cakupan Sampel Pengujian

### Spesifikasi Server Target (Identik dengan Bab 3.4)
- **Kontainer `portal-bench-app`**: Next.js `16.4.6` (Node.js 24, `next build` 10.000 halaman ISR + `next start`), batas cgroups `cpus=1.5` (`NanoCpus=1500000000`), `memory=2560M` (`2684354560` bytes).
- **Kontainer `portal-bench-db`**: PostgreSQL `16`, batas cgroups `cpus=0.5` (`NanoCpus=500000000`), `memory=1536M` (`1610612736` bytes), terisi **10.060 baris** (`50 authors`, `10 categories`, `10.000 articles`).
- **Verifikasi cgroups aktual**:
  - `/portal-bench-app cpus=1500000000 mem=2684354560`
  - `/portal-bench-db cpus=500000000 mem=1610612736`

### Perangkat Penguji (1 Laptop Lokal)
- **Host**: Linux (12 thread CPU, ~14 GiB RAM), `--base-url http://127.0.0.1:3000`.
- **Alat uji**: Google Chrome `157.0.8103.78`, `@lhci/cli 0.16.0` (Lighthouse `13.6.0`), `k6 v2.4.0` (dari `grafana/k6:latest`), Python `analysis/.venv`.
- **Ukuran sampel yang dikurangi (untuk verifikasi cepat)**:
  - **Sisi Klien (Lighthouse CI)**: `n = 5` iterasi per rute (`csr`, `ssr`, `isr`) — di skripsi penuh `n = 30`.
  - **Sisi Peladen (k6)**: `r = 1` putaran untuk `smoke` (10 VUs, 1 menit), `load` (50 → 200 VUs, 5 menit), dan `stress` (200 → 1.000 VUs, 10 menit) — di skripsi penuh `r = 5`.

---

## 2. Hasil Sisi Klien — Google Lighthouse CI (`n = 5` per rute)

Sumber: [results/summary/lighthouse_runs.csv](file:///home/ifnuumar/Kuliah%20Tua/Analisa-Komparasi-Rendering/results/summary/lighthouse_runs.csv) dan [results/summary/statistics_report.md](file:///home/ifnuumar/Kuliah%20Tua/Analisa-Komparasi-Rendering/results/summary/statistics_report.md).

| Metrik | Median CSR | Median SSR | Median ISR | Normal? | Homogen? | Uji | Statistik | *p*-value | Signifikan? | Post-hoc Dunn (Bonferroni) |
|---|---:|---:|---:|---|---|---|---:|---:|---|---|
| **LCP (ms)** | 2123 | 1584 | 2066 | Tidak | Tidak | Kruskal-Wallis | 9,5000 | **0,0087** | Ya | CSR-SSR=`0,0140`, CSR-ISR=`0,0400`, SSR-ISR=`1,0000` |
| **CLS** | 0 | 0 | 0 | - | - | - | - | - | - | Seluruh nilai identik (0) |
| **TBT (ms) - proksi INP** | 69 | 33 | 29 | Ya | Tidak | Kruskal-Wallis | 9,7067 | **0,0078** | Ya | CSR-SSR=`0,0472`, CSR-ISR=`0,0108`, SSR-ISR=`1,0000` |
| **TTFB (ms)** | 6 | 8 | 3 | Tidak | Ya | Kruskal-Wallis | 11,5726 | **0,0031** | Ya | CSR-SSR=`0,5150`, CSR-ISR=`0,1319`, SSR-ISR=`0,0022` |

Ringkasan tambahan dari `lh:extract`:
- **FCP median**: CSR `757,8 ms` | SSR `645,1 ms` | ISR `757,6 ms`
- **Performance Score median**: CSR `99` | SSR `100` | ISR `99`
- Seluruh metrik Core Web Vitals (`LCP`, `CLS`, `TBT`, `TTFB`) berada pada kategori **Baik** (`LCP <= 2500 ms`, `CLS <= 0.1`, `TBT <= 200 ms`, `TTFB <= 800 ms`).

---

## 3. Hasil Sisi Peladen — Grafana k6 & `docker stats` (`r = 1` per skenario)

Sumber: [results/summary/server_runs.csv](file:///home/ifnuumar/Kuliah%20Tua/Analisa-Komparasi-Rendering/results/summary/server_runs.csv)

| Tag | Skenario | Requests (OK) | Throughput (`req/s`) | P95 Gabungan (ms) | P95 Doc (ms) | P95 API (ms) | Avg (ms) | Error % | CPU App Avg / Max (%) | CPU DB Avg / Max (%) | Mem App Avg / Max (MB) | ISR Cache (HIT / STALE / MISS) | Titik Jenuh (VUs) | Titik Gagal (VUs) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|
| `csr-smoke-r1` | smoke | 1.182 | 19,70 | 21,70 | 24,27 | 15,76 | 9,99 | 0 | 5,86 / 15,53 | 4,40 / 16,68 | 182,3 / 219,3 | - | - | - |
| `ssr-smoke-r1` | smoke | 590 | 9,67 | 36,32 | 36,32 | - | 25,52 | 0 | 5,77 / 12,49 | 4,86 / 17,88 | 198,4 / 276,5 | - | - | - |
| `isr-smoke-r1` | smoke | 600 | 9,84 | 24,83 | 24,83 | - | 8,93 | 0 | 12,39 / 22,39 | 4,17 / 16,50 | 338,0 / 398,6 | `4,0%` / `96,0%` / `0%` | - | - |
| **`csr-load-r1`** | load | 72.228 | 239,96 | 71,69 | 119,26 | 35,84 | 18,05 | 0 | 32,32 / 55,71 | 13,69 / 28,34 | 331,3 / 361,7 | - | - | - |
| **`ssr-load-r1`** | load | 35.105 | 116,63 | 157,39 | 157,39 | - | 66,00 | 0 | 30,43 / 47,45 | 14,51 / 30,50 | 343,7 / 358,7 | - | - | - |
| **`isr-load-r1`** | load | 37.108 | 123,28 | 27,80 | 27,80 | - | 8,49 | 0 | 58,20 / 78,15 | 9,27 / 21,90 | 704,8 / 868,7 | `42,1%` / `57,9%` / `0%` | - | - |
| **`csr-stress-r1`** | stress | 335.452 | 558,16 | 1482,28 | 1567,28 | 643,06 | 572,82 | 0 | 61,93 / 94,54 | 21,50 / 90,36 | 465,3 / 546,7 | - | **558** (`CPU app>=90%`) | tidak tercapai |
| **`ssr-stress-r1`** | stress | 194.249 | 323,21 | 1760,11 | 1760,11 | - | 855,39 | 0 | 80,92 / 96,25 | 36,79 / 89,28 | 463,8 / 584,2 | - | **425** (`CPU app>=90%`) | tidak tercapai |
| **`isr-stress-r1`** | stress | 234.209 | 389,70 | 1059,60 | 1059,60 | - | 539,63 | 0 | 96,32 / 104,67 | 13,95 / 29,02 | 599,8 / 682,1 | `68,5%` / `31,5%` / `0%` | **213** (`CPU app>=90%`) | tidak tercapai |

*Catatan uji statistik sisi peladen pada `stats_analysis.py`*: Karena `r = 1` per rute pada skenario `load`, uji Kruskal-Wallis menghasilkan `p = 0,3679` (tidak signifikan — memang tidak bisa diuji inferensial dengan `n = 1`; pada pengujian penuh nanti dengan `r = 5`, uji inferensial akan berjalan normal).

---

## 4. Draf Capacity Planning Matrix (Hasil Sampel)

Sumber: [results/summary/capacity_planning_matrix.md](file:///home/ifnuumar/Kuliah%20Tua/Analisa-Komparasi-Rendering/results/summary/capacity_planning_matrix.md)

| Aspek | CSR | SSR | ISR |
|---|---|---|---|
| LCP (ms) - median (kategori) | 2123 (Baik) | 1584 (Baik) | 2066 (Baik) |
| CLS - median (kategori) | 0 (Baik) | 0 (Baik) | 0 (Baik) |
| TBT (ms) - proksi INP - median (kategori) | 69 (Baik) | 33 (Baik) | 29 (Baik) |
| TTFB (ms) - median (kategori) | 6 (Baik) | 8 (Baik) | 3 (Baik) |
| Titik jenuh (VUs, median Stress Test) | 558 (1/1 putaran) | 425 (1/1 putaran) | 213 (1/1 putaran) |
| Titik kegagalan (VUs, median Stress Test) | tidak tercapai | tidak tercapai | tidak tercapai |
| Throughput (req/s) - median Load Test | 240 | 116,6 | 123,3 |
| P95 Latency (ms) - median Load Test | 71,69 | 157,4 | 27,8 |
| CPU Next.js rata-rata (% dari batas) - Load | 32,32 | 30,43 | 58,2 |
| Memori Next.js rata-rata (MB) - Load | 331,3 | 343,7 | 704,8 |

---

## 5. Komentar & Analisis Kritis Atas Hasil Uji Sampel

Pengujian sampel ini **berhasil menjalankan seluruh pipeline dari hulu ke hilir tanpa error** sekaligus mengungkap **5 temuan penting** yang sangat berharga sebelum Anda menjalankan pengujian penuh 2 laptop besok:

### 1. Fenomena "Kejutan Awal `STALE`" pada ISR (Paling Mengejutkan & Penting!)
- Sekilas terlihat aneh: **mengapa ISR jenuh paling cepat (`213 VUs`) dibanding SSR (`425 VUs`) dan CSR (`558 VUs`)?**
- Penyebabnya terlihat jelas di [isr-stress-r1.csv](file:///home/ifnuumar/Kuliah%20Tua/Analisa-Komparasi-Rendering/results/summary/windows/isr-stress-r1.csv#L2) dan kolom `ISR Cache`:
  - Karena `next build` dilakukan > 60 detik sebelum uji (`revalidate = 60`), seluruh 10.000 halaman statis sudah berstatus **`STALE`** saat tes dimulai, sedangkan `run-k6.mjs` hanya melakukan warm-up **50 slug**.
  - Saat `stress` langsung dimulai dari **200 VUs** di detik ke-0 (`t = 0s`), ratusan permintaan pertama langsung mengenai slug acak yang `STALE`, memicu **gelombang regenerasi latar belakang secara serentak** (`73.753 STALE` sepanjang 10 menit, dan `21.502 STALE` / `57,9%` di `load`).
  - Regenerasi latar belakang ini membuat `CPU app` ISR langsung melonjak ke **`101,19%`** pada detik ke-0 (`213 VUs`), sehingga langsung memicu aturan saturasi `CPU app >= 90%`.
- **Namun**, begitu cache mulai terisi, performa sebenarnya terlihat: pada 1.000 VUs, **P95 latensi ISR (`1.059,6 ms`) adalah yang paling cepat** dibanding CSR (`1.482,3 ms`) maupun SSR (`1.760,1 ms`), dan beban CPU DB ISR (`13,95%`) jauh lebih rendah dari SSR (`36,79%`).
- **Implikasi untuk skripsi**: Ini temuan empiris yang sangat bagus untuk dibahas di Bab IV (dampak *cold/stale burst* pada ISR dengan `revalidate = 60s` terhadap CPU awal), **atau** jika ingin membandingkan kondisi *warm ISR*, nilai `revalidate` / warm-up perlu dicatat dengan jelas agar penguji tidak salah paham melihat `213 VUs`.

### 2. Distorsi Angka `Throughput` dan `P95 Latency` CSR di `summarize-k6.mjs`
- Pada `csr-load-r1`, `throughput_rps` tercatat **`239,96 req/s`**, seolah **2x lipat lebih tinggi** daripada SSR (`116,63`) dan ISR (`123,28`).
- Faktanya, jika dibagi 2 (karena 1 kunjungan halaman CSR = `GET /csr/[slug]` + `GET /api/artikel/[slug]`), throughput kunjungan halaman CSR sebenarnya adalah **`~119,98 halaman/detik`** — nyaris sama dengan ISR dan SSR!
- Begitu juga `p95_ms` CSR (`71,69 ms`) lebih kecil dari `p95_document_ms` (`119,26 ms`) karena mencampurkan metrik dokumen dan API (`35,84 ms`). Padahal dari sudut pandang pengguna, waktu muat sisi peladen CSR adalah sekuensial (`document` + `api`), bukan persentil gabungan.
- **Saran**: Sebelum pengujian final besok, sangat disarankan memisahkan atau menambahkan kolom **`page_rps`** (berbasis iterasi/dokumen saja) dan **`p95_csr_total_ms`** di `summarize-k6.mjs` agar perbandingan di Bab IV benar-benar *apple-to-apple*.

### 3. Titik Kegagalan (`breaking_vus`) Belum Tercapai hingga 1.000 VUs
- Pada batas 2 vCPU / 4 GB RAM, **ketiga rute mencatat `error_rate = 0%`, `timeouts = 0`, dan tidak ada `OOMKilled`** hingga 1.000 VUs (memori puncak hanya ~547–682 MB dari batas 2.560 MB).
- Kenapa? Karena tiap VU memiliki `sleep(1)` detik ([rendering-test.js](file:///home/ifnuumar/Kuliah%20Tua/Analisa-Komparasi-Rendering/load-test/k6/rendering-test.js#L138)) dan kueri PostgreSQL memakai indeks unik `slug` yang sangat ringan.
- Pada `ssr-stress-r1`, tanda-tanda mendekati kegagalan sudah mulai muncul di paruh akhir (`P95` per jendela sempat menembus **`2.003–3.290 ms`** di VUs 598–998 dan `CPU DB` menyentuh **`89,28%`**), tetapi belum melampaui batas `timeout 60s` atau `error rate > 5%`.
- **Implikasi untuk Bab IV**: Di skripsi tidak masalah jika hasil nyatanya `"tidak tercapai hingga 1.000 VUs"` (artinya sistem masih bertahan di atas batas target 1.000 VUs tanpa HTTP 5xx/OOMKilled, hanya mengalami saturasi CPU/`P95 > 2.000 ms`).

### 4. Variabilitas Sisi Klien (`n = 5` vs `n = 30`) & Konteks 1 Laptop
- Meskipun baru `n = 5`, uji Kruskal-Wallis pada Lighthouse sudah mendeteksi perbedaan signifikan pada **LCP** (`p = 0,0087`), **TBT** (`p = 0,0078`), dan **TTFB** (`p = 0,0031`).
- **CSR** konsisten memiliki **LCP tertinggi (`2.123 ms`)** dan **TBT tertinggi (`69 ms`)** karena waterfall JS + `fetch('/api/artikel/[slug]')`.
- **ISR** konsisten memiliki **TTFB tercepat (`3 ms`)** dan **TBT terendah (`29 ms`)**.
- Namun karena `n = 5` dan dijalankan di 1 laptop yang sama, terdapat fluktuasi LCP antara run 1–2 vs 3–5 pada SSR (`2074 ms` vs `1581 ms`) yang membuat median SSR (`1584 ms`) tampak lebih rendah dari ISR (`2066 ms`) — pada `n = 30` di 2 laptop terpisah via LAN, pola median LCP seharusnya lebih stabil.

### 5. Catatan Teknis Saat Menjalankan di 1 Laptop vs 2 Laptop Besok
- Karena pengujian sampel ini dijalankan di **1 laptop yang sama** (`127.0.0.1`), proses Chrome headless (Lighthouse) dan `k6` berbagi CPU host yang sama dengan kontainer Docker (meskipun host memiliki 12 thread sehingga kontainer tetap cukup leluasa, dan kontainer tetap terkunci cgroups `1,5 + 0,5 vCPU`).
- **Data pada dokumen ini adalah data sampel pendahuluan.** Untuk data resmi naskah Bab IV, tetap jalankan ulang pengujian penuh (`n = 30` Lighthouse, `r = 5` k6 `load` & `stress`) dengan skema **2 laptop terpisah lewat kabel LAN P2P** setelah adapter LAN tersedia.
