import Link from "next/link";
import type { RenderMode } from "@/lib/types";

type Props = { mode?: RenderMode };

export function SiteHeader({ mode }: Props) {
  const homeHref = mode ? `/${mode}` : "/";
  return (
    <header className="border-b border-slate-200 bg-slate-50">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href={homeHref} className="font-bold tracking-tight text-slate-900">
          Portal Informasi Publik
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          {mode ? (
            <span className="rounded bg-slate-200 px-2 py-1 font-mono text-xs uppercase text-slate-700">
              {mode}
            </span>
          ) : null}
          <Link href="/" className="rounded bg-slate-900 px-3 py-1.5 text-white">
            Ganti Mode
          </Link>
        </nav>
      </div>
    </header>
  );
}
