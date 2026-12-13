import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicProducts, getPublicShop } from "@/lib/data";
import { sanitizeSite } from "@/lib/blocks";
import { SiteRenderer } from "@/components/site/SiteRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getPublicShop(slug);
  if (!shop) return { title: "Toko tidak ditemukan" };
  return { title: { absolute: `Semua produk — ${shop.name}` }, description: `Katalog lengkap karya handmade ${shop.name}.` };
}

/** Halaman semua kartu katalog (beranda toko hanya menampilkan 6). */
export default async function ShopProducts({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await getPublicShop(slug);
  if (!shop) notFound();
  const products = await getPublicProducts(shop.id);
  return (
    <SiteRenderer
      page="produk"
      shop={shop}
      blocks={sanitizeSite(shop.site)}
      products={products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        description: p.description,
        price: p.price,
        stock: p.stock,
        made_to_order: p.made_to_order,
        image_id: p.image_id,
      }))}
    />
  );
}
