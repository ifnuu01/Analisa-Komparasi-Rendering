"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArticleSkeleton } from "@/components/ArticleSkeleton";
import { ArticleView } from "@/components/ArticleView";
import type { ArticleDetail } from "@/lib/types";

/**
 * CLIENT-SIDE RENDERING (CSR)
 * Peladen hanya mengirim kerangka halaman berstatus loading tanpa data artikel.
 * Setelah bundel JavaScript diunduh dan halaman dihidrasi, peramban mengambil
 * data melalui useEffect ke Route Handler /api/artikel/[slug], lalu merender
 * ArticleView (komponen yang sama dengan /ssr dan /isr).
 */
type State =
  | { status: "loading" }
  | { status: "ready"; article: ArticleDetail }
  | { status: "not-found" }
  | { status: "error" };

export default function CsrArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch(`/api/artikel/${encodeURIComponent(slug)}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.status === 404) return setState({ status: "not-found" });
        if (!res.ok) return setState({ status: "error" });
        const article = (await res.json()) as ArticleDetail;
        setState({ status: "ready", article });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    }

    load();
    return () => controller.abort();
  }, [slug]);

  if (state.status === "loading") return <ArticleSkeleton />;
  if (state.status === "ready") return <ArticleView article={state.article} mode="csr" />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">
        {state.status === "not-found" ? "Artikel tidak ditemukan" : "Gagal memuat artikel"}
      </h1>
    </div>
  );
}
