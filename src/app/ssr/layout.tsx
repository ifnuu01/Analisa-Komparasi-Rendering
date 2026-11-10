import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function Layout({ children }: LayoutProps<"/ssr">) {
  return (
    <>
      <SiteHeader mode="ssr" />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </>
  );
}
