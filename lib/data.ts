import "server-only";
import { one, q } from "./db";
import type { Material, Order, Product, RecipeRow, Shop, Transaction } from "./types";
import { DEFAULT_CATEGORIES, DEFAULT_UNITS, mergeOptions, type OptionKind } from "./options";
import { normalizePerms, type Perm } from "./perms";

const ORDER_COLS = `id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours,
  due_date::text as due_date, status, source, paid, allocation_id, product_id, stock_used, stock_log, group_id, created_at::text as created_at,
  (select coalesce(sum(t.quantity),0) from tasks t where t.order_id = orders.id)::int as assigned`;

export const getProducts = (shopId: string) =>
  q<Product>("select id, shop_id, name, category, description, colors, tags, price, hpp, hours::float as hours, stock, made_to_order, visible, image_id, created_at::text as created_at from products where shop_id=$1 order by products.created_at desc", [shopId]);

export const getOrders = (shopId: string) =>
  q<Order>(`select ${ORDER_COLS} from orders where shop_id=$1 order by coalesce(orders.due_date, date '2999-01-01'), orders.created_at`, [shopId]);

export const getMaterials = (shopId: string) =>
  q<Material>("select id, shop_id, name, color, unit, round(qty::numeric, 3)::float as qty, round(min_qty::numeric, 3)::float as min_qty, price_per_unit, kind from materials where shop_id=$1 order by kind, name, color", [shopId]);

/** Resep bahan semua produk toko: jumlah tiap bahan untuk satu buah produk. */
export const getRecipes = (shopId: string) =>
  q<RecipeRow>(
    "select pm.product_id, pm.material_id, round(pm.qty::numeric, 3)::float as qty from product_materials pm join products p on p.id = pm.product_id where p.shop_id=$1",
    [shopId]
  );

export const getTransactions = (shopId: string) =>
  q<Transaction>(
    "select id, shop_id, kind, amount, note, category, tx_date::text as tx_date, order_id from transactions where shop_id=$1 order by tx_date desc, created_at desc limit 200",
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

export async function getOptions(shopId: string, kind: OptionKind) {
  const custom = await q<{ name: string }>("select name from shop_options where shop_id=$1 and kind=$2 order by created_at", [shopId, kind]);
  const used =
    kind === "kategori"
      ? await q<{ name: string }>("select distinct category as name from products where shop_id=$1", [shopId])
      : await q<{ name: string }>("select distinct unit as name from materials where shop_id=$1", [shopId]);
  return mergeOptions(
    kind === "kategori" ? DEFAULT_CATEGORIES : DEFAULT_UNITS,
    custom.map((c) => c.name),
    used.map((u) => u.name)
  ).map((o) => ({ ...o, saved: custom.some((c) => c.name === o.name) }));
}

export type MemberRow = {
  id: string;
  name: string;
  username: string;
  title: string;
  phone: string;
  perms: Perm[];
  active: boolean;
  created_at: string;
};

export async function getMembers(shopId: string): Promise<MemberRow[]> {
  const rows = await q<MemberRow & { perms: unknown }>(
    "select id, name, username, title, phone, perms, active, created_at::text as created_at from members where shop_id=$1 order by created_at",
    [shopId]
  );
  return rows.map((r) => ({ ...r, perms: normalizePerms(r.perms) }));
}

export type TaskRow = {
  id: string;
  order_id: string;
  assignee_id: string;
  quantity: number;
  due_date: string | null;
  due_time: string | null;
  proof_image_id: string | null;
  note: string;
  status: "todo" | "proses" | "selesai";
  started_at: string | null;
  done_at: string | null;
  created_at: string;
  order_title: string;
  order_details: string;
  order_qty: number;
  order_price: number;
  order_status: string;
  order_due: string | null;
  customer_name: string;
  customer_contact: string;
};

export const getTasks = (shopId: string, assigneeId?: string) =>
  q<TaskRow>(
    `select t.id, t.order_id, t.assignee_id, t.quantity, t.due_date::text as due_date, t.due_time, t.proof_image_id, t.note, t.status,
            to_char(t.started_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI:SS') as started_at,
            to_char(t.done_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI:SS') as done_at, t.created_at::text as created_at,
            o.title as order_title, o.details as order_details, o.quantity as order_qty, o.price_total as order_price,
            o.status as order_status, o.due_date::text as order_due, o.customer_name, o.customer_contact
     from tasks t join orders o on o.id=t.order_id
     where t.shop_id=$1 and ($2::text is null or t.assignee_id=$2)
     order by (t.status='selesai'), coalesce(t.due_date, date '2999-01-01'), coalesce(t.due_time, '23:59'), t.created_at`,
    [shopId, assigneeId ?? null]
  );

/* ---------- Keuangan per rentang tanggal (dihitung di database, akurat) ---------- */

export const getTransactionsRange = (shopId: string, from: string, to: string) =>
  q<Transaction>(
    `select id, shop_id, kind, amount, note, category, tx_date::text as tx_date, order_id from transactions
     where shop_id=$1 and tx_date between $2::date and $3::date order by tx_date desc, created_at desc`,
    [shopId, from, to]
  );

export async function getFinanceTotals(shopId: string, from: string, to: string) {
  const [r] = await q<{ income: number; expense: number; count: number }>(
    `select coalesce(sum(amount) filter (where kind='masuk'),0)::bigint::float as income,
            coalesce(sum(amount) filter (where kind='keluar'),0)::bigint::float as expense,
            count(*)::int as count
     from transactions where shop_id=$1 and tx_date between $2::date and $3::date`,
    [shopId, from, to]
  );
  return r;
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
     where s.published = true and not exists (select 1 from users u where u.id = s.user_id and u.email like '%@coba.lumelle.id') and ($1 = '' or s.name ilike $2 or s.city ilike $2 or s.tagline ilike $2
       or exists (select 1 from products p where p.shop_id=s.id and p.visible and (p.name ilike $2 or p.category ilike $2 or p.tags ilike $2)))
     order by s.created_at limit 60`,
    [term, `%${term}%`]
  );
