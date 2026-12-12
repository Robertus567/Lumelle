import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SoundLayer } from "@/components/common/SoundLayer";

export const metadata: Metadata = {
  title: { default: "Lumelle — Studio digital untuk pengrajin crochet", template: "%s · Lumelle" },
  description:
    "Lumelle adalah studio digital untuk usaha rajut: kelola pesanan, hitung harga yang adil, atur stok, bagi tugas ke tim, dan terbitkan website toko sendiri, dibantu AI.",
  applicationName: "Lumelle",
};

export const viewport: Viewport = {
  themeColor: "#fbf7f2",
  colorScheme: "only light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-dvh">
        <SoundLayer />
        {children}
      </body>
    </html>
  );
}
