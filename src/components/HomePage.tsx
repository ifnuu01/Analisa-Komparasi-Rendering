import "server-only";
import { getCategoriesWithCount, getLatestArticles } from "@/lib/articles";
import type { RenderMode } from "@/lib/types";
import { HomeView } from "./HomeView";

/**
 * Beranda dirender dengan cara yang sama untuk ketiga mode karena bukan
 * objek pengujian; yang berbeda hanya tujuan tautan (/csr|/ssr|/isr/[slug]).
 */
export async function HomePage({ mode }: { mode: RenderMode }) {
  const [articles, categories] = await Promise.all([
    getLatestArticles(9),
    getCategoriesWithCount(),
  ]);
  return <HomeView mode={mode} articles={articles} categories={categories} />;
}
