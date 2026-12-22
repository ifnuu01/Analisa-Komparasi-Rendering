# Analisa Komparasi Rendering: CSR, SSR, ISR (Next.js)

Kode purwarupa dan skrip pengujian untuk skripsi:

**"Analisis Komparasi Kinerja Rendering CSR, SSR, dan ISR Berbasis Next.js terhadap Core Web Vitals dan Efisiensi Sumber Daya Server pada Web Portal Informasi Publik"**

Satu proyek Next.js 16 (App Router) dengan tiga rute yang tampilan, kueri, dan asetnya sama. Yang membedakan hanya cara data diambil dan halaman dirender.

| Rute | Strategi | Cara kerja |
|---|---|---|
| `/csr/[slug]` | Client-Side Rendering | `'use client'`. Server hanya mengirim kerangka loading, lalu `useEffect` memanggil `GET /api/artikel/[slug]` |
| `/ssr/[slug]` | Server-Side Rendering | `dynamic = 'force-dynamic'`, tanpa `loading.tsx`/Suspense |
| `/isr/[slug]` | Incremental Static Regeneration | `revalidate = 60` dan `generateStaticParams` (10.000 halaman saat build) |
| `/api/artikel/[slug]` | Route Handler untuk CSR | `force-dynamic`, `Cache-Control: no-store` |
| `/`, `/csr`, `/ssr`, `/isr` | Beranda | Bukan objek uji |
| `/kredit-foto` | Atribusi foto | Halaman statis, bukan objek uji |

`cacheComponents` tidak diaktifkan. Pool koneksi `pg` maksimal 10.

## Struktur folder

```
src/app/            rute Next.js (csr, ssr, isr, api/artikel)
src/components/     komponen tampilan (ArticleView dipakai ketiga rute)
src/lib/            koneksi DB, kueri artikel, konten
db/schema.sql       skema tabel authors, categories, articles
scripts/            seed data, ambil gambar, buat avatar
load-test/          skrip k6 dan runner pengujian
lighthouse/         runner Lighthouse CI dan ekstraksi metrik
analysis/           analisis statistik (Python)
results/            hasil pengujian (ringkasan, grafik, metadata)
docker-compose.yml          dev: PostgreSQL saja
docker-compose.bench.yml    benchmark: app 1,5 vCPU / 2,5 GB, db 0,5 vCPU / 1,5 GB
```

## 1. Menjalankan untuk development

Butuh Node.js 24 dan Docker Desktop.

```bash
npm install
cp .env.example .env
docker compose up -d      # PostgreSQL 16 di port 5434
npm run db:seed           # 10.060 baris data sintetis
npm run dev               # http://localhost:3000
```

Di `next dev` halaman dirender ulang terus, jadi ISR tidak ter-cache. Untuk melihat perilaku produksi pakai `npm run build && npm run start`.

## 2. Mode benchmark (server uji, Ubuntu)

Batasan 2 vCPU / 4 GB hanya dipakai di mode ini.

```bash
docker compose -f docker-compose.bench.yml up -d db
docker compose -f docker-compose.bench.yml run --rm seed
docker compose -f docker-compose.bench.yml build app
docker compose -f docker-compose.bench.yml up -d app
```

Cek batasan cgroups:

```bash
docker inspect portal-bench-app portal-bench-db --format '{{.Name}} cpus={{.HostConfig.NanoCpus}} mem={{.HostConfig.Memory}}'
```

Pastikan tidak ada proses lain yang memakai port 3000 di server.

## 3. Menjalankan pengujian (mesin penguji Windows)

Butuh Node.js 24, Google Chrome, [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/), Docker CLI, dan Python 3.12.

Arahkan Docker CLI ke server lewat SSH supaya restart kontainer dan `docker stats` berjalan dari mesin penguji:

```powershell
$env:DOCKER_HOST = "ssh://<user>@192.168.10.1"
docker ps
```

### Lighthouse (sisi klien, 30 iterasi per rute)

```powershell
node lighthouse/run-lighthouse.mjs --route csr --restart
node lighthouse/run-lighthouse.mjs --route ssr --restart
node lighthouse/run-lighthouse.mjs --route isr --restart
npm run lh:extract
```

Memakai preset bawaan Lighthouse (seluler, 4G lambat, CPU throttling 4x) dan slug yang sama untuk ketiga rute.

### k6 (sisi server, 5 putaran per rute)

Tiap putaran: restart kontainer, warm-up 50 permintaan, rekam `docker stats`, jalankan k6, cek OOMKilled.

```powershell
foreach ($run in 1..5) {
  foreach ($route in "csr","ssr","isr") {
    node load-test/run-k6.mjs --route $route --scenario load   --run $run
    node load-test/run-k6.mjs --route $route --scenario stress --run $run
  }
}
npm run k6:summarize
```

Jalankan `--scenario smoke` sekali per rute dulu untuk memastikan skrip normal.

| Skenario | VU | Durasi |
|---|---|---|
| smoke | 10 | 1 menit |
| load | 50 sampai 200 | 5 menit |
| stress | 200 sampai 1.000 | 10 menit |

Titik jenuh dan titik kegagalan dihitung per jendela 10 detik:

| | Kriteria |
|---|---|
| Titik jenuh | P95 > 2.000 ms, atau error rate > 0%, atau CPU kontainer ≥ 90% dari batas |
| Titik kegagalan | ada timeout 60 detik, atau error rate > 5% |

### Analisis statistik

```powershell
python -m venv analysis\.venv
analysis\.venv\Scripts\activate
pip install -r analysis/requirements.txt
python analysis/stats_analysis.py
```

Hasilnya masuk ke `results/summary/`: `statistics_report.md`, `statistics_results.csv`, dan `capacity_planning_matrix.md`. Metrik server yang diuji secara statistik diambil dari skenario load; hasil stress disajikan secara deskriptif.

## Isi repo hasil uji

Yang ikut di repo: `results/summary`, `results/grafik`, `results/meta`, `results/docker`, dan ringkasan JSON k6. Data mentah yang besar (`results/k6/*.csv.gz`, `results/lighthouse/`, `.lighthouseci/`) tidak di-push.

## Catatan implementasi

- Gambar artikel: 30 foto dari Wikimedia Commons (CC BY, CC BY-SA, domain publik), 3 per kategori, diseragamkan 1600x900. Disimpan di `public/images` karena jaringan uji tidak terhubung internet. Atribusi ada di `/kredit-foto` dan `src/lib/photo-credits.json`.
- Font memakai font sistem agar build tidak butuh internet.
- Kerangka CSR dirender server tanpa kueri DB; data artikel baru diambil di browser.
- Uji Levene memakai `center="mean"`, uji Dunn memakai koreksi Bonferroni.
- Setelah restart, halaman ISR yang umurnya lebih dari 60 detik berstatus STALE pada akses pertama, lalu HIT setelah regenerasi. Proporsi HIT/STALE/MISS dicatat per putaran.
- Saat `next build`, pool koneksi dikecilkan jadi 2 per worker supaya tidak melewati `max_connections` PostgreSQL.
