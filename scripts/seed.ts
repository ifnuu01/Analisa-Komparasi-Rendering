// Mengisi 10.060 baris data sintetis (50 penulis, 10 kategori, 10.000 artikel)
// dengan faker ber-seed tetap, jadi hasilnya selalu sama (Bab 3.2). Daftar slug
// juga ditulis ke load-test/k6/slugs.json untuk k6.
//
// Pemakaian: npm run db:seed
import "dotenv/config";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fakerID_ID as faker } from "@faker-js/faker";
import { Client } from "pg";

const FAKER_SEED = 2026;
const TOTAL_AUTHORS = 50;
const TOTAL_ARTICLES = 10_000;
// Foto per kategori: public/images/articles/<slug-kategori>-<1..3>.jpg
const IMAGES_PER_CATEGORY = 3;
const BATCH_SIZE = 500;
const ROOT = join(__dirname, "..");

const CATEGORY_NAMES = [
  "Pemerintahan",
  "Kesehatan",
  "Pendidikan",
  "Ekonomi",
  "Infrastruktur",
  "Pariwisata",
  "Lingkungan",
  "Sosial",
  "Kebudayaan",
  "Kepemudaan dan Olahraga",
];

const INSTANSI = [
  "Pemkot Samarinda",
  "Pemprov Kaltim",
  "Dinas Kesehatan",
  "Dinas Pendidikan",
  "Bappeda",
  "Dinas PUPR",
  "BPBD",
  "Dinas Pariwisata",
  "Disdukcapil",
  "Dinas Lingkungan Hidup",
  "Dinas Sosial",
  "Diskominfo",
  "Dinas Perhubungan",
  "DPMPTSP",
  "Dinas Koperasi dan UMKM",
];

const KATA_KERJA = [
  "Resmikan",
  "Luncurkan",
  "Gelar",
  "Tinjau",
  "Evaluasi",
  "Percepat",
  "Sosialisasikan",
  "Perluas",
  "Tingkatkan",
  "Bahas",
  "Perkuat",
  "Targetkan",
];

const OBJEK_PER_KATEGORI: Record<string, string[]> = {
  Pemerintahan: ["Layanan Administrasi Terpadu", "Reformasi Birokrasi", "Musrenbang Kelurahan", "Mal Pelayanan Publik"],
  Kesehatan: ["Program Imunisasi Anak", "Layanan Puskesmas Keliling", "Pencegahan Stunting", "Posyandu Lansia"],
  Pendidikan: ["Beasiswa Pelajar Berprestasi", "Digitalisasi Sekolah", "Rehabilitasi Ruang Kelas", "Pelatihan Guru"],
  Ekonomi: ["Pasar Murah Ramadan", "Pendampingan UMKM", "Pengendalian Inflasi Daerah", "Bazar Produk Lokal"],
  Infrastruktur: ["Perbaikan Jalan Lingkungan", "Normalisasi Drainase", "Pembangunan Jembatan", "Penerangan Jalan Umum"],
  Pariwisata: ["Festival Mahakam", "Promosi Desa Wisata", "Penataan Tepian Sungai", "Kalender Event Daerah"],
  Lingkungan: ["Bank Sampah Kelurahan", "Penanaman Pohon Serentak", "Pengendalian Banjir", "Ruang Terbuka Hijau"],
  Sosial: ["Bantuan Sosial Tunai", "Rumah Layak Huni", "Pemutakhiran DTKS", "Layanan Disabilitas"],
  Kebudayaan: ["Pagelaran Seni Daerah", "Pelestarian Cagar Budaya", "Lomba Tari Tradisional", "Museum Kota"],
  "Kepemudaan dan Olahraga": ["Turnamen Sepak Bola Antarkelurahan", "Pelatihan Wirausaha Muda", "Revitalisasi GOR", "Car Free Day"],
};

const LOKASI = [
  "Samarinda Ulu",
  "Samarinda Ilir",
  "Sungai Kunjang",
  "Palaran",
  "Loa Janan Ilir",
  "Sambutan",
  "Sungai Pinang",
  "Samarinda Utara",
  "Samarinda Seberang",
  "Samarinda Kota",
];

const SUBJUDUL = [
  "Latar Belakang Program",
  "Pelaksanaan Kegiatan",
  "Tanggapan Masyarakat",
  "Anggaran dan Sumber Dana",
  "Target dan Capaian",
  "Langkah Selanjutnya",
  "Koordinasi Lintas Sektor",
  "Informasi Layanan",
];

