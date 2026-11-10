import { getArticleBySlug } from "@/lib/articles";

/**
 * Route Handler untuk arsitektur CSR (Bab 2.3.1).
 * Setiap kunjungan /csr/[slug] memicu satu permintaan ke endpoint ini,
 * sehingga kueri basis data CSR terjadi di sini — tanpa cache.
 */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, ctx: RouteContext<"/api/artikel/[slug]">) {
  const { slug } = await ctx.params;
  const article = await getArticleBySlug(slug);
  if (!article) {
    return Response.json({ message: "Artikel tidak ditemukan" }, { status: 404 });
  }
  return Response.json(article, {
    headers: { "Cache-Control": "no-store" },
  });
}
