import { notFound } from "next/navigation";
import { ArticleView } from "@/components/ArticleView";
import { getAllSlugs, getArticleBySlug } from "@/lib/articles";

/**
 * INCREMENTAL STATIC REGENERATION (ISR)
 * - Seluruh 10.000 halaman dibuat saat `next build` via generateStaticParams.
 * - Disajikan dari cache peladen; setelah 60 detik permintaan berikutnya
 *   tetap menerima versi lama (STALE) sementara regenerasi berjalan di latar.
 * - Status cache terlihat pada header `x-nextjs-cache` (HIT/STALE/MISS).
 */
export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const slugs = await getAllSlugs();
  return slugs.map((slug) => ({ slug }));
}

export default async function IsrArticlePage({ params }: PageProps<"/isr/[slug]">) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();
  return <ArticleView article={article} mode="isr" />;
}