const KALIMAT = [
  "{instansi} menyampaikan bahwa kegiatan {objek} di Kecamatan {lokasi} berjalan sesuai jadwal yang telah ditetapkan.",
  "Sebanyak {angka} warga tercatat mengikuti rangkaian kegiatan tersebut sejak bulan {bulan}.",
  "Kepala {instansi}, {pejabat}, menegaskan bahwa program ini merupakan bagian dari prioritas pembangunan daerah tahun {tahun}.",
  "Pemerintah daerah menargetkan capaian program meningkat hingga {persen} persen dibandingkan periode sebelumnya.",
  "Masyarakat dapat memperoleh informasi lebih lanjut melalui kantor kelurahan atau kanal layanan resmi pemerintah daerah.",
  "Pelaksanaan kegiatan melibatkan unsur kecamatan, kelurahan, tokoh masyarakat, serta komunitas setempat.",
  "Evaluasi berkala dilakukan setiap bulan untuk memastikan anggaran digunakan secara tepat sasaran dan transparan.",
  "Warga Kecamatan {lokasi} menyambut baik kegiatan ini karena dinilai mempermudah akses terhadap layanan publik.",
  "Menurut {pejabat}, kolaborasi antarinstansi menjadi kunci keberhasilan {objek} di tingkat kelurahan.",
  "Alokasi anggaran untuk kegiatan ini mencapai Rp{angka} juta yang bersumber dari APBD tahun {tahun}.",
  "Pemerintah juga membuka kanal pengaduan agar masyarakat dapat menyampaikan masukan secara langsung.",
  "Data hasil kegiatan akan dipublikasikan secara terbuka sebagai wujud keterbukaan informasi publik.",
  "Kegiatan serupa direncanakan berlanjut ke {angka} kelurahan lain hingga akhir tahun {tahun}.",
  "Petugas di lapangan memastikan setiap tahapan kegiatan mengikuti standar operasional prosedur yang berlaku.",
  "{instansi} mengimbau masyarakat untuk berpartisipasi aktif dan memanfaatkan layanan yang telah disediakan.",
  "Hingga bulan {bulan}, realisasi program telah mencapai {persen} persen dari target yang ditetapkan.",
  "Pendampingan teknis diberikan kepada aparatur kelurahan agar pelayanan kepada warga semakin cepat dan akurat.",
  "Pemerintah daerah berkomitmen menjadikan {objek} sebagai program berkelanjutan pada tahun-tahun mendatang.",
];

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// faker id_ID kadang menghasilkan nama dengan kata kembar ("Gadis Gadis
// Hassanah"), jadi kata yang berulang dibuang.
function fullName(): string {
  return faker.person
    .fullName()
    .split(" ")
    .filter((word, i, words) => word !== words[i - 1])
    .join(" ");
}

type Ctx = { instansi: string; objek: string; lokasi: string; pejabat: string };

function fill(template: string, ctx: Ctx): string {
  return template
    .replaceAll("{instansi}", ctx.instansi)
    .replaceAll("{objek}", ctx.objek)
    .replaceAll("{lokasi}", ctx.lokasi)
    .replaceAll("{pejabat}", ctx.pejabat)
    .replaceAll("{angka}", String(faker.number.int({ min: 12, max: 950 })))
    .replaceAll("{persen}", String(faker.number.int({ min: 15, max: 98 })))
    .replaceAll("{bulan}", faker.helpers.arrayElement(BULAN))
    .replaceAll("{tahun}", String(faker.number.int({ min: 2025, max: 2027 })));
}

