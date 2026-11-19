// Kerangka loading untuk /csr. Ukurannya dibuat mirip ArticleView supaya
// tata letak tidak banyak bergeser saat data datang.
export function ArticleSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat artikel…</span>
      <div className="pt-6">
        <div className="h-4 w-40 rounded bg-surface" />
      </div>
      <div className="mx-auto max-w-3xl">
        <div className="mt-5 h-5 w-56 rounded bg-surface" />
        <div className="mt-3 h-9 w-full rounded bg-surface" />
        <div className="mt-3 h-9 w-4/5 rounded bg-surface" />
        <div className="mt-6 flex items-center gap-3 border-b border-line pb-5">
          <div className="h-11 w-11 rounded-full bg-surface" />
          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-surface" />
            <div className="h-3 w-16 rounded bg-surface" />
          </div>
        </div>
      </div>
      <div className="mt-6 aspect-video w-full rounded-lg bg-surface" />
      <div className="mt-10 space-y-3 border-t border-ink/80 pt-10">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-4 rounded bg-surface" />
        ))}
      </div>
    </div>
  );
}
