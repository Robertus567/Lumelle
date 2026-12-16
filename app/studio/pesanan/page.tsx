import { titled } from "@/lib/i18n-server";
import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { getOrders, getProducts, getMaterials, getRecipes } from "@/lib/data";
import { schedule, weeklyCapacity } from "@/lib/capacity";
import { OrdersView } from "@/components/studio/pages/OrdersView";

export const generateMetadata = titled("Pesanan", "Orders");

export default async function Pesanan() {
  const actor = await requirePage("pesanan.lihat");
  const shop = actor.shop;
  const money = can(accessOf(actor), "pesanan.bayar");
  const [orders, products, materials, recipes] = await Promise.all([getOrders(shop.id), getProducts(shop.id), getMaterials(shop.id), getRecipes(shop.id)]);
  const sched = schedule(orders, shop.hours_per_day, shop.days_per_week);
  return (
    <OrdersView
      orders={money ? orders : orders.map((o) => ({ ...o, price_total: 0 }))}
      finish={Object.fromEntries(sched.map((s) => [s.id, { finish: s.finish, late: s.late }]))}
      capacity={{ hoursPerDay: shop.hours_per_day, daysPerWeek: shop.days_per_week, weekly: weeklyCapacity(shop.hours_per_day, shop.days_per_week) }}
      products={products.map((p) => ({ id: p.id, name: p.name, price: money ? p.price : 0, hours: Number(p.hours), stock: Number(p.stock) || 0, mto: !!p.made_to_order }))}
      materials={materials.map((m) => ({ id: m.id, name: m.name, color: m.color, unit: m.unit, qty: Number(m.qty) }))}
      recipes={recipes}
    />
  );
}
