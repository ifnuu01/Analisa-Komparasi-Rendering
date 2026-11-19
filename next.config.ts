import type { NextConfig } from "next";

// Konfigurasi dibuat seminimal mungkin supaya ketiga rute diuji dengan
// pengaturan yang sama. cacheComponents sengaja tidak diaktifkan (Bab III).
// Gambar hanya dari /images karena jaringan uji tidak terhubung internet.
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
