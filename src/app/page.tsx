import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { RENDER_MODES, RENDER_MODE_LABEL } from "@/lib/types";

const DESCRIPTION = {
  csr: "Peladen mengirim kerangka halaman; data artikel diambil peramban lewat useEffect ke /api/artikel/[slug].",
  ssr: "HTML dibuat di peladen pada setiap permintaan (force-dynamic) dengan kueri JOIN ke PostgreSQL.",
  isr: "10.000 halaman dibuat saat build (generateStaticParams), disajikan dari cache, regenerasi tiap 60 detik.",
} as const;

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <h1 className="text-3xl font-bold">Pilih Strategi Perenderan</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Ketiga rute memakai komponen antarmuka, tata letak, kueri basis data, dan aset yang identik.
          Perbedaannya hanya pada strategi pengambilan data dan perenderan.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {RENDER_MODES.map((mode) => (
            <Link
              key={mode}
              href={`/${mode}`}
              className="rounded-lg border border-slate-200 p-5 transition hover:border-slate-900"
            >
              <p className="font-mono text-sm uppercase text-slate-500">/{mode}</p>
              <p className="mt-1 text-lg font-semibold">{RENDER_MODE_LABEL[mode]}</p>
              <p className="mt-2 text-sm text-slate-600">{DESCRIPTION[mode]}</p>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
