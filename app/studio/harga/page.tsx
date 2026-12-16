import { titled } from "@/lib/i18n-server";
import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getProducts, getOptions, getMaterials, getRecipes } from "@/lib/data";
import { PricingView } from "@/components/studio/pages/PricingView";

export const generateMetadata = titled("Harga Adil", "Fair Price");

export default async function Harga({ searchParams }: { searchParams: Promise<{ produk?: string }> }) {
  const actor = await requirePage("harga.pakai");
  const shop = actor.shop;
  const access = accessOf(actor);
  const { produk } = await searchParams;
  const [products, categories, allMats, recipes] = await Promise.all([
    getProducts(shop.id),
    getOptions(shop.id, "kategori"),
    getMaterials(shop.id),
    getRecipes(shop.id),
  ]);
  const materials = can(access, "persediaan.lihat") ? allMats : [];
  const matName = (m: { name: string; color: string }) => [m.name, m.color].filter(Boolean).join(" ");
  return (
    <PricingView
      products={products.map((p) => ({ id: p.id, name: p.name, price: p.price, hours: Number(p.hours), category: p.category }))}
      materials={materials
        .filter((m) => m.kind !== "alat" && m.price_per_unit > 0)
        .map((m) => ({ id: m.id, name: matName(m), unit: m.unit, price: m.price_per_unit }))}
      categories={categories}
      wage={shop.hourly_wage}
      recipes={recipes.flatMap((r) => {
        const m = allMats.find((x) => x.id === r.material_id);
        return m ? [{ product_id: r.product_id, material_id: m.id, name: matName(m), unit: m.unit, qty: Number(r.qty), unitPrice: m.price_per_unit }] : [];
      })}
      initialProduct={products.find((p) => p.id === produk)?.id ?? ""}
    />
  );
}
