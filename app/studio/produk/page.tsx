import { titled } from "@/lib/i18n-server";
import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getProducts, getOptions, getMaterials, getRecipes } from "@/lib/data";
import { ProductsView } from "@/components/studio/pages/ProductsView";

export const generateMetadata = titled("Produk", "Products");

export default async function Produk() {
  const actor = await requirePage("produk.lihat");
  const shop = actor.shop;
  const cost = can(accessOf(actor), "produk.modal");
  const [products, categories, materials, recipes, units] = await Promise.all([
    getProducts(shop.id),
    getOptions(shop.id, "kategori"),
    getMaterials(shop.id),
    getRecipes(shop.id),
    getOptions(shop.id, "satuan"),
  ]);
  return (
    <ProductsView
      products={cost ? products : products.map((p) => ({ ...p, hpp: 0 }))}
      categories={categories}
      hourlyWage={cost ? shop.hourly_wage : 0}
      materials={materials
        .filter((m) => m.kind !== "alat")
        .map((m) => ({ id: m.id, name: m.name, color: m.color, unit: m.unit, qty: Number(m.qty), price_per_unit: cost ? m.price_per_unit : 0 }))}
      recipes={recipes}
      units={units}
    />
  );
}
