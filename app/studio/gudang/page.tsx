import { requireShop } from "@/lib/auth";
import { getMaterials } from "@/lib/data";
import { StockView } from "@/components/studio/pages/StockView";

export const metadata = { title: "Gudang Benang" };

export default async function Gudang() {
  const shop = await requireShop();
  return <StockView materials={await getMaterials(shop.id)} />;
}
