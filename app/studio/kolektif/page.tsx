import { requireShop } from "@/lib/auth";
import { getCollectives } from "@/lib/data";
import { CollectiveView } from "@/components/studio/pages/CollectiveView";

export const metadata = { title: "Kolektif" };

export default async function Kolektif() {
  const shop = await requireShop();
  return <CollectiveView shopId={shop.id} collectives={await getCollectives(shop.id)} />;
}
