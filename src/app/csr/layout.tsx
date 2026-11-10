import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function Layout({ children }: LayoutProps<"/csr">) {
  return (
    <>
      <SiteHeader mode="csr" />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </>
  );
}
