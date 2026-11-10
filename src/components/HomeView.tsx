import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/content";
import type { ArticleSummary, CategoryWithCount, RenderMode } from "@/lib/types";
import { RENDER_MODE_LABEL } from "@/lib/types";

type Props = {
  mode: RenderMode;
  articles: ArticleSummary[];
  categories: CategoryWithCount[];
};

/** Halaman Beranda (Gambar 3.5) — navigasi, bukan objek pengujian. */
export function HomeView({ mode, articles, categories }: Props) {
  const [featured, ...rest] = articles;

  return (
    <>
      <section className="bg-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h1 className="max-w-3xl text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
            Informasi publik terkini dari pemerintah daerah untuk masyarakat.
          </h1>
          <p className="mt-3 text-slate-700">
            Mode perenderan aktif: <strong>{RENDER_MODE_LABEL[mode]}</strong> ({mode.toUpperCase()})
          </p>
        </div>
      </section>

      <div className="border-b border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="rounded bg-slate-100 px-3 py-1 text-sm font-medium">Kategori Berita</span>
          <div className="flex flex-wrap gap-2 text-sm">
            {categories.slice(0, 5).map((c) => (
              <span key={c.id} className="rounded bg-slate-100 px-3 py-1">
                {c.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4">
        {featured ? (
          <section className="mt-8 grid gap-6 md:grid-cols-2">
            <Image
              src={featured.imageUrl}
              alt={featured.title}
              width={1600}
              height={900}
              preload
              sizes="(max-width: 768px) 100vw, 560px"
              className="aspect-video h-auto w-full rounded-lg bg-slate-200 object-cover"
            />
            <div className="flex flex-col">
              <p className="text-sm text-slate-500">
                {featured.categoryName} · {formatDate(featured.createdAt)}
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">{featured.title}</h2>
              <p className="mt-3 text-slate-700">{featured.excerpt}</p>
              <Link
                href={`/${mode}/${featured.slug}`}
                className="mt-auto self-end rounded bg-slate-900 px-4 py-2 text-sm text-white"
              >
                Baca selengkapnya
              </Link>
            </div>
          </section>
        ) : null}

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_300px]">
          <section>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-semibold text-slate-900">Berita Terbaru</h2>
              <span className="text-sm text-slate-500">{rest.length} artikel</span>
            </div>
            <ul className="divide-y divide-slate-200">
              {rest.map((a) => (
                <li key={a.id} className="grid gap-4 py-5 sm:grid-cols-[220px_1fr]">
                  <Image
                    src={a.imageUrl}
                    alt={a.title}
                    width={1600}
                    height={900}
                    sizes="(max-width: 640px) 100vw, 220px"
                    className="aspect-video h-auto w-full rounded bg-slate-200 object-cover"
                  />
                  <div className="flex flex-col">
                    <p className="text-xs text-slate-500">
                      {a.categoryName} · {a.authorName} · {formatDate(a.createdAt)}
                    </p>
                    <h3 className="mt-1 font-semibold text-slate-900">{a.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{a.excerpt}</p>
                    <Link
                      href={`/${mode}/${a.slug}`}
                      className="mt-3 self-start rounded bg-slate-100 px-3 py-1.5 text-sm text-slate-800"
                    >
                      Baca selengkapnya
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <aside>
            <h2 className="border-b border-slate-200 pb-3 font-semibold text-slate-900">Kategori</h2>
            <ul className="divide-y divide-slate-200 text-sm">
              {categories.map((c) => (
                <li key={c.id} className="flex justify-between py-2">
                  <span>{c.name}</span>
                  <span className="text-slate-500">{c.total.toLocaleString("id-ID")}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </>
  );
}
