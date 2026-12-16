import { titled } from "@/lib/i18n-server";
import { requirePage } from "@/lib/auth";
import { getTransactionsRange, getFinanceTotals } from "@/lib/data";
import { resolveRange, addDays } from "@/lib/range";
import { FinanceView } from "@/components/studio/pages/FinanceView";

export const generateMetadata = titled("Keuangan", "Finance");

export default async function Keuangan({ searchParams }: { searchParams: Promise<{ r?: string; dari?: string; sampai?: string }> }) {
  const actor = await requirePage("keuangan.lihat");
  const sp = await searchParams;
  const range = resolveRange(sp.r, sp.dari, sp.sampai);
  const prevTo = addDays(range.from, -1);
  const prevFrom = addDays(prevTo, -(range.days - 1));
  const [tx, totals, prev] = await Promise.all([
    getTransactionsRange(actor.shop.id, range.from, range.to),
    getFinanceTotals(actor.shop.id, range.from, range.to),
    getFinanceTotals(actor.shop.id, prevFrom, prevTo),
  ]);
  return <FinanceView tx={tx} range={range} totals={totals} prev={{ ...prev, from: prevFrom, to: prevTo }} />;
}
