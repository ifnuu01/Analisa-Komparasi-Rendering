import { notFound } from "next/navigation";
import { ArticleView } from "@/components/ArticleView";
import { getArticleBySlug } from "@/lib/articles";

// SSR: HTML dibuat ulang di peladen pada tiap permintaan, tanpa cache.
// Sengaja tanpa loading.tsx/Suspense supaya respons dikirim utuh setelah
// kueri selesai, jadi TTFB tidak terpengaruh streaming (Bab 3.4).
export const dynamic = "force-dynamic";

export default async function SsrArticlePage({ params }: PageProps<"/ssr/[slug]">) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();
  return <ArticleView article={article} mode="ssr" />;
}
