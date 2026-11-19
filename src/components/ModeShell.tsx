import type { RenderMode } from "@/lib/types";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

// Header dan footer yang sama untuk semua halaman.
export function ModeShell({ mode, children }: { mode?: RenderMode; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader mode={mode} />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </>
  );
}