function paragraph(ctx: Ctx): string {
  const count = faker.number.int({ min: 4, max: 6 });
  return faker.helpers.arrayElements(KALIMAT, count).map((t) => fill(t, ctx)).join(" ");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildArticle(index: number, categoryName: string) {
  const ctx: Ctx = {
    instansi: faker.helpers.arrayElement(INSTANSI),
    objek: faker.helpers.arrayElement(OBJEK_PER_KATEGORI[categoryName]),
    lokasi: faker.helpers.arrayElement(LOKASI),
    pejabat: fullName(),
  };
  const title = `${ctx.instansi} ${faker.helpers.arrayElement(KATA_KERJA)} ${ctx.objek} di ${ctx.lokasi}`;
  const slug = `${slugify(title)}-${index + 1}`;

  const sections = faker.helpers.arrayElements(SUBJUDUL, 4);
  const parts: string[] = [paragraph(ctx)];
  for (const heading of sections) {
    parts.push(`## ${heading}`);
    const paragraphs = faker.number.int({ min: 2, max: 3 });
    for (let p = 0; p < paragraphs; p++) parts.push(paragraph(ctx));
  }
  const content = parts.join("\n\n");
  const lead = paragraph(ctx);
  const excerpt = lead.length <= 500 ? lead : lead.slice(0, 497).replace(/\s+\S*$/, "") + "…";

  const createdAt = faker.date.between({ from: "2024-01-01T00:00:00Z", to: "2026-10-31T23:59:59Z" });
  const updatedAt = new Date(createdAt.getTime() + faker.number.int({ min: 0, max: 14 * 24 * 3600 }) * 1000);
  // Tetap satu panggilan faker supaya urutan acak (judul, slug, isi) tidak berubah.
  const imageNo = faker.number.int({ min: 1, max: IMAGES_PER_CATEGORY });

  return {
    title,
    slug,
    excerpt,
    content,
    imageUrl: `/images/articles/${slugify(categoryName)}-${imageNo}.jpg`,
    createdAt,
    updatedAt,
  };
}

async function insertBatch(client: Client, table: string, columns: string[], rows: unknown[][]) {
  const placeholders = rows
    .map((_, r) => `(${columns.map((_, c) => `$${r * columns.length + c + 1}`).join(", ")})`)
    .join(", ");
  await client.query(`INSERT INTO ${table} (${columns.join(", ")}) VALUES ${placeholders}`, rows.flat());
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diatur (lihat .env.example).");

  faker.seed(FAKER_SEED);
  const client = new Client({ connectionString });
  await client.connect();
  console.log("Terhubung ke PostgreSQL, membuat skema…");

  try {
    await client.query("BEGIN");
    await client.query(readFileSync(join(ROOT, "db", "schema.sql"), "utf8"));

    const categories = CATEGORY_NAMES.map((name) => ({ id: faker.string.uuid(), name }));
    await insertBatch(client, "categories", ["category_id", "category_name"], categories.map((c) => [c.id, c.name]));

    const authors = Array.from({ length: TOTAL_AUTHORS }, (_, i) => {
      const name = fullName();
      const no = String(i + 1).padStart(2, "0");
      return {
        id: faker.string.uuid(),
        name,
        email: `${slugify(name).replace(/-/g, ".")}.${no}@portal.go.id`,
        avatarUrl: `/images/avatars/avatar-${no}.jpg`,
      };
    });
    await insertBatch(
      client,
      "authors",
      ["author_id", "name", "email", "avatar_url"],
      authors.map((a) => [a.id, a.name, a.email, a.avatarUrl]),
    );

    const articleColumns = [
      "article_id", "title", "slug", "excerpt", "content", "image_url",
      "author_id", "category_id", "created_at", "updated_at",
    ];
    const slugs: string[] = [];
    let batch: unknown[][] = [];
    for (let i = 0; i < TOTAL_ARTICLES; i++) {
      const category = faker.helpers.arrayElement(categories);
      const author = faker.helpers.arrayElement(authors);
      const a = buildArticle(i, category.name);
      slugs.push(a.slug);
      batch.push([
        faker.string.uuid(), a.title, a.slug, a.excerpt, a.content, a.imageUrl,
        author.id, category.id, a.createdAt, a.updatedAt,
      ]);
      if (batch.length === BATCH_SIZE) {
        await insertBatch(client, "articles", articleColumns, batch);
        batch = [];
        process.stdout.write(`\r  articles: ${i + 1}/${TOTAL_ARTICLES}`);
      }
    }
    if (batch.length) await insertBatch(client, "articles", articleColumns, batch);
    await client.query("COMMIT");
    await client.query("ANALYZE");

    const { rows } = await client.query<{ authors: string; categories: string; articles: string }>(
      `SELECT (SELECT COUNT(*) FROM authors) AS authors,
              (SELECT COUNT(*) FROM categories) AS categories,
              (SELECT COUNT(*) FROM articles) AS articles`,
    );
    const total = Number(rows[0].authors) + Number(rows[0].categories) + Number(rows[0].articles);
    console.log(`\nSelesai: authors=${rows[0].authors}, categories=${rows[0].categories}, articles=${rows[0].articles} (total ${total} baris)`);

    const slugFile = join(ROOT, "load-test", "k6", "slugs.json");
    mkdirSync(dirname(slugFile), { recursive: true });
    writeFileSync(slugFile, JSON.stringify(slugs));
    console.log(`Daftar slug ditulis ke ${slugFile}`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
