import { requireShop } from "@/lib/auth";
import { getProducts } from "@/lib/data";
import { ProductsView } from "@/components/studio/pages/ProductsView";

export const metadata = { title: "Produk" };

export default async function Produk() {
  const shop = await requireShop();
  const products = await getProducts(shop.id);
  return <ProductsView products={products} hourlyWage={shop.hourly_wage} />;
}
