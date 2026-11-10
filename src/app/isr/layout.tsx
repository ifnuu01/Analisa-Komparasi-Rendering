import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function Layout({ children }: LayoutProps<"/isr">) {
  return (
    <>
      <SiteHeader mode="isr" />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </>
  );
}
