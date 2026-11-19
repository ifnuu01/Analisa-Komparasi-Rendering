// Isi artikel berupa teks biasa: paragraf dipisah baris kosong, subjudul
// diawali "## ". Parser ini tanpa dependensi supaya bisa dipakai di server
// (SSR/ISR) maupun di peramban (CSR).
export type ContentBlock =
  | { type: "heading"; id: string; text: string }
  | { type: "paragraph"; text: string };

function toAnchorId(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return `${base || "bagian"}-${index}`;
}

export function parseContent(content: string): ContentBlock[] {
  let headingIndex = 0;
  return content
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk): ContentBlock => {
      if (!chunk.startsWith("## ")) return { type: "paragraph", text: chunk };
      const text = chunk.slice(3).trim();
      headingIndex += 1;
      return { type: "heading", id: toAnchorId(text, headingIndex), text };
    });
}

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}
