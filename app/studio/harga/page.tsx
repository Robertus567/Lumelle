import { requireShop } from "@/lib/auth";
import { getProducts } from "@/lib/data";
import { PricingView } from "@/components/studio/pages/PricingView";

export const metadata = { title: "Harga Adil" };

export default async function Harga({ searchParams }: { searchParams: Promise<{ produk?: string }> }) {
  const shop = await requireShop();
  const { produk } = await searchParams;
  const products = await getProducts(shop.id);
  return (
    <PricingView
      products={products.map((p) => ({ id: p.id, name: p.name, price: p.price, hours: p.hours }))}
      wage={shop.hourly_wage}
      initialProduct={products.find((p) => p.id === produk)?.id ?? ""}
    />
  );
}
