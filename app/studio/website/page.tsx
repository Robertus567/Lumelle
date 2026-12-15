import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getProducts } from "@/lib/data";
import { sanitizeDoc, BLOCK_DEFS } from "@/lib/blocks";
import { WebsiteStation } from "@/components/studio/pages/WebsiteStation";

export const metadata = { title: "Website Toko" };

export default async function Website() {
  const actor = await requirePage("website.ubah");
  const shop = actor.shop;
  const products = (await getProducts(shop.id)).filter((p) => p.visible);
  const doc = sanitizeDoc(shop.site);
  const blocks = [doc.nav, ...doc.pages[0].blocks];
  return (
    <WebsiteStation
      shop={{ name: shop.name, slug: shop.slug, tagline: shop.tagline, city: shop.city, whatsapp: shop.whatsapp, instagram: shop.instagram, theme: shop.theme }}
      published={shop.published}
      canPublish={can(accessOf(actor), "website.terbit")}
      blocks={blocks}
      outline={blocks.map((b) => BLOCK_DEFS[b.type].label)}
      pages={doc.pages.length}
      products={products.map((p) => ({ id: p.id, name: p.name, category: p.category, description: p.description, price: p.price, stock: p.stock, made_to_order: p.made_to_order, image_id: p.image_id }))}
      checks={{ products: products.length, whatsapp: !!shop.whatsapp, city: !!shop.city }}
    />
  );
}
