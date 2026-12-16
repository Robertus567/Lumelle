import { getLang } from "@/lib/i18n-server";
import { titled } from "@/lib/i18n-server";
import { requirePage, accessOf } from "@/lib/auth";
import { can } from "@/lib/perms";
import { one } from "@/lib/db";
import { getTasks, getMembers, getOrders } from "@/lib/data";
import { TeamView } from "@/components/studio/pages/TeamView";

export const generateMetadata = titled("Tim & Tugas", "Team & Tasks");

export default async function Tugas() {
  const actor = await requirePage("tugas.daftar", "tugas.atur");
  const acc = accessOf(actor);
  const shop = actor.shop;
  const manage = can(acc, "tugas.atur");
  const mineOk = actor.role === "owner" || can(acc, "tugas.daftar");
  const money = can(acc, "pesanan.bayar");
  const [tasks, members, orders, owner] = await Promise.all([
    getTasks(shop.id, manage ? undefined : actor.assigneeId),
    manage ? getMembers(shop.id) : Promise.resolve([]),
    manage ? getOrders(shop.id) : Promise.resolve([]),
    one<{ name: string }>("select u.name from users u join shops s on s.user_id=u.id where s.id=$1", [shop.id]),
  ]);
  return (
    <TeamView
      me={actor.assigneeId}
      isOwner={actor.role === "owner"}
      manage={manage}
      mineOk={mineOk}
      money={money}
      ownerName={owner?.name ?? ((await getLang()) === "en" ? "Owner" : "Pemilik")}
      tasks={money ? tasks : tasks.map((t) => ({ ...t, order_price: 0 }))}
      members={members.map((m) => ({ id: m.id, name: m.name, title: m.title, active: m.active, phone: m.phone }))}
      orders={orders
        .filter((o) => o.status !== "selesai")
        .map((o) => ({ id: o.id, title: o.title, customer_name: o.customer_name, customer_contact: o.customer_contact, quantity: o.quantity, assigned: o.assigned ?? 0, due_date: o.due_date, status: o.status, details: o.details, price_total: money ? o.price_total : 0 }))}
    />
  );
}
