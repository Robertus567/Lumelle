import { requireShop } from "@/lib/auth";
import { getProducts } from "@/lib/data";
import { sanitizeSite } from "@/lib/blocks";
import { WebsiteBuilder } from "@/components/studio/pages/WebsiteBuilder";

export const metadata = { title: "Website Toko" };

export default async function Website() {
  const shop = await requireShop();
  const products = (await getProducts(shop.id)).filter((p) => p.visible);
  return (
    <WebsiteBuilder
      shop={{ name: shop.name, slug: shop.slug, tagline: shop.tagline, city: shop.city, whatsapp: shop.whatsapp, instagram: shop.instagram, theme: shop.theme }}
      published={shop.published}
      initialBlocks={sanitizeSite(shop.site)}
      products={products.map((p) => ({ id: p.id, name: p.name, category: p.category, description: p.description, price: p.price, stock: p.stock, made_to_order: p.made_to_order, image_id: p.image_id }))}
    />
  );
}
