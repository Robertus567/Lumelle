import type { Metadata } from "next";
import { PublicSite, siteMetadata } from "@/components/site/PublicSite";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return siteMetadata((await params).slug, null);
}

/** Halaman semua kartu katalog (beranda toko hanya menampilkan 6). */
export default async function ShopProducts({ params }: { params: Promise<{ slug: string }> }) {
  return <PublicSite slug={(await params).slug} path={null} />;
}
