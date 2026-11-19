import { notFound } from "next/navigation";
import { ArticleView } from "@/components/ArticleView";
import { getAllSlugs, getArticleBySlug } from "@/lib/articles";

// ISR: 10.000 halaman dibuat saat build lewat generateStaticParams, lalu
// disajikan dari cache. Lewat 60 detik, pengunjung berikutnya masih dapat versi
// lama (STALE) sambil halaman dibuat ulang di latar. Statusnya bisa dilihat di
// header x-nextjs-cache.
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
