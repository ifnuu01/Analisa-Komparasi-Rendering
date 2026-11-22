# Daftar Grafik Hasil Uji (41 grafik)

PNG 300 dpi, lebar ±16 cm, label berbahasa Indonesia. Rute dibedakan oleh warna dan juga bentuk penanda (CSR ●, SSR ■, ISR ▲), jenis garis (CSR utuh, SSR putus-putus, ISR titik-titik), serta arsiran batang (CSR polos, SSR garis miring, ISR titik), sehingga tetap terbaca jika dicetak hitam-putih.

Kolom **Saran**: **Utama** = langsung menjawab rumusan masalah, sebaiknya masuk Bab IV. **Pendukung** = menjelaskan penyebab atau memperkuat pembahasan. **Lampiran** = pelengkap, cocok untuk lampiran.
Keputusan akhir tetap di peneliti. Nomor "Gambar 4.x" disesuaikan dengan naskah.

Buat ulang semua grafik:
```
node results/grafik/isr_cache_windows.mjs
analysis\.venv\Scripts\python.exe results\grafik\buat_grafik.py
```

Cara membaca:
- **Boxplot**: kotak = kuartil 1–3, garis tengah = median, ujung garis = minimum–maksimum, titik = tiap audit.
- **Batang**: tinggi = median 5 putaran, titik putih = tiap putaran.
- **Garis terhadap VU**: median 5 putaran per jendela 10 detik, area berwarna = rentang min–maks antar putaran. Jendela terakhir yang tidak penuh dibuang.

---

## A. Rumusan masalah 1 – Sisi klien (Lighthouse, n = 30 per rute)

| No | Berkas | Isi | Saran | Yang terlihat |
|---|---|---|---|---|
| 01 | 01-lighthouse-lcp.png | Sebaran LCP + batas Baik 2.500 ms | **Utama** | Median CSR 2.237, SSR 2.210, ISR 2.212 ms. CSR lebih lambat secara signifikan tetapi selisihnya hanya ±27 ms; semua kategori Baik |
| 02 | 02-lighthouse-tbt.png | Sebaran TBT (proksi INP) + batas Baik 200 ms | **Utama** | 173 / 163 / 159 ms, perbedaan tidak signifikan (p = 0,116) |
| 03 | 03-lighthouse-ttfb.png | Sebaran TTFB | **Utama** | ISR 3 ms < CSR 6 ms < SSR 15 ms, ketiga pasangan berbeda signifikan |
| 18 | 18-lighthouse-ringkasan-median.png | Ringkasan 6 metrik klien (LCP, FCP, SI, TBT, TTFB, skor) | Pendukung | Satu gambar ringkas untuk pembuka subbab |
| 13 | 13-lighthouse-fcp.png | Sebaran FCP | Pendukung | Hampir sama (741–757 ms) |
| 14 | 14-lighthouse-speed-index.png | Sebaran Speed Index | Pendukung | SSR sedikit lebih rendah (744 ms) |
| 15 | 15-lighthouse-skor.png | Skor performa Lighthouse + batas 90 | Pendukung | 96 / 97 / 97, semua di atas 90 |
| 16 | 16-lighthouse-lcp-per-iterasi.png | LCP per urutan audit 1–30 | Lampiran | Tidak ada tren naik/turun. LCP CSR berselang-seling antara ±2,23 s dan ±2,46 s, sehingga sebarannya lebar |
| 17 | 17-lighthouse-tbt-per-iterasi.png | TBT per urutan audit 1–30 | Lampiran | Fluktuasi besar di ketiga rute, sejalan dengan hasil TBT yang tidak signifikan |

## B. Rumusan masalah 2 – Sisi peladen, load test (50→200 VU, r = 5)

