export function SiteFooter() {
  return (
    <footer className="mt-16 bg-slate-100">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-slate-600 sm:grid-cols-3">
        <div>
          <p className="font-semibold text-slate-900">Portal Informasi Publik</p>
          <p className="mt-2">
            Purwarupa penelitian komparasi kinerja CSR, SSR, dan ISR berbasis Next.js.
          </p>
        </div>
        <div>
          <p className="font-semibold text-slate-900">Kontak</p>
          <p className="mt-2">Jl. Sambaliung No. 9, Samarinda, Kalimantan Timur</p>
        </div>
        <div>
          <p className="font-semibold text-slate-900">Layanan</p>
          <p className="mt-2">Pengaduan · PPID · Data Terbuka</p>
        </div>
      </div>
    </footer>
  );
}
