import { titled } from "@/lib/i18n-server";
import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getMaterials, getOptions } from "@/lib/data";
import { StockView } from "@/components/studio/pages/StockView";

export const generateMetadata = titled("Persediaan", "Inventory");

export default async function Persediaan() {
  const actor = await requirePage("persediaan.lihat");
  const access = accessOf(actor);
  const [materials, units] = await Promise.all([getMaterials(actor.shop.id), getOptions(actor.shop.id, "satuan")]);
  const money = can(access, "persediaan.kulakan") || can(access, "persediaan.kelola");
  return <StockView materials={money ? materials : materials.map((m) => ({ ...m, price_per_unit: 0 }))} units={units} />;
}
