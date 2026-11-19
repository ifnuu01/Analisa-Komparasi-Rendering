# Portal Informasi Publik — Komparasi CSR, SSR, ISR (Next.js)

Purwarupa dan perangkat pengujian untuk skripsi
**"Analisis Komparasi Kinerja Rendering CSR, SSR, dan ISR Berbasis Next.js terhadap Core Web Vitals dan Efisiensi Sumber Daya Server pada Web Portal Informasi Publik"**.

Satu proyek Next.js 16 (App Router) dengan tiga rute yang komponen antarmuka, tata letak, kueri, dan asetnya identik. Yang berbeda hanya strategi pengambilan data dan perenderan.

| Rute | Strategi | Implementasi |
|---|---|---|
| `/csr/[slug]` | Client-Side Rendering | `'use client'`. Peladen mengirim kerangka loading, lalu `useEffect` → `GET /api/artikel/[slug]` |
| `/ssr/[slug]` | Server-Side Rendering | `export const dynamic = 'force-dynamic'`, tanpa `loading.tsx`/Suspense (respons utuh, tanpa streaming) |
| `/isr/[slug]` | Incremental Static Regeneration | `export const revalidate = 60` + `generateStaticParams` (10.000 halaman saat build), header `x-nextjs-cache` |
| `/api/artikel/[slug]` | Route Handler untuk CSR | `force-dynamic`, `Cache-Control: no-store` |
| `/`, `/csr`, `/ssr`, `/isr` | Beranda (bukan objek uji) | Dirender sama untuk ketiga mode |
| `/kredit-foto` | Atribusi foto (bukan objek uji) | Halaman statis |

`cacheComponents` **tidak** diaktifkan (sesuai Bab 3.4). Connection pool `pg` maksimal 10 koneksi.

## Struktur

```
src/app/                 rute Next.js (csr, ssr, isr, api/artikel)
src/components/          ArticleView (dipakai identik oleh 3 rute), ArticleSkeleton, HomePage, ModeShell
src/lib/                 db.ts (pool pg), articles.ts (kueri JOIN), content.ts
db/schema.sql            skema authors, categories, articles (Tabel 3.1, Gambar 3.2)
scripts/seed.ts          10.060 baris data sintetis (@faker-js/faker, seed tetap)
scripts/fetch-images.ts  30 foto artikel dari Wikimedia Commons (3 per kategori), 1600x900, 150–450 KB
scripts/generate-avatars.ts  50 avatar penulis 160x160 (sintetis, tanpa wajah orang sungguhan)
docker-compose.yml       MODE DEV: PostgreSQL saja, tanpa batasan sumber daya
docker-compose.bench.yml MODE BENCHMARK: app 1,5 vCPU/2,5 GB + db 0,5 vCPU/1,5 GB (total 2 vCPU/4 GB)
Dockerfile               next build -> next start
load-test/k6/            skrip k6 (smoke/load/stress) + slugs.json
load-test/run-k6.mjs     orkestrator 1 putaran: restart -> warm-up -> docker stats -> k6 -> cek OOMKilled
load-test/summarize-k6.mjs  ringkasan per putaran + titik jenuh/kegagalan (Tabel 3.3)
lighthouse/              Lighthouse CI 30 iterasi per rute + ekstraksi metrik
analysis/stats_analysis.py  Shapiro-Wilk, Levene, ANOVA+Tukey / Kruskal-Wallis+Dunn, draf Capacity Planning Matrix
```

---

## 1. Mode development (laptop, tanpa batasan spesifikasi)

Prasyarat: Node.js 24, Docker Desktop.

```bash
npm install
cp .env.example .env          # DATABASE_URL -> localhost:5434
docker compose up -d          # PostgreSQL 16 (port 5434, karena 5432 dipakai proyek lain)
npm run db:seed               # 10.060 baris + load-test/k6/slugs.json
npm run dev                   # http://localhost:3000
```

