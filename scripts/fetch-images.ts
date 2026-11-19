// Mengunduh foto artikel dari Wikimedia Commons, lalu menyeragamkan semuanya:
// 1600x900 piksel, JPEG progresif, ukuran 150-450 KB. Tiga foto per kategori.
// Cukup dijalankan sekali (butuh internet); hasilnya disimpan di repo.
//
// Pemakaian: npm run images:fetch
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, "public", "images", "articles");
const CREDITS_FILE = join(ROOT, "src", "lib", "photo-credits.json");

const WIDTH = 1600;
const HEIGHT = 900;
const MIN_BYTES = 150 * 1024;
const MAX_BYTES = 450 * 1024;
const USER_AGENT = "portal-informasi-publik-skripsi/1.0 (academic prototype)";

// [nama berkas lokal, judul berkas di Commons]
const MANIFEST: [string, string][] = [
  ["pemerintahan-1", "File:Kantor Kecamatan Samarinda Ilir, Samarinda.jpg"],
  ["pemerintahan-2", "File:Kantor Kecamatan Samarinda Seberang, Samarinda.jpg"],
  ["pemerintahan-3", "File:Kantor Kecamatan Samarinda Ulu, Samarinda.jpg"],
  ["kesehatan-1", "File:Kader posyandu.jpg"],
  ["kesehatan-2", "File:Kegiatan Posyandu Desa Kanoman.jpg"],
  ["kesehatan-3", "File:Monitoring baby's weight (17580931861).jpg"],
  ["pendidikan-1", "File:SMK Negeri 3 Samarinda (2).jpg"],
  ["pendidikan-2", "File:SMP Negeri 21 Samarinda aerial view.jpg"],
  ["pendidikan-3", "File:SMP Negeri 3 Bontang.jpg"],
  ["ekonomi-1", "File:Pasar Segiri (1).jpg"],
  ["ekonomi-2", "File:Pasar Segiri (2).jpg"],
  ["ekonomi-3", "File:Citra Niaga Samarinda (1).jpg"],
  ["infrastruktur-1", "File:Jembatan Mahakam Kota IV (1).jpg"],
  ["infrastruktur-2", "File:Samarinda Indonesia by Gosia Drewa - 008.jpg"],
  ["infrastruktur-3", "File:Jembatan Mahakam IV (1).jpg"],
  ["pariwisata-1", "File:Kawasan Teras Samarinda (1).jpg"],
  ["pariwisata-2", "File:Suasana Sore Teras Samarinda.jpg"],
  ["pariwisata-3", "File:Teras Samarinda (1).jpg"],
  ["lingkungan-1", "File:Aktivitas di Sungai Mahakam, Kalimantan Timur, dengan masjid di latar belakang.jpg"],
  ["lingkungan-2", "File:Kapal kapal besar melintasi sungai Mahakam.jpg"],
  ["lingkungan-3", "File:Taman Samarendah (1).jpg"],
  ["sosial-1", "File:Gotong Royong adalah warisan budaya.jpg"],
  ["sosial-2", "File:Gotong Royong Membersihkan Sungai.jpg"],
  ["sosial-3", "File:Bermain Sepak Bola di Lapang.jpg"],
  ["kebudayaan-1", "File:Tradisi Sedekah Bumi Kelurahan Makroman Kota Samarinda.jpg"],
  ["kebudayaan-2", "File:Museum Kayu Samarinda.JPG"],
  ["kebudayaan-3", "File:Cagar Budaya Rumah Adat Samarinda Seberang.jpg"],
  ["kepemudaan-dan-olahraga-1", "File:Stadion Palaran (1).jpg"],
  ["kepemudaan-dan-olahraga-2", "File:PON17 day of opening ceremony.jpg"],
  ["kepemudaan-dan-olahraga-3", "File:Gelora Kadrie Oening (1).jpg"],
];

type Credit = {
  file: string;
  title: string;
  artist: string;
  license: string;
  licenseUrl: string;
  source: string;
  bytes: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Wikimedia membatasi laju permintaan (HTTP 429), jadi diberi jeda dan dicoba ulang.
async function get(url: string): Promise<Response> {
  for (let attempt = 1; attempt <= 6; attempt++) {
    await sleep(1500);
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) return res;
    if (res.status !== 429) throw new Error(`HTTP ${res.status}: ${url}`);
    await sleep(15_000 * attempt);
  }
  throw new Error(`Terlalu banyak permintaan: ${url}`);
}

const stripHtml = (s = "") =>
  s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

async function lookup(title: string) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "1920",
  });
  const json = await (await get(`https://commons.wikimedia.org/w/api.php?${params}`)).json();
  const page = Object.values(json.query.pages)[0] as {
    imageinfo?: { thumburl: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[];
  };
  const info = page.imageinfo?.[0];
  if (!info) throw new Error(`Berkas tidak ditemukan: ${title}`);
  const meta = info.extmetadata;
  return {
    downloadUrl: info.thumburl,
    source: info.descriptionurl,
    // Buang "(bicara / talk)" yang ikut tersalin dari nama pengguna Commons.
    artist: stripHtml(meta.Artist?.value).replace(/\s*\((?:bicara|talk)[^)]*\)/gi, "") || "Tidak diketahui",
    license: meta.LicenseShortName?.value ?? "",
    licenseUrl: meta.LicenseUrl?.value ?? "",
  };
}

async function encode(input: Buffer): Promise<Buffer> {
  const base = sharp(input).rotate().resize(WIDTH, HEIGHT, { fit: "cover", position: "attention" });
  let out = Buffer.alloc(0);
  for (let quality = 85; quality >= 60; quality -= 5) {
    out = await base.clone().jpeg({ quality, progressive: true, mozjpeg: true }).toBuffer();
    if (out.length <= MAX_BYTES) break;
  }
  return out;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const credits: Credit[] = [];

  for (const [name, title] of MANIFEST) {
    const info = await lookup(title);
    const original = Buffer.from(await (await get(info.downloadUrl)).arrayBuffer());
    const jpeg = await encode(original);
    const file = `${name}.jpg`;
    writeFileSync(join(OUT_DIR, file), jpeg);

    const kb = Math.round(jpeg.length / 1024);
    const flag = jpeg.length < MIN_BYTES || jpeg.length > MAX_BYTES ? "  (di luar rentang!)" : "";
    console.log(`  ${file.padEnd(22)} ${String(kb).padStart(4)} KB  ${info.license}${flag}`);

    credits.push({
      file,
      title: title.replace(/^File:/, ""),
      artist: info.artist,
      license: info.license,
      licenseUrl: info.licenseUrl,
      source: info.source,
      bytes: jpeg.length,
    });
  }

  writeFileSync(CREDITS_FILE, JSON.stringify(credits, null, 2) + "\n");
  const sizes = credits.map((c) => c.bytes / 1024);
  console.log(
    `\n${credits.length} foto, ukuran ${Math.round(Math.min(...sizes))}-${Math.round(Math.max(...sizes))} KB. Atribusi: ${CREDITS_FILE}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
