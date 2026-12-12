import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getProducts, getOptions } from "@/lib/data";
import { ProductsView } from "@/components/studio/pages/ProductsView";

export const metadata = { title: "Produk" };

export default async function Produk() {
  const actor = await requirePage("produk.lihat");
  const shop = actor.shop;
  const cost = can(accessOf(actor), "produk.modal");
  const [products, categories] = await Promise.all([getProducts(shop.id), getOptions(shop.id, "kategori")]);
  return (
    <ProductsView
      products={cost ? products : products.map((p) => ({ ...p, hpp: 0 }))}
      categories={categories}
      hourlyWage={cost ? shop.hourly_wage : 0}
    />
  );
}
