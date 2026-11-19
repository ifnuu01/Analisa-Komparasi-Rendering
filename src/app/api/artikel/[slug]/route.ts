import { getArticleBySlug } from "@/lib/articles";

// Endpoint data untuk /csr/[slug]. Kueri basis data versi CSR terjadi di sini,
// tanpa cache (Bab 2.3.1).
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
