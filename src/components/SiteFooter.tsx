import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-20 bg-brand text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold">Purwarupa Uji Rendering</p>
          <p className="mt-2 text-white/85">
            Purwarupa penelitian komparasi kinerja CSR, SSR, dan ISR berbasis Next.js.
          </p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wide">Kontak</p>
          <p className="mt-3 text-white/85">Jl. Sambaliung No. 9, Samarinda, Kalimantan Timur</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wide">Layanan</p>
          <p className="mt-3 text-white/85">Pengaduan · PPID · Data Terbuka</p>
        </div>
      </div>
      <div className="border-t border-white/25">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-white/85">
          <span>© 2026 Purwarupa Uji Rendering, Skripsi Universitas Mulawarman</span>
          <Link href="/kredit-foto" prefetch={false} className="underline underline-offset-2 hover:text-white">
            Kredit foto
          </Link>
        </div>
      </div>
    </footer>
  );
}