Catatan: pada `next dev` halaman selalu dirender ulang, jadi ISR **tidak** ter-cache. Untuk melihat perilaku produksi tanpa Docker gunakan `npm run build && npm run start`.

---

## 2. Mode benchmark (perangkat peladen target, Ubuntu 26.04)

Batasan 2 vCPU / 4 GB hanya diterapkan di sini, pada aplikasi hasil build.

```bash
docker compose -f docker-compose.bench.yml up -d db
docker compose -f docker-compose.bench.yml run --rm seed     # skema + 10.060 baris
docker compose -f docker-compose.bench.yml build app         # next build (butuh DB, 10.000 halaman ISR)
docker compose -f docker-compose.bench.yml up -d app         # next start, port 3000
```

Verifikasi batasan cgroups:

```bash
docker inspect portal-bench-app portal-bench-db --format '{{.Name}} cpus={{.HostConfig.NanoCpus}} mem={{.HostConfig.Memory}}'
# portal-bench-app cpus=1500000000 mem=2684354560
# portal-bench-db  cpus=500000000  mem=1610612736
```

Pastikan **tidak ada proses lain** yang mendengarkan port 3000 di peladen, karena permintaan uji bisa diterima proses itu, bukan kontainer.

---

## 3. Perangkat penguji (Windows 11, 192.168.10.2)

Prasyarat: Node.js 24, Google Chrome, [Grafana k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) (`winget install k6`), Docker CLI, Python 3.12 (untuk statistik), dan `npm install` di repo ini.

Arahkan Docker CLI ke peladen lewat SSH. Dengan begitu restart kontainer dan `docker stats` dijalankan dari penguji, dan semua stempel waktu berasal dari satu jam yang sama dengan k6:

```powershell
$env:DOCKER_HOST = "ssh://<user>@192.168.10.1"   # pengguna di grup docker, login SSH dengan kunci (tanpa kata sandi)
docker ps                                         # cek koneksi
```

### Fase 1 — Sisi klien (Lighthouse CI, n = 30 per rute, peladen idle)

```powershell
node lighthouse/run-lighthouse.mjs --route csr --restart
node lighthouse/run-lighthouse.mjs --route ssr --restart
node lighthouse/run-lighthouse.mjs --route isr --restart
npm run lh:extract        # -> results/summary/lighthouse_runs.csv + median
```

Preset bawaan Lighthouse: perangkat seluler, simulasi 4G lambat, perlambatan CPU 4x. Ketiga rute memakai slug yang sama (slug pertama di `slugs.json`, bisa diganti dengan `--slug`).

### Fase 2 — Sisi peladen (k6, r = 5 per rute)

Setiap putaran: restart kontainer → warm-up 50 permintaan → rekam `docker stats` → jalankan k6 → cek OOMKilled.

```powershell
foreach ($run in 1..5) {
  foreach ($route in "csr","ssr","isr") {
    node load-test/run-k6.mjs --route $route --scenario load   --run $run
    node load-test/run-k6.mjs --route $route --scenario stress --run $run
  }
}
npm run k6:summarize      # -> results/summary/server_runs.csv + windows/*.csv
```

Jalankan `--scenario smoke` sekali per rute sebelum mulai, untuk memastikan skrip dan sistem normal.

| Skenario | VUs | Durasi |
|---|---|---|
| smoke | 10 | 1 menit |
| load | 50 → 200 (ramping linear) | 5 menit |
| stress | 200 → 1.000 (ramping linear) | 10 menit |

Setiap iterasi VU memilih slug acak dengan PRNG ber-seed tetap (urutan identik untuk ketiga rute), lalu meminta dokumen HTML. Untuk `/csr` juga meminta `/api/artikel/[slug]`. Untuk `/isr` header `x-nextjs-cache` dicatat. Jeda antar-iterasi 1 detik, timeout 60 detik.

Penentuan titik jenuh dan titik kegagalan (`summarize-k6.mjs`) dihitung per jendela 10 detik:

