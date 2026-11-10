import { HomePage } from "@/components/HomePage";

// Beranda bukan objek pengujian; konfigurasinya sama untuk ketiga mode.
export const revalidate = 60;

export default function Page() {
  return <HomePage mode="ssr" />;
}
