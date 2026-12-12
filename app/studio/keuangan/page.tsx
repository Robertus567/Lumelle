import { requireShop } from "@/lib/auth";
import { getTransactions } from "@/lib/data";
import { FinanceView } from "@/components/studio/pages/FinanceView";

export const metadata = { title: "Keuangan" };

export default async function Keuangan() {
  const shop = await requireShop();
  return <FinanceView tx={await getTransactions(shop.id)} />;
}
