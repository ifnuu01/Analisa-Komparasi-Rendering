import { Pool } from "pg";

/**
 * Connection pool PostgreSQL bersama untuk seluruh rute.
 * Maksimal 10 koneksi sesuai nilai bawaan node-postgres (Bab 3.3),
 * untuk mencegah connection starvation saat uji beban konkurensi tinggi.
 */
const globalForPool = globalThis as unknown as { pgPool?: Pool };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL belum diatur. Salin .env.example menjadi .env.");
  }
  // Saat `next build`, banyak worker paralel membuat 10.000 halaman ISR;
  // pool diperkecil agar total koneksi tidak melampaui max_connections
  // PostgreSQL (100). Saat runtime (`next start`) tetap 10 koneksi.
  const isBuild = process.env.NEXT_PHASE === "phase-production-build";
  return new Pool({
    connectionString,
    max: isBuild ? 2 : Number(process.env.PG_POOL_MAX ?? 10),
  });
}

export function getPool(): Pool {
  if (!globalForPool.pgPool) {
    globalForPool.pgPool = createPool();
  }
  return globalForPool.pgPool;
}
