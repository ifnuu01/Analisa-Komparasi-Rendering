import Image from "next/image";
import Link from "next/link";
import { formatDate, parseContent } from "@/lib/content";
import type { ArticleDetail, RenderMode } from "@/lib/types";

type Props = { article: ArticleDetail; mode: RenderMode };

/**
 * Tampilan Halaman Detail Artikel (Gambar 3.6).
 * Komponen ini dipakai IDENTIK oleh /csr, /ssr, dan /isr agar perbedaan
 * metrik hanya berasal dari strategi pengambilan data & perenderan.
 * Tidak memakai hook sehingga dapat dirender di server maupun klien.
 */
export function ArticleView({ article, mode }: Props) {
  const blocks = parseContent(article.content);
  const headings = blocks.filter((b) => b.type === "heading");

  return (
    <article className="mx-auto max-w-6xl px-4">
      <div className="mx-auto max-w-3xl pt-6">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-500">
          <Link href={`/${mode}`} className="hover:text-slate-900">
            Beranda
          </Link>
          <span className="mx-2">›</span>
          <span>{article.category.name}</span>
        </nav>

        <h1 className="mt-4 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
          {article.title}
        </h1>

        <div className="mt-6 flex items-center gap-3 border-b border-slate-200 pb-5">
          <Image
            src={article.author.avatarUrl}
            alt={`Foto ${article.author.name}`}
            width={44}
            height={44}
            className="h-11 w-11 rounded-full bg-slate-200 object-cover"
          />
          <div className="text-sm">
            <p className="font-semibold text-slate-900">{article.author.name}</p>
            <p className="text-slate-500">
              <time dateTime={article.createdAt}>{formatDate(article.createdAt)}</time>
              {" · "}
              {article.category.name}
            </p>
          </div>
        </div>
      </div>

      <figure className="mt-6">
        {/* Elemen Largest Contentful Paint (LCP) */}
        <Image
          src={article.imageUrl}
          alt={article.title}
          width={1600}
          height={900}
          preload
          sizes="(max-width: 1152px) 100vw, 1120px"
          className="aspect-video h-auto w-full rounded-lg bg-slate-200 object-cover"
        />
        <figcaption className="mt-2 text-xs text-slate-500">
          Ilustrasi: {article.category.name} — dokumentasi Portal Informasi Publik.
        </figcaption>
      </figure>

      <div className="mt-10 grid gap-10 border-t border-slate-200 pt-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <p className="text-sm font-semibold text-slate-900">Daftar Isi</p>
          <ul className="mt-3 space-y-2 border-l border-slate-300 pl-4 text-sm text-slate-600">
            {headings.map((h) => (
              <li key={h.id}>
                <a href={`#${h.id}`} className="hover:text-slate-900">
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <div className="max-w-3xl">
          <p className="text-lg font-medium leading-relaxed text-slate-700">{article.excerpt}</p>
          <div className="mt-6 space-y-5 leading-relaxed text-slate-800">
            {blocks.map((block, i) =>
              block.type === "heading" ? (
                <h2
                  key={block.id}
                  id={block.id}
                  className="scroll-mt-6 pt-4 text-xl font-semibold text-slate-900"
                >
                  {block.text}
                </h2>
              ) : (
                <p key={i}>{block.text}</p>
              ),
            )}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5 text-sm">
            <span className="text-slate-500">
              Diperbarui <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
            </span>
            <div className="flex gap-2">
              {["Facebook", "X", "WhatsApp"].map((name) => (
                <span key={name} className="rounded bg-slate-100 px-3 py-1.5 text-slate-700">
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
