import type { NextConfig } from "next";

/**
 * Konfigurasi sengaja dibuat minimal agar ketiga rute (/csr, /ssr, /isr)
 * diuji dengan pengaturan yang identik.
 *
 * - cacheComponents TIDAK diaktifkan (sesuai Bab III): ISR memakai model
 *   `export const revalidate` + `generateStaticParams`, SSR memakai
 *   `export const dynamic = "force-dynamic"`.
 * - Gambar dioptimasi oleh next/image (sharp) dan hanya dari folder lokal
 *   /images/** karena jaringan uji tidak terhubung ke internet.
 */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    localPatterns: [{ pathname: "/images/**", search: "" }],
    qualities: [75],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
