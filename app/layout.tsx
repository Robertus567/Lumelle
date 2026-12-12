import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Lumelle — Studio digital untuk pengrajin crochet", template: "%s · Lumelle" },
  description:
    "Lumelle membantu pengrajin crochet mengelola pesanan, menghitung harga yang adil, mengatur stok benang, merajut bersama dalam kolektif, dan menerbitkan website toko sendiri.",
  applicationName: "Lumelle",
};

export const viewport: Viewport = {
  themeColor: "#f7f2ea",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
