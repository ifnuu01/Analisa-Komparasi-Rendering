import "server-only";
import { getPool } from "./db";
import type { ArticleDetail, ArticleSummary, CategoryWithCount } from "./types";

/**
 * Kueri halaman detail artikel — IDENTIK untuk ketiga arsitektur:
 * - CSR : dipanggil oleh Route Handler /api/artikel/[slug]
 * - SSR : dipanggil Server Component setiap permintaan
 * - ISR : dipanggil Server Component saat build & regenerasi latar belakang
 *
 * Pencarian memakai indeks unik pada kolom slug lalu multi-table JOIN
 * ke authors dan categories (Bab 3.3).
 */
const ARTICLE_DETAIL_SQL = `
  SELECT
    a.article_id,
    a.title,
    a.slug,
    a.excerpt,
    a.content,
    a.image_url,
    a.created_at,
    a.updated_at,
    au.author_id,
    au.name        AS author_name,
    au.avatar_url  AS author_avatar_url,
    c.category_id,
    c.category_name
  FROM articles a
  JOIN authors au   ON au.author_id = a.author_id
  JOIN categories c ON c.category_id = a.category_id
  WHERE a.slug = $1
  LIMIT 1
`;

type ArticleDetailRow = {
  article_id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image_url: string;
  created_at: Date;
  updated_at: Date;
  author_id: string;
  author_name: string;
  author_avatar_url: string;
  category_id: string;
  category_name: string;
};

function toArticleDetail(row: ArticleDetailRow): ArticleDetail {
  return {
    id: row.article_id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    imageUrl: row.image_url,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    author: {
      id: row.author_id,
      name: row.author_name,
      avatarUrl: row.author_avatar_url,
    },
    category: { id: row.category_id, name: row.category_name },
  };
}

export async function getArticleBySlug(slug: string): Promise<ArticleDetail | null> {
  const { rows } = await getPool().query<ArticleDetailRow>(ARTICLE_DETAIL_SQL, [slug]);
  const row = rows[0];
  if (!row) return null;
  return toArticleDetail(row);
}

/** Seluruh slug untuk generateStaticParams pada rute /isr (10.000 halaman). */
export async function getAllSlugs(): Promise<string[]> {
  const { rows } = await getPool().query<{ slug: string }>(
    "SELECT slug FROM articles ORDER BY created_at DESC",
  );
  return rows.map((r) => r.slug);
}

type ArticleSummaryRow = {
  article_id: string;
  title: string;
  slug: string;
  excerpt: string;
  image_url: string;
  created_at: Date;
  author_name: string;
  category_name: string;
};

/** Daftar artikel terbaru untuk Halaman Beranda (bukan objek pengujian). */
export async function getLatestArticles(limit: number): Promise<ArticleSummary[]> {
  const { rows } = await getPool().query<ArticleSummaryRow>(
    `SELECT a.article_id, a.title, a.slug, a.excerpt, a.image_url, a.created_at,
            au.name AS author_name, c.category_name
       FROM articles a
       JOIN authors au   ON au.author_id = a.author_id
       JOIN categories c ON c.category_id = a.category_id
      ORDER BY a.created_at DESC
      LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({
    id: r.article_id,
    title: r.title,
    slug: r.slug,
    excerpt: r.excerpt,
    imageUrl: r.image_url,
    createdAt: r.created_at.toISOString(),
    authorName: r.author_name,
    categoryName: r.category_name,
  }));
}

export async function getCategoriesWithCount(): Promise<CategoryWithCount[]> {
  const { rows } = await getPool().query<{
    category_id: string;
    category_name: string;
    total: string;
  }>(
    `SELECT c.category_id, c.category_name, COUNT(a.article_id) AS total
       FROM categories c
       LEFT JOIN articles a ON a.category_id = c.category_id
      GROUP BY c.category_id, c.category_name
      ORDER BY c.category_name`,
  );
  return rows.map((r) => ({
    id: r.category_id,
    name: r.category_name,
    total: Number(r.total),
  }));
}
