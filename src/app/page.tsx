import { redirect } from "next/navigation";

// Halaman pilih mode dihapus; akses langsung lewat /csr, /ssr, atau /isr.
export default function RootPage() {
  redirect("/ssr");
}
