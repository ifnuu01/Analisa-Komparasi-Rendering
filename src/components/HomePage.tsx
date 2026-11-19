import "server-only";
import Image from "next/image";
import Link from "next/link";
import { getCategoriesWithCount, getLatestArticles } from "@/lib/articles";
import type { RenderMode } from "@/lib/types";
import { ArticleMeta } from "./ArticleMeta";
import { ArrowRightIcon } from "./Icons";

function ReadMore({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-brand"
    >
      Baca Selengkapnya
      <ArrowRightIcon className="h-4 w-4" />
    </Link>
  );
}

// Beranda (Gambar 3.5). Hanya untuk navigasi, bukan objek uji. Isinya sama
// untuk ketiga mode, yang beda cuma tujuan tautannya.
export async function HomePage({ mode }: { mode: RenderMode }) {
  const [articles, categories] = await Promise.all([
    getLatestArticles(9),
    getCategoriesWithCount(),
  ]);
  const [featured, ...rest] = articles;

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/80 bg-ink">
        {/* Gambar latar statis */}
        <Image
          src="/images/articles/infrastruktur-3.jpg"
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-ink/60" />
        <div className="relative mx-auto max-w-6xl px-4 py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-white/80">
            Berita Daerah
          </p>
          <h1 className="mt-3 max-w-5xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Informasi publik terkini dari pemerintah daerah untuk masyarakat.
          </h1>
        </div>
      </section>

      <div className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-sm font-bold text-ink">Kategori Berita</span>
          <div className="flex flex-wrap gap-2 text-sm">
            {categories.slice(0, 5).map((c) => (
              <span key={c.id} className="rounded-full border border-line px-3 py-1 text-muted">
                {c.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4">
        {featured ? (
          <section className="grid gap-8 border-b border-line py-10 md:grid-cols-2">
            <Image
              src={featured.imageUrl}
              alt={featured.title}
              width={1600}
              height={900}
              preload
              sizes="(max-width: 768px) 100vw, 560px"
              className="aspect-video h-auto w-full rounded-lg bg-surface object-cover"
            />
            <div className="flex flex-col">
              <ArticleMeta category={featured.categoryName} date={featured.createdAt} />
              <h2 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-ink sm:text-3xl">
                {featured.title}
              </h2>
              <p className="mt-3 leading-relaxed text-muted">{featured.excerpt}</p>
              <div className="mt-auto self-end pt-4">
                <ReadMore href={`/${mode}/${featured.slug}`} />
              </div>
            </div>
          </section>
        ) : null}

        <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_300px]">
          <section>
            <div className="flex items-end justify-between border-b border-line pb-3">
              <h2 className="section-title text-xl">Berita Terbaru</h2>
              <span className="text-sm text-muted">{rest.length} berita</span>
            </div>
            <ul className="divide-y divide-line">
              {rest.map((a) => (
                <li key={a.id} className="grid gap-5 py-6 sm:grid-cols-[220px_1fr]">
                  <Image
                    src={a.imageUrl}
                    alt={a.title}
                    width={1600}
                    height={900}
                    sizes="(max-width: 640px) 100vw, 220px"
                    className="aspect-video h-auto w-full rounded-md bg-surface object-cover"
                  />
                  <div className="flex flex-col">
                    <ArticleMeta category={a.categoryName} date={a.createdAt} />
                    <h3 className="mt-2 text-lg font-bold leading-snug text-ink">{a.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-muted">{a.excerpt}</p>
                    <p className="mt-1 text-xs text-muted">Oleh {a.authorName}</p>
                    <div className="mt-3 self-end">
                      <ReadMore href={`/${mode}/${a.slug}`} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <aside>
            <div className="border-b border-line pb-3">
              <h2 className="section-title text-xl">Kategori</h2>
            </div>
            <ul className="divide-y divide-line text-sm">
              {categories.map((c) => (
                <li key={c.id} className="flex justify-between py-2.5">
                  <span className="text-ink">{c.name}</span>
                  <span className="tabular-nums text-muted">{c.total.toLocaleString("id-ID")}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </>
  );
}
