// Membuat 50 avatar penulis (160x160). Penulisnya fiktif, jadi sengaja tidak
// memakai foto wajah orang sungguhan.
//
// Pemakaian: npm run images:avatars
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = join(__dirname, "..");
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

async function generateAvatars(count: number) {
  mkdirSync(AVATAR_DIR, { recursive: true });
  const S = 160;
  for (let i = 1; i <= count; i++) {
    const rand = prng(5000 + i);
    const hue = rand() * 360;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
      <rect width="100%" height="100%" fill="${hsl(hue, 12, 90)}"/>
      <circle cx="${S / 2}" cy="${S * 0.4}" r="${S * 0.2}" fill="${hsl(hue, 10, 62)}"/>
      <ellipse cx="${S / 2}" cy="${S * 0.98}" rx="${S * 0.38}" ry="${S * 0.34}" fill="${hsl(hue, 10, 62)}"/>
    </svg>`;
    await sharp(Buffer.from(svg))
      .jpeg({ quality: 85 })
      .toFile(join(AVATAR_DIR, `avatar-${String(i).padStart(2, "0")}.jpg`));
  }
  console.log(`   ${count} avatar di ${AVATAR_DIR}`);
}

async function main() {
  console.log("Membangkitkan avatar penulis…");
  await generateAvatars(50);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
