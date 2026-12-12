import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getProducts, getOptions, getMaterials } from "@/lib/data";
import { PricingView } from "@/components/studio/pages/PricingView";

export const metadata = { title: "Harga Adil" };

export default async function Harga({ searchParams }: { searchParams: Promise<{ produk?: string }> }) {
  const actor = await requirePage("harga.pakai");
  const shop = actor.shop;
  const access = accessOf(actor);
  const { produk } = await searchParams;
  const [products, categories, materials] = await Promise.all([
    getProducts(shop.id),
    getOptions(shop.id, "kategori"),
    can(access, "persediaan.lihat") ? getMaterials(shop.id) : Promise.resolve([]),
  ]);
  return (
    <PricingView
      products={products.map((p) => ({ id: p.id, name: p.name, price: p.price, hours: Number(p.hours), category: p.category }))}
      materials={materials
        .filter((m) => m.kind !== "alat" && m.price_per_unit > 0)
        .map((m) => ({ id: m.id, name: [m.name, m.color].filter(Boolean).join(" "), unit: m.unit, price: m.price_per_unit }))}
      categories={categories}
      wage={shop.hourly_wage}
      initialProduct={products.find((p) => p.id === produk)?.id ?? ""}
    />
  );
}
