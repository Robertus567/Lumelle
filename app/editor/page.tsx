import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getProducts } from "@/lib/data";
import { sanitizeSite } from "@/lib/blocks";
import { SiteEditor } from "@/components/editor/SiteEditor";

export const metadata = { title: "Editor Website" };
export const dynamic = "force-dynamic";

export default async function Editor() {
  const actor = await requirePage("website.ubah");
  const shop = actor.shop;
  const products = (await getProducts(shop.id)).filter((p) => p.visible);
  return (
    <SiteEditor
      shop={{ name: shop.name, slug: shop.slug, tagline: shop.tagline, city: shop.city, whatsapp: shop.whatsapp, instagram: shop.instagram, theme: shop.theme }}
      published={shop.published}
      canPublish={can(accessOf(actor), "website.terbit")}
      initialBlocks={sanitizeSite(shop.site)}
      products={products.map((p) => ({ id: p.id, name: p.name, category: p.category, description: p.description, price: p.price, stock: p.stock, made_to_order: p.made_to_order, image_id: p.image_id }))}
    />
  );
}
