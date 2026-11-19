import type { Metadata } from "next";
import "./globals.css";

// Pakai font sistem (bukan next/font/google) supaya build tidak butuh internet.
export const metadata: Metadata = {
  title: "Portal Informasi Publik",
  description:
    "Purwarupa web portal informasi publik untuk komparasi kinerja CSR, SSR, dan ISR berbasis Next.js.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-ink">{children}</body>
    </html>
  );
}
