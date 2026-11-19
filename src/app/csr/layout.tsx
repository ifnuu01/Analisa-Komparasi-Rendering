import { ModeShell } from "@/components/ModeShell";

export default function Layout({ children }: LayoutProps<"/csr">) {
  return <ModeShell mode="csr">{children}</ModeShell>;
}
