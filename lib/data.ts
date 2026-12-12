import "server-only";
import { one, q } from "./db";
import type { Material, Order, Product, Shop, Transaction } from "./types";

const ORDER_COLS = `id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours,
  due_date::text as due_date, status, source, paid, allocation_id, created_at::text as created_at`;

export const getProducts = (shopId: string) =>
  q<Product>("select id, shop_id, name, category, description, colors, tags, price, hpp, hours, stock, made_to_order, visible, image_id, created_at::text as created_at from products where shop_id=$1 order by products.created_at desc", [shopId]);

export const getOrders = (shopId: string) =>
  q<Order>(`select ${ORDER_COLS} from orders where shop_id=$1 order by coalesce(orders.due_date, date '2999-01-01'), orders.created_at`, [shopId]);

export const getMaterials = (shopId: string) =>
  q<Material>("select id, shop_id, name, color, unit, qty, min_qty, price_per_unit from materials where shop_id=$1 order by name, color", [shopId]);

export const getTransactions = (shopId: string) =>
  q<Transaction>(
    "select id, shop_id, kind, amount, note, tx_date::text as tx_date, order_id from transactions where shop_id=$1 order by tx_date desc, created_at desc limit 200",
    [shopId]
  );

export async function getDashboard(shopId: string) {
  const [s] = await q<{
    active: number;
    newOrders: number;
    late: number;
    income30: number;
    expense30: number;
    lowStock: number;
    products: number;
    activeHours: number;
  }>(
    `select
      (select count(*) from orders where shop_id=$1 and status in ('baru','dikerjakan'))::int as "active",
      (select count(*) from orders where shop_id=$1 and status='baru')::int as "newOrders",
      (select count(*) from orders where shop_id=$1 and status in ('baru','dikerjakan') and due_date < current_date)::int as "late",
      (select coalesce(sum(amount),0) from transactions where shop_id=$1 and kind='masuk' and tx_date >= current_date - 30)::int as "income30",
      (select coalesce(sum(amount),0) from transactions where shop_id=$1 and kind='keluar' and tx_date >= current_date - 30)::int as "expense30",
      (select count(*) from materials where shop_id=$1 and qty <= min_qty)::int as "lowStock",
      (select count(*) from products where shop_id=$1)::int as "products",
      (select coalesce(sum(est_hours),0) from orders where shop_id=$1 and status in ('baru','dikerjakan'))::float as "activeHours"`,
    [shopId]
  );
  return s;
}

export type CollectiveView = {
  id: string;
  name: string;
  code: string;
  owner_shop_id: string;
  members: { shop_id: string; name: string; city: string; hours_per_day: number; days_per_week: number; load: number }[];
  orders: {
    id: string;
    title: string;
    client_name: string;
    quantity: number;
    unit_price: number;
    hours_per_unit: number;
    due_date: string;
    coordinator: string;
    allocations: { id: string; shop_id: string; name: string; quantity: number; status: string }[];
  }[];
};

export async function getCollectives(shopId: string): Promise<CollectiveView[]> {
  const cols = await q<{ id: string; name: string; code: string; owner_shop_id: string }>(
    `select c.id, c.name, c.code, c.owner_shop_id from collectives c
     join collective_members m on m.collective_id = c.id where m.shop_id = $1 order by c.created_at`,
    [shopId]
  );
  const out: CollectiveView[] = [];
  for (const c of cols) {
    const members = await q<CollectiveView["members"][number]>(
      `select s.id as shop_id, s.name, s.city, s.hours_per_day, s.days_per_week,
        coalesce((select sum(o.est_hours) from orders o where o.shop_id=s.id and o.status in ('baru','dikerjakan')),0)::float as load
       from collective_members m join shops s on s.id=m.shop_id where m.collective_id=$1 order by m.joined_at`,
      [c.id]
    );
    const orders = await q<Omit<CollectiveView["orders"][number], "allocations">>(
      `select g.id, g.title, g.client_name, g.quantity, g.unit_price, g.hours_per_unit, g.due_date::text as due_date, s.name as coordinator
       from group_orders g join shops s on s.id = g.coordinator_shop_id where g.collective_id=$1 order by g.due_date`,
      [c.id]
    );
    const withAlloc = [];
    for (const o of orders) {
      const allocations = await q<CollectiveView["orders"][number]["allocations"][number]>(
        `select a.id, a.shop_id, s.name, a.quantity, a.status from group_allocations a join shops s on s.id=a.shop_id where a.group_order_id=$1 order by a.quantity desc`,
        [o.id]
      );
      withAlloc.push({ ...o, allocations });
    }
    out.push({ ...c, members, orders: withAlloc });
  }
  return out;
}

export const getPublicShop = (slug: string) =>
  one<Shop>("select * from shops where slug=$1 and published=true", [slug]);

export const getPublicProducts = (shopId: string) =>
  q<Product>("select * from products where shop_id=$1 and visible=true order by created_at desc limit 60", [shopId]);

export const getDirectory = (term: string) =>
  q<{ name: string; slug: string; tagline: string; city: string; theme: string; products: number; categories: string | null }>(
    `select s.name, s.slug, s.tagline, s.city, s.theme,
       (select count(*) from products p where p.shop_id=s.id and p.visible)::int as products,
       (select string_agg(distinct p.category, ', ') from products p where p.shop_id=s.id and p.visible) as categories
     from shops s
     where s.published = true and ($1 = '' or s.name ilike $2 or s.city ilike $2 or s.tagline ilike $2
       or exists (select 1 from products p where p.shop_id=s.id and p.visible and (p.name ilike $2 or p.category ilike $2 or p.tags ilike $2)))
     order by s.created_at limit 60`,
    [term, `%${term}%`]
  );
