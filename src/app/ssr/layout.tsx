import { ModeShell } from "@/components/ModeShell";

export default function Layout({ children }: LayoutProps<"/ssr">) {
  return <ModeShell mode="ssr">{children}</ModeShell>;
}
