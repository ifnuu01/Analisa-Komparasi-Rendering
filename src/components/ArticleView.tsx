import Image from "next/image";
import Link from "next/link";
import { formatDate, parseContent } from "@/lib/content";
import type { ArticleDetail, RenderMode } from "@/lib/types";
import { ArticleMeta } from "./ArticleMeta";
import { ChevronRightIcon } from "./Icons";

type Props = { article: ArticleDetail; mode: RenderMode };

// Halaman Detail Artikel (Gambar 3.6). Dipakai /csr, /ssr, dan /isr tanpa
// perbedaan, jadi selisih metrik hanya datang dari cara perenderannya.
// Tidak memakai hook supaya bisa dirender di server maupun klien.
export function ArticleView({ article, mode }: Props) {
  const blocks = parseContent(article.content);
  const headings = blocks.filter((b) => b.type === "heading");

  return (
    <article className="mx-auto max-w-6xl px-4">
      {/* Sejajar tepi kiri kontainer, sesuai wireframe */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 pt-6 text-sm text-muted">
        <Link href={`/${mode}`} className="hover:text-brand">
          Beranda
        </Link>
        <ChevronRightIcon className="h-3.5 w-3.5" />
        <span className="text-ink">{article.category.name}</span>
      </nav>

      <header className="mx-auto max-w-3xl">
        <div className="mt-5">
          <ArticleMeta category={article.category.name} date={article.createdAt} />
        </div>

        <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
          {article.title}
        </h1>

        <div className="mt-6 flex items-center gap-3 border-b border-line pb-5">
          <Image
            src={article.author.avatarUrl}
            alt={`Foto ${article.author.name}`}
            width={44}
            height={44}
            className="h-11 w-11 rounded-full bg-surface object-cover"
          />
          <div className="text-sm">
            <p className="font-semibold text-ink">{article.author.name}</p>
            <p className="text-muted">Penulis</p>
          </div>
        </div>
      </header>

      <figure className="mt-6">
        {/* Elemen LCP */}
        <Image
          src={article.imageUrl}
          alt={article.title}
          width={1600}
          height={900}
          preload
          sizes="(max-width: 1152px) 100vw, 1120px"
          className="aspect-video h-auto w-full rounded-lg bg-surface object-cover"
        />
        <figcaption className="mt-2 text-xs text-muted">
          Ilustrasi: {article.category.name}. Sumber foto tercantum pada halaman Kredit Foto.
        </figcaption>
      </figure>

      <div className="mt-10 grid gap-10 border-t border-ink/80 pt-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <p className="text-sm font-bold text-ink">Daftar Isi</p>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            {headings.map((h) => (
              <li key={h.id}>
                <a
                  href={`#${h.id}`}
                  className="block border-l-2 border-line py-1.5 pl-4 hover:border-brand hover:text-brand"
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <div className="max-w-3xl">
          <p className="text-lg font-medium leading-relaxed text-ink">{article.excerpt}</p>
          <div className="mt-6 space-y-5 leading-relaxed text-ink/85">
            {blocks.map((block, i) =>
              block.type === "heading" ? (
                <h2
                  key={block.id}
                  id={block.id}
                  className="pt-4 text-xl font-bold text-ink"
                >
                  {block.text}
                </h2>
              ) : (
                <p key={i}>{block.text}</p>
              ),
            )}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5 text-sm">
            <span className="text-muted">
              Diperbarui <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-muted">Bagikan:</span>
              {["Facebook", "X", "WhatsApp"].map((name) => (
                <span
                  key={name}
                  className="rounded border border-brand px-3 py-1 font-medium text-brand"
                >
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
