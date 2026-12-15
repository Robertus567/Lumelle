import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SoundLayer } from "@/components/common/SoundLayer";
import { LangProvider } from "@/components/common/Lang";
import { getLang } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLang()) === "en";
  return {
    title: { default: en ? "Lumelle — Digital studio for handmade small businesses" : "Lumelle — Studio digital untuk UMKM handmade", template: "%s · Lumelle" },
    description: en
      ? "Lumelle is a digital studio for handmade businesses: manage orders, calculate fair prices, track stock, assign tasks to your team, and publish your own shop website, with AI help."
      : "Lumelle adalah studio digital untuk usaha handmade: kelola pesanan, hitung harga yang adil, atur stok, bagi tugas ke tim, dan terbitkan website toko sendiri, dibantu AI.",
    applicationName: "Lumelle",
  };
}

export const viewport: Viewport = {
  themeColor: "#fbf7f2",
  colorScheme: "only light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body className="min-h-dvh">
        <LangProvider lang={lang}>
          <SoundLayer />
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
