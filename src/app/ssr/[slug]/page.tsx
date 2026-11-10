import { notFound } from "next/navigation";
import { ArticleView } from "@/components/ArticleView";
import { getArticleBySlug } from "@/lib/articles";

/**
 * SERVER-SIDE RENDERING (SSR)
 * Dynamic Rendering: HTML dibuat di peladen pada SETIAP permintaan tanpa cache.
 * Tidak memakai loading.tsx maupun Suspense, sehingga respons dikirim utuh
 * setelah kueri selesai (TTFB tidak dipengaruhi streaming) — Bab 3.4.
 */
export const dynamic = "force-dynamic";

export default async function SsrArticlePage({ params }: PageProps<"/ssr/[slug]">) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();
  return <ArticleView article={article} mode="ssr" />;
}
