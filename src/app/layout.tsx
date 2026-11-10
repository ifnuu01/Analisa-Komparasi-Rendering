import type { Metadata } from "next";
import "./globals.css";

// Font sistem (tanpa next/font/google) agar build tidak bergantung internet
// dan tidak ada aset font tambahan yang memengaruhi pengukuran.
export const metadata: Metadata = {
  title: "Portal Informasi Publik",
  description:
    "Purwarupa web portal informasi publik untuk komparasi kinerja CSR, SSR, dan ISR berbasis Next.js.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white text-slate-900">{children}</body>
    </html>
  );
}
