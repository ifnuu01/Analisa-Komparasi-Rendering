export type ArticleDetail = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string; avatarUrl: string };
  category: { id: string; name: string };
};

export type ArticleSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  imageUrl: string;
  createdAt: string;
  authorName: string;
  categoryName: string;
};

export type CategoryWithCount = { id: string; name: string; total: number };

export const RENDER_MODES = ["csr", "ssr", "isr"] as const;
export type RenderMode = (typeof RENDER_MODES)[number];

export const RENDER_MODE_LABEL: Record<RenderMode, string> = {
  csr: "Client-Side Rendering",
  ssr: "Server-Side Rendering",
  isr: "Incremental Static Regeneration",
};