| No | Berkas | Isi | Saran | Yang terlihat |
|---|---|---|---|---|
| 09 | 09-load-p95.png | P95 latensi | **Utama** | ISR 15,6 < CSR 34,2 < SSR 180,1 ms |
| 08 | 08-load-throughput.png | Throughput (permintaan/detik) | **Utama** (pilih 08 **atau** 19) | CSR 243 karena 2 permintaan per kunjungan |
| 19 | 19-load-kunjungan-per-detik.png | Kunjungan halaman per detik (iterasi k6) | **Utama** (pilih 08 **atau** 19) | 121 / 115 / 124: hampir sama, lihat catatan 1 |
| 10 | 10-load-sumber-daya.png | CPU & memori Next.js dan PostgreSQL (rata-rata) | **Utama** | ISR: CPU app 46% dan RAM 458 MB (tertinggi), CPU DB 8% (terendah) |
| 07 | 07-load-cpu-app-vs-vu.png | CPU Next.js terhadap VU | Pendukung | CPU ISR hanya ±65% di 200 VU; pembanding titik jenuh ISR |
| 06 | 06-load-p95-vs-vu.png | P95 terhadap VU | Pendukung | SSR naik seiring VU; CSR & ISR tetap rendah |
| 20 | 20-load-p95-dokumen-vs-api.png | P95 dokumen vs API (CSR dipisah) | Pendukung | Dokumen CSR 43,9 ms, API CSR 14,8 ms |
| 22 | 22-ukuran-respons-per-kunjungan.png | Data diterima per kunjungan (KB) | Pendukung | CSR 20,3 KB vs SSR/ISR ±37,5 KB: kerangka CSR + JSON lebih kecil dari HTML utuh |
| 37 | 37-load-cpu-db-vs-vu.png | CPU PostgreSQL terhadap VU | Lampiran | ISR paling rendah dan paling datar |
| 36 | 36-load-throughput-vs-vu.png | Throughput terhadap VU | Lampiran | Naik linear mengikuti VU (model VU tertutup) |
| 38 | 38-load-memori-app-vs-vu.png | Memori Next.js terhadap VU | Lampiran | ISR ±470 MB; satu putaran ISR sempat ±730 MB (area lebar) |
| 21 | 21-load-rata-rata-latensi.png | Rata-rata latensi | Lampiran | 11,8 / 80,2 / 5,9 ms |
| 23 | 23-load-lalu-lintas-jaringan.png | Lalu lintas dari peladen (Mbit/s) | Lampiran | Maks ±38 Mbit/s, jauh di bawah LAN 1 Gbps |
| 24 | 24-load-sumber-daya-puncak.png | Nilai puncak CPU & memori | Lampiran | CPU app ISR puncak 66% |

## C. Rumusan masalah 2 – Sisi peladen, stress test (200→1.000 VU, r = 5)

| No | Berkas | Isi | Saran | Yang terlihat |
|---|---|---|---|---|
| 04 | 04-stress-p95-vs-vu.png | P95 terhadap VU + ambang 2.000 ms | **Utama** | ISR tercepat di semua tingkat VU; SSR mendekati 2 s di 1.000 VU |
| 05 | 05-stress-cpu-app-vs-vu.png | CPU Next.js terhadap VU + ambang 90% | **Utama** | ISR ±97% sejak jendela pertama; CSR berfluktuasi 30–93% di 500–650 VU |
| 11 | 11-stress-titik-jenuh.png | Titik jenuh per rute | **Utama** | CSR 585, SSR 438, ISR 211 VU (semua karena CPU ≥ 90%); lihat catatan 2 |
| 33 | 33-stress-cpu-db-vs-vu.png | CPU PostgreSQL terhadap VU | Pendukung | SSR membebani DB hingga ±60%; ISR datar ±20% |
| 26 | 26-stress-kunjungan-per-detik.png | Kunjungan halaman per detik | Pendukung | ISR 441 > SSR 350 > CSR 299 |
| 27 | 27-stress-p95.png | P95 seluruh stress test | Pendukung | ISR 894 < CSR 1.318 < SSR 1.470 ms |
| 30 | 30-stress-sumber-daya-rata-rata.png | Sumber daya rata-rata | Pendukung | CPU DB: SSR 34%, CSR 20%, ISR 12% |
| 28 | 28-stress-p95-dokumen-vs-api.png | P95 dokumen vs API | Lampiran | Dokumen CSR 1.374 ms, API CSR 521 ms |
| 25 | 25-stress-throughput.png | Throughput (permintaan/detik) | Lampiran | CSR 599 (2 permintaan/kunjungan) |
| 32 | 32-stress-throughput-vs-vu.png | Throughput terhadap VU | Lampiran | SSR mendatar ±400 req/s mulai ±600 VU |
| 34 | 34-stress-memori-app-vs-vu.png | Memori Next.js terhadap VU | Lampiran | Puncak ±650 MB, jauh di bawah batas 2.560 MB (tidak ada OOM) |
| 35 | 35-stress-memori-db-vs-vu.png | Memori PostgreSQL terhadap VU | Lampiran | Stabil ±68 MB di ketiga rute |
| 29 | 29-stress-lalu-lintas-jaringan.png | Lalu lintas dari peladen (Mbit/s) | Lampiran | Maks ±136 Mbit/s, ±14% dari kapasitas LAN, sehingga jaringan bukan pembatas |
| 31 | 31-stress-sumber-daya-puncak.png | Nilai puncak CPU & memori | Lampiran | CPU app ketiga rute mencapai ±96–104% |

