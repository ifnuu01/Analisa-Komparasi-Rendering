/**
 * Kerangka halaman berstatus loading untuk rute /csr (Bab 2.3.1):
 * peladen hanya mengirim kerangka ini tanpa data artikel.
 * Dimensi dibuat mendekati ArticleView agar pergeseran tata letak wajar.
 */
export function ArticleSkeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat artikel…</span>
      <div className="mx-auto max-w-3xl pt-6">
        <div className="h-4 w-40 rounded bg-slate-200" />
        <div className="mt-5 h-9 w-full rounded bg-slate-200" />
        <div className="mt-3 h-9 w-4/5 rounded bg-slate-200" />
        <div className="mt-6 flex items-center gap-3 border-b border-slate-200 pb-5">
          <div className="h-11 w-11 rounded-full bg-slate-200" />
          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-slate-200" />
            <div className="h-3 w-48 rounded bg-slate-200" />
          </div>
        </div>
      </div>
      <div className="mt-6 aspect-video w-full rounded-lg bg-slate-200" />
      <div className="mt-10 space-y-3 border-t border-slate-200 pt-10">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-4 rounded bg-slate-200" />
        ))}
      </div>
    </div>
  );
}
