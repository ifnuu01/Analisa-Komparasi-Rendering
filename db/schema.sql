-- Skema basis data pengujian (Tabel 3.1 & Gambar 3.2)
-- Relasi one-to-many: authors 1..N articles, categories 1..N articles.

DROP TABLE IF EXISTS articles;
DROP TABLE IF EXISTS authors;
DROP TABLE IF EXISTS categories;

CREATE TABLE authors (
  author_id  UUID PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL UNIQUE,
  avatar_url VARCHAR(500) NOT NULL
);

CREATE TABLE categories (
  category_id   UUID PRIMARY KEY,
  category_name VARCHAR(50) NOT NULL
);

CREATE TABLE articles (
  article_id  UUID PRIMARY KEY,
  title       VARCHAR(255) NOT NULL,
  slug        VARCHAR(255) NOT NULL UNIQUE, -- indeks unik: pencarian tanpa full table scan
  excerpt     VARCHAR(500) NOT NULL,
  content     TEXT NOT NULL,
  image_url   VARCHAR(500) NOT NULL,
  author_id   UUID NOT NULL REFERENCES authors (author_id),
  category_id UUID NOT NULL REFERENCES categories (category_id),
  created_at  TIMESTAMP NOT NULL,
  updated_at  TIMESTAMP NOT NULL
);
