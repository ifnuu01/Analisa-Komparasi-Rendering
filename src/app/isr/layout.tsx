import { ModeShell } from "@/components/ModeShell";

export default function Layout({ children }: LayoutProps<"/isr">) {
  return <ModeShell mode="isr">{children}</ModeShell>;
}