| | Kriteria |
|---|---|
| Titik jenuh | P95 > 2.000 ms **atau** error rate > 0% **atau** CPU kontainer ≥ 90% dari batasnya |
| Titik kegagalan | ada timeout 60 detik **atau** error rate > 5% (OOMKilled dilaporkan di kolom `oom_killed`) |

CPU dinormalisasi terhadap batas cgroups (misalnya 150% pada `docker stats` untuk app = 100% dari 1,5 vCPU).

### Fase 3 — Statistik dan Matriks Perencanaan Kapasitas

```powershell
python -m venv analysis\.venv
analysis\.venv\Scripts\activate
pip install -r analysis/requirements.txt
python analysis/stats_analysis.py
```

Keluaran di `results/summary/`:
- `statistics_report.md`: median, uji asumsi, uji utama, dan post-hoc per metrik
- `statistics_results.csv`: angka lengkap, termasuk ukuran efek (eta² / epsilon²)
- `capacity_planning_matrix.md`: draf matriks. Kolom rekomendasi diisi oleh peneliti.

Metrik sisi peladen yang diuji secara statistik diambil dari skenario **load**. Titik jenuh dan titik kegagalan dari **stress** disajikan secara deskriptif.

---

## Catatan untuk naskah skripsi

Hal-hal berikut adalah keputusan implementasi yang sebaiknya disebutkan atau diselaraskan di Bab III/IV:

1. **Versi**: Next.js 16.4.6, React 19.3, node-postgres 8.23, @faker-js/faker 10.6, k6 2.3.0, **@lhci/cli 0.16.0** (naskah menyebut 0.15), PostgreSQL 16, Node.js 24.
2. **Gambar**: 30 foto asli dari Wikimedia Commons (CC BY, CC BY-SA, domain publik), 3 foto per kategori, nama berkas `<kategori>-<n>.jpg`. Semua diseragamkan menjadi 1600×900 piksel (16:9), JPEG progresif, ukuran 150–450 KB (hasil aktual 162–437 KB). Berkas disimpan di repo dan disajikan lokal dari `/public/images` karena jaringan uji tanpa internet; `npm run images:fetch` hanya untuk menyiapkan ulang aset. `next/image` (sharp, WebP) mengoptimasi gambar, dan gambar unggulan memakai `preload` sebagai elemen LCP. Lighthouse memakai slug yang sama untuk ketiga rute, jadi elemen LCP-nya identik. Atribusi tercantum di `/kredit-foto` dan `src/lib/photo-credits.json`.
3. **Satu gambar per artikel**: sesuai teks Bab 3.5 ("satu elemen berkas media gambar"). Gambar sisipan di wireframe Gambar 3.6 tidak dibuat.
4. **Font sistem** (tanpa `next/font/google`) agar build tidak memerlukan internet dan tidak ada aset font tambahan.
5. **Kerangka CSR** dirender peladen pada setiap permintaan (rute dinamis, tanpa kueri DB). Data artikel hanya diambil di peramban.
6. **Uji Levene** memakai `center="mean"` (Levene klasik). **Uji Dunn** memakai koreksi Bonferroni (bisa diubah dengan `--p-adjust`).
7. **ISR setelah restart**: halaman build yang berumur > 60 detik akan berstatus STALE pada akses pertama, lalu HIT setelah regenerasi. Proporsi HIT/STALE/MISS dilaporkan per putaran.
8. Saat `next build`, pool koneksi dikecilkan menjadi 2 per worker agar total koneksi tidak melampaui `max_connections` PostgreSQL. Saat runtime tetap 10.
9. **Tampilan**: tata letak tetap mengikuti wireframe Gambar 3.5 dan 3.6. Gaya visual (warna merah aksen, garis pemisah seksi, label kategori, ikon SVG inline) mengacu pada situs sekolah sebagai referensi desain. Tidak ada animasi, carousel, atau JavaScript tambahan; semua komponen statis (Bab 3.5).
