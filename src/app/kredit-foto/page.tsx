import type { Metadata } from "next";
import { ModeShell } from "@/components/ModeShell";
import credits from "@/lib/photo-credits.json";

export const metadata: Metadata = { title: "Kredit Foto · Portal Informasi Publik" };

// Lisensi Creative Commons mewajibkan nama pembuat dan lisensi dicantumkan.
export default function PhotoCreditsPage() {
  return (
    <ModeShell>
      <main className="mx-auto w-full max-w-6xl px-4 py-14">
        <h1 className="section-title text-3xl">Kredit Foto</h1>
        <p className="mt-5 max-w-2xl leading-relaxed text-muted">
          Foto artikel diambil dari Wikimedia Commons, dipotong ke 1600x900 piksel, dan disajikan
          secara lokal. Artikel dalam purwarupa ini adalah data sintetis, sehingga foto hanya
          ilustrasi kategori dan tidak menggambarkan peristiwa pada artikel.
        </p>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink/80 text-ink">
              <tr>
                <th className="py-2 pr-4 font-bold">Berkas</th>
                <th className="py-2 pr-4 font-bold">Pembuat</th>
                <th className="py-2 pr-4 font-bold">Lisensi</th>
                <th className="py-2 font-bold">Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-muted">
              {credits.map((c) => (
                <tr key={c.file}>
                  <td className="py-2 pr-4 font-mono text-xs text-ink">{c.file}</td>
                  <td className="py-2 pr-4">{c.artist}</td>
                  <td className="py-2 pr-4">
                    {c.licenseUrl ? (
                      <a href={c.licenseUrl} className="underline underline-offset-2">
                        {c.license}
                      </a>
                    ) : (
                      c.license
                    )}
                  </td>
                  <td className="py-2">
                    <a href={c.source} className="text-brand underline underline-offset-2">
                      {c.title}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </ModeShell>
  );
}
