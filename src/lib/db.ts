import { Pool } from "pg";

// Satu pool PostgreSQL untuk semua rute. Maksimal 10 koneksi, nilai bawaan
// node-postgres (Bab 3.3).
const globalForPool = globalThis as unknown as { pgPool?: Pool };

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL belum diatur. Salin .env.example menjadi .env.");
  }
  // Saat build, 11 worker membuat halaman ISR bersamaan. Pool dikecilkan supaya
  // total koneksi tidak melewati max_connections PostgreSQL (100).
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
