import { titled } from "@/lib/i18n-server";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/public/PublicHeader";
import JelajahMall from "@/components/world/JelajahMall";
import { getDirectory } from "@/lib/data";

export const dynamic = "force-dynamic";
export const generateMetadata = titled("Jelajah toko handmade", "Explore handmade shops", ["Jalan-jalan di Plaza Kriya: lihat etalase toko handmade lokal dan kunjungi websitenya.", "Stroll through Plaza Kriya: see local handmade shop windows and visit their websites."]);

export default async function Jelajah({ searchParams }: { searchParams: Promise<{ q?: string; toko?: string }> }) {
  const { q = "", toko } = await searchParams;
  const shops = (await getDirectory("")).map((s) => ({ ...s, published: true }));
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <PublicHeader />
      <main>
        <JelajahMall shops={shops} initialQ={q.trim().slice(0, 60)} initialSlug={toko} />
      </main>
    </div>
  );
}
