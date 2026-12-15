import type { Metadata } from "next";
import { PublicSite, siteMetadata } from "@/components/site/PublicSite";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ slug: string; page: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug, page } = await params;
  return siteMetadata(slug, decodeURIComponent(page));
}

/** Halaman tambahan buatan pemilik toko, mis. /s/looma/cara-pesan */
export default async function ShopPage({ params }: P) {
  const { slug, page } = await params;
  return <PublicSite slug={slug} path={decodeURIComponent(page)} />;
}
