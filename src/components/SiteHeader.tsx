import Link from "next/link";
import { RENDER_MODE_LABEL, type RenderMode } from "@/lib/types";

// Navbar sticky, ikut menampilkan mode yang sedang dibuka.
export function SiteHeader({ mode }: { mode?: RenderMode }) {
  return (
    <header className="sticky top-0 z-10 border-b border-ink/80 bg-white">
      <p className="bg-brand text-white">
        <span className="mx-auto block max-w-6xl truncate px-4 py-2 text-xs sm:text-sm">
          Analisis Komparasi Kinerja Rendering CSR, SSR, dan ISR Berbasis Next.js
          {mode ? ` · Rute ini: ${RENDER_MODE_LABEL[mode]} (${mode.toUpperCase()})` : ""}
        </span>
      </p>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="leading-tight">
          <p className="text-sm font-bold uppercase tracking-wide text-ink sm:text-base">
            Purwarupa Uji Rendering
          </p>
          <p className="text-xs text-muted">Sampel Eksperimen Skripsi</p>
        </div>
        <Link
          href={`/${mode ?? "ssr"}`}
          className="border-b-2 border-brand pb-0.5 text-sm font-medium text-ink"
        >
          Beranda
        </Link>
      </div>
    </header>
  );
}