## D. Perilaku cache ISR

| No | Berkas | Isi | Saran | Yang terlihat |
|---|---|---|---|---|
| 12 | 12-isr-komposisi-cache.png | Komposisi HIT/STALE, load vs stress | Pendukung | HIT 42% (load) vs 72% (stress); MISS 0% |
| 39 | 39-isr-hit-vs-vu.png | Porsi HIT terhadap VU | Pendukung | Load: 0% setelah restart → ±53% di 200 VU. Stress: ±45% → ±73% |
| 40 | 40-isr-komposisi-cache-per-putaran.png | Komposisi per putaran | Lampiran | Sangat konsisten: 41,9–42,1% (load), 71,6–71,8% (stress) |

Hanya ISR yang punya status cache. Header `x-nextjs-cache` hanya dikirim halaman ISR; CSR dan SSR dirender ulang setiap permintaan.

## E. Statistik

| No | Berkas | Isi | Saran | Yang terlihat |
|---|---|---|---|---|
| 41 | 41-statistik-ukuran-efek.png | Ukuran efek (eta²/epsilon²) tiap metrik yang diuji | Pendukung | Throughput & P95 ≈ 1 (sangat besar), TTFB 0,91, LCP 0,18 (kecil), TBT 0,05 (tidak signifikan) |

## F. Tidak dibuat grafik (cukup ditulis dalam kalimat atau tabel)

- **CLS**: 0 pada seluruh 90 audit.
- **Error rate & timeout**: 0% / 0 pada seluruh 33 putaran.
- **OOMKilled & titik kegagalan**: tidak terjadi hingga 1.000 VU.
- **ISR MISS**: 0%.
- **Capacity Planning Matrix**: berbentuk tabel (`summary/capacity_planning_matrix.md`).

---

## Catatan penting untuk pembahasan

1. **Throughput pada load test bukan ukuran kapasitas.** k6 memakai model VU tertutup dengan jeda 1 detik: setiap VU baru meminta lagi setelah respons diterima + 1 detik. Akibatnya kunjungan/detik ≈ VU ÷ (1 detik + latensi), sehingga ketiga rute hampir sama (115–124 kunjungan/detik) dan selisihnya hanya mencerminkan latensi. Perbedaan kapasitas lebih tepat dibaca dari stress test (grafik 26, 32) dan titik jenuh (11).
2. **Titik jenuh ISR (211 VU) adalah jendela pertama stress test.** Stress dimulai setelah restart langsung di 200 VU, saat halaman ISR berstatus STALE, sehingga regenerasi serentak membuat CPU ±97%. Saat dinaikkan bertahap (grafik 07), CPU ISR di 200 VU hanya ±65%. Walau CPU penuh, ISR tetap tercepat sampai 1.000 VU (grafik 04).
3. **Throughput CSR terhitung dua kali** (dokumen + API per kunjungan). Pilih 08/25 (permintaan/detik) atau 19/26 (kunjungan/detik), lalu jelaskan pilihannya di naskah.
