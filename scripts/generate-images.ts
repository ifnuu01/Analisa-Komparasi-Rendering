/**
 * Membangkitkan aset gambar lokal secara deterministik (seed tetap):
 * - 24 gambar unggulan artikel 1600x900 JPEG (elemen LCP)
 * - 50 foto profil penulis 160x160 JPEG
 * Jaringan uji P2P tidak terhubung internet, sehingga gambar wajib lokal.
 * Gambar boleh diganti foto asli selama nama berkas dan dimensinya sama.
 *
 * Pemakaian: npm run images:generate
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = join(__dirname, "..");
const ARTICLE_DIR = join(ROOT, "public", "images", "articles");
const AVATAR_DIR = join(ROOT, "public", "images", "avatars");

// PRNG deterministik (mulberry32)
function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%)`;

function sceneSvg(rand: () => number, w: number, h: number): string {
  const hue = rand() * 360;
  const skyTop = hsl(hue, 55, 70);
  const skyBottom = hsl((hue + 40) % 360, 65, 88);
  const sunX = w * (0.15 + rand() * 0.7);
  const sunY = h * (0.15 + rand() * 0.25);

  const layers: string[] = [];
  for (let layer = 0; layer < 4; layer++) {
    const baseY = h * (0.45 + layer * 0.12);
    const points: string[] = [`0,${h}`];
    const steps = 12 + layer * 4;
    for (let i = 0; i <= steps; i++) {
      const x = (w / steps) * i;
      const y = baseY - rand() * h * (0.18 - layer * 0.03);
      points.push(`${x.toFixed(0)},${y.toFixed(0)}`);
    }
    points.push(`${w},${h}`);
    const color = hsl((hue + 120 + layer * 15) % 360, 30 + layer * 8, 55 - layer * 11);
    layers.push(`<polygon points="${points.join(" ")}" fill="${color}"/>`);
  }

  // siluet bangunan kota
  const buildings: string[] = [];
  let x = 0;
  while (x < w) {
    const bw = 40 + rand() * 120;
    const bh = h * (0.08 + rand() * 0.3);
    const by = h * 0.82 - bh;
    buildings.push(
      `<rect x="${x.toFixed(0)}" y="${by.toFixed(0)}" width="${bw.toFixed(0)}" height="${(h - by).toFixed(0)}" fill="${hsl(hue + 200, 20, 20 + rand() * 15)}"/>`,
    );
    x += bw + rand() * 18;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/>
    </linearGradient>
    <radialGradient id="sun"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#sky)"/>
  <circle cx="${sunX}" cy="${sunY}" r="${h * 0.22}" fill="url(#sun)"/>
  <circle cx="${sunX}" cy="${sunY}" r="${h * 0.06}" fill="#fff8d6"/>
  ${layers.join("\n")}
  ${buildings.join("\n")}
</svg>`;
}

/** Lapisan derau agar ukuran & kompleksitas berkas menyerupai foto asli. */
function noiseLayer(rand: () => number, w: number, h: number): Buffer {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = Math.floor(rand() * 255);
    const c = Math.floor(rand() * 255);
    buf[i * 4] = v;
    buf[i * 4 + 1] = c;
    buf[i * 4 + 2] = v;
    buf[i * 4 + 3] = 70;
  }
  return buf;
}

async function generateArticleImages(count: number) {
  mkdirSync(ARTICLE_DIR, { recursive: true });
  const W = 1600;
  const H = 900;
  for (let i = 1; i <= count; i++) {
    const rand = prng(1000 + i);
    const file = join(ARTICLE_DIR, `article-${String(i).padStart(2, "0")}.jpg`);
    await sharp(Buffer.from(sceneSvg(rand, W, H)))
      .composite([{ input: noiseLayer(rand, W, H), raw: { width: W, height: H, channels: 4 }, blend: "overlay" }])
      .jpeg({ quality: 90 })
      .toFile(file);
    console.log("  ", file);
  }
}

async function generateAvatars(count: number) {
  mkdirSync(AVATAR_DIR, { recursive: true });
  const S = 160;
  for (let i = 1; i <= count; i++) {
    const rand = prng(5000 + i);
    const hue = rand() * 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
      <rect width="100%" height="100%" fill="${hsl(hue, 45, 80)}"/>
      <circle cx="${S / 2}" cy="${S * 0.4}" r="${S * 0.2}" fill="${hsl(hue, 35, 45)}"/>
      <ellipse cx="${S / 2}" cy="${S * 0.98}" rx="${S * 0.38}" ry="${S * 0.34}" fill="${hsl(hue, 35, 45)}"/>
    </svg>`;
    await sharp(Buffer.from(svg))
      .jpeg({ quality: 85 })
      .toFile(join(AVATAR_DIR, `avatar-${String(i).padStart(2, "0")}.jpg`));
  }
  console.log(`   ${count} avatar di ${AVATAR_DIR}`);
}

async function main() {
  console.log("Membangkitkan gambar artikel…");
  await generateArticleImages(24);
  console.log("Membangkitkan avatar penulis…");
  await generateAvatars(50);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
