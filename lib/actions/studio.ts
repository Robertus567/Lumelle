"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { one, q, newId } from "../db";
import { requireShop } from "../auth";
import { sanitizeSite, THEMES, type Block } from "../blocks";
import { slugify, isoDate, toDate } from "../format";
import { allocate, type Member } from "../capacity";
import type { Order, OrderStatus } from "../types";

type Res<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const done = () => revalidatePath("/studio", "layout");
const int = (v: unknown, d = 0) => {
  const n = Math.round(Number(String(v ?? "").replace(/[^0-9.-]/g, "")));
  return Number.isFinite(n) ? n : d;
};
const num = (v: unknown, d = 0) => {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : d;
};
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

/* ---------- Pengaturan toko ---------- */

export async function updateShop(fd: FormData): Promise<Res> {
  const shop = await requireShop();
  const name = str(fd.get("name"), 60);
  if (name.length < 3) return { ok: false, error: "Nama toko minimal 3 huruf." };
  const hpd = Math.min(14, Math.max(0.5, num(fd.get("hours_per_day"), 4)));
  const dpw = Math.min(7, Math.max(1, int(fd.get("days_per_week"), 5)));
  await q(
    `update shops set name=$2, tagline=$3, city=$4, whatsapp=$5, instagram=$6, hours_per_day=$7, days_per_week=$8, hourly_wage=$9 where id=$1`,
    [
      shop.id,
      name,
      str(fd.get("tagline"), 120),
      str(fd.get("city"), 60),
      str(fd.get("whatsapp"), 20).replace(/[^0-9+]/g, ""),
      str(fd.get("instagram"), 40).replace(/^@/, "").replace(/[^a-zA-Z0-9._]/g, ""),
      hpd,
      dpw,
      Math.max(0, int(fd.get("hourly_wage"), 10000)),
    ]
  );
  done();
  return { ok: true };
}

export async function setEasyMode(on: boolean): Promise<Res> {
  const shop = await requireShop();
  await q("update shops set easy_mode=$2 where id=$1", [shop.id, on]);
  done();
  return { ok: true };
}

/* ---------- Gambar (dikompres di browser sebelum dikirim) ---------- */

export async function uploadImage(dataUrl: string): Promise<Res<{ id: string }>> {
  const shop = await requireShop();
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return { ok: false, error: "Format gambar tidak didukung." };
  if (m[2].length > 600_000) return { ok: false, error: "Gambar terlalu besar. Maksimal sekitar 450 KB setelah dikompres." };
  const id = newId();
  await q("insert into images (id, shop_id, mime, data) values ($1,$2,$3,$4)", [id, shop.id, m[1], m[2]]);
  return { ok: true, id };
}

/* ---------- Produk ---------- */

const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Nama produk minimal 2 huruf").max(80),
  category: z.string().trim().max(30).default("lainnya"),
  description: z.string().trim().max(600).default(""),
  colors: z.string().trim().max(120).default(""),
  tags: z.string().trim().max(160).default(""),
  price: z.coerce.number().int().min(0).max(100_000_000),
  hpp: z.coerce.number().int().min(0).max(100_000_000).default(0),
  hours: z.coerce.number().min(0).max(500).default(1),
  stock: z.coerce.number().int().min(0).max(100_000).default(0),
  made_to_order: z.boolean().default(true),
  visible: z.boolean().default(true),
  image_id: z.string().nullable().optional(),
});

export async function saveProduct(input: z.input<typeof ProductSchema>): Promise<Res<{ id: string }>> {
  const shop = await requireShop();
  const p = ProductSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const d = p.data;
  if (d.image_id && !(await one("select 1 from images where id=$1 and shop_id=$2", [d.image_id, shop.id]))) {
    d.image_id = null;
  }
  if (d.id) {
    await q(
      `update products set name=$3, category=$4, description=$5, colors=$6, tags=$7, price=$8, hpp=$9, hours=$10, stock=$11, made_to_order=$12, visible=$13, image_id=$14
       where id=$1 and shop_id=$2`,
      [d.id, shop.id, d.name, d.category, d.description, d.colors, d.tags, d.price, d.hpp, d.hours, d.stock, d.made_to_order, d.visible, d.image_id ?? null]
    );
    done();
    return { ok: true, id: d.id };
  }
  const id = newId();
  await q(
    `insert into products (id, shop_id, name, category, description, colors, tags, price, hpp, hours, stock, made_to_order, visible, image_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [id, shop.id, d.name, d.category, d.description, d.colors, d.tags, d.price, d.hpp, d.hours, d.stock, d.made_to_order, d.visible, d.image_id ?? null]
  );
  done();
  return { ok: true, id };
}

export async function deleteProduct(id: string): Promise<Res> {
  const shop = await requireShop();
  await q("delete from products where id=$1 and shop_id=$2", [id, shop.id]);
  done();
  return { ok: true };
}

export async function applyPrice(productId: string, price: number, hpp: number, hoursPerUnit: number): Promise<Res> {
  const shop = await requireShop();
  await q("update products set price=$3, hpp=$4, hours=$5 where id=$1 and shop_id=$2", [
    productId,
    shop.id,
    Math.max(0, Math.round(price)),
    Math.max(0, Math.round(hpp)),
    Math.max(0, hoursPerUnit),
  ]);
  done();
  return { ok: true };
}

/* ---------- Pesanan ---------- */

const OrderSchema = z.object({
  id: z.string().optional(),
  customer_name: z.string().trim().min(1, "Nama pemesan wajib diisi").max(80),
  customer_contact: z.string().trim().max(80).default(""),
  title: z.string().trim().min(2, "Judul pesanan wajib diisi").max(120),
  details: z.string().trim().max(800).default(""),
  quantity: z.coerce.number().int().min(1).max(10_000).default(1),
  price_total: z.coerce.number().int().min(0).max(1_000_000_000).default(0),
  est_hours: z.coerce.number().min(0).max(5000).default(1),
  due_date: z.string().nullable().optional(),
  source: z.enum(["web", "manual", "chat", "kolektif"]).default("manual"),
});

export async function saveOrder(input: z.input<typeof OrderSchema>): Promise<Res<{ id: string }>> {
  const shop = await requireShop();
  const p = OrderSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const d = p.data;
  const due = d.due_date && toDate(d.due_date) ? d.due_date.slice(0, 10) : null;
  if (d.id) {
    await q(
      `update orders set customer_name=$3, customer_contact=$4, title=$5, details=$6, quantity=$7, price_total=$8, est_hours=$9, due_date=$10 where id=$1 and shop_id=$2`,
      [d.id, shop.id, d.customer_name, d.customer_contact, d.title, d.details, d.quantity, d.price_total, d.est_hours, due]
    );
    done();
    return { ok: true, id: d.id };
  }
  const id = newId();
  await q(
    `insert into orders (id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours, due_date, source)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [id, shop.id, d.customer_name, d.customer_contact, d.title, d.details, d.quantity, d.price_total, d.est_hours, due, d.source]
  );
  done();
  return { ok: true, id };
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<Res> {
  const shop = await requireShop();
  if (!["baru", "dikerjakan", "siap", "selesai"].includes(status)) return { ok: false, error: "Status tidak dikenal." };
  const order = await one<Order>("select * from orders where id=$1 and shop_id=$2", [id, shop.id]);
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
  await q("update orders set status=$3 where id=$1 and shop_id=$2", [id, shop.id, status]);
  if (order.allocation_id) {
    await q("update group_allocations set status=$2 where id=$1", [
      order.allocation_id,
      status === "siap" || status === "selesai" ? "diserahkan" : "dikerjakan",
    ]);
  }
  done();
  return { ok: true };
}

/** Tandai lunas -> otomatis tercatat sebagai pemasukan di Keuangan. */
export async function setOrderPaid(id: string, paid: boolean): Promise<Res> {
  const shop = await requireShop();
  const order = await one<Order>("select * from orders where id=$1 and shop_id=$2", [id, shop.id]);
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
  await q("update orders set paid=$3 where id=$1 and shop_id=$2", [id, shop.id, paid]);
  await q("delete from transactions where order_id=$1 and shop_id=$2", [id, shop.id]);
  if (paid && order.price_total > 0) {
    await q("insert into transactions (id, shop_id, kind, amount, note, order_id) values ($1,$2,'masuk',$3,$4,$5)", [
      newId(),
      shop.id,
      order.price_total,
      `${order.title} — ${order.customer_name}`.slice(0, 120),
      id,
    ]);
  }
  done();
  return { ok: true };
}

export async function deleteOrder(id: string): Promise<Res> {
  const shop = await requireShop();
  await q("delete from transactions where order_id=$1 and shop_id=$2", [id, shop.id]);
  await q("delete from orders where id=$1 and shop_id=$2 and allocation_id is null", [id, shop.id]);
  done();
  return { ok: true };
}

/* ---------- Gudang benang ---------- */

export async function saveMaterial(fd: FormData): Promise<Res> {
  const shop = await requireShop();
  const name = str(fd.get("name"), 60);
  if (name.length < 2) return { ok: false, error: "Nama bahan wajib diisi." };
  const vals = [
    name,
    str(fd.get("color"), 40),
    str(fd.get("unit"), 20) || "gulung",
    Math.max(0, num(fd.get("qty"))),
    Math.max(0, num(fd.get("min_qty"), 1)),
    Math.max(0, int(fd.get("price_per_unit"))),
  ];
  const id = str(fd.get("id"), 60);
  if (id) {
    await q(
      "update materials set name=$3, color=$4, unit=$5, qty=$6, min_qty=$7, price_per_unit=$8 where id=$1 and shop_id=$2",
      [id, shop.id, ...vals]
    );
  } else {
    await q(
      "insert into materials (id, shop_id, name, color, unit, qty, min_qty, price_per_unit) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [newId(), shop.id, ...vals]
    );
  }
  done();
  return { ok: true };
}

export async function adjustMaterial(id: string, delta: number, buy: boolean): Promise<Res> {
  const shop = await requireShop();
  const m = await one<{ qty: number; price_per_unit: number; name: string; color: string; unit: string }>(
    "select qty, price_per_unit, name, color, unit from materials where id=$1 and shop_id=$2",
    [id, shop.id]
  );
  if (!m) return { ok: false, error: "Bahan tidak ditemukan." };
  const next = Math.max(0, Math.round((Number(m.qty) + delta) * 100) / 100);
  await q("update materials set qty=$3 where id=$1 and shop_id=$2", [id, shop.id, next]);
  if (buy && delta > 0 && m.price_per_unit > 0) {
    await q("insert into transactions (id, shop_id, kind, amount, note) values ($1,$2,'keluar',$3,$4)", [
      newId(),
      shop.id,
      Math.round(delta * m.price_per_unit),
      `Kulakan ${m.name} ${m.color} ${delta} ${m.unit}`.slice(0, 120),
    ]);
  }
  done();
  return { ok: true };
}

export async function deleteMaterial(id: string): Promise<Res> {
  const shop = await requireShop();
  await q("delete from materials where id=$1 and shop_id=$2", [id, shop.id]);
  done();
  return { ok: true };
}

/* ---------- Keuangan ---------- */

export async function addTransaction(fd: FormData): Promise<Res> {
  const shop = await requireShop();
  const kind = fd.get("kind") === "keluar" ? "keluar" : "masuk";
  const amount = int(fd.get("amount"));
  if (amount <= 0) return { ok: false, error: "Nominal harus lebih dari 0." };
  const date = str(fd.get("tx_date"), 10);
  await q("insert into transactions (id, shop_id, kind, amount, note, tx_date) values ($1,$2,$3,$4,$5,$6)", [
    newId(),
    shop.id,
    kind,
    amount,
    str(fd.get("note"), 120) || (kind === "masuk" ? "Pemasukan" : "Pengeluaran"),
    toDate(date) ? date : isoDate(new Date()),
  ]);
  done();
  return { ok: true };
}

export async function deleteTransaction(id: string): Promise<Res> {
  const shop = await requireShop();
  await q("delete from transactions where id=$1 and shop_id=$2", [id, shop.id]);
  done();
  return { ok: true };
}

/* ---------- Website toko ---------- */

export async function saveSite(blocks: Block[], theme: string): Promise<Res> {
  const shop = await requireShop();
  const clean = sanitizeSite(blocks);
  const th = theme in THEMES ? theme : "hangat";
  await q("update shops set site=$2::jsonb, theme=$3 where id=$1", [shop.id, JSON.stringify(clean), th]);
  revalidatePath(`/s/${shop.slug}`);
  return { ok: true };
}

const RESERVED = new Set(["studio", "admin", "masuk", "daftar", "api", "jelajah", "s", "login", "lumelle"]);

export async function publishSite(publish: boolean, slugInput: string): Promise<Res<{ slug: string }>> {
  const shop = await requireShop();
  const slug = slugify(slugInput);
  if (slug.length < 3) return { ok: false, error: "Alamat minimal 3 huruf (a–z, angka, tanda minus)." };
  if (RESERVED.has(slug)) return { ok: false, error: "Alamat itu dipakai sistem. Coba yang lain." };
  if (await one("select 1 from shops where slug=$1 and id<>$2", [slug, shop.id])) {
    return { ok: false, error: "Alamat itu sudah dipakai toko lain." };
  }
  await q("update shops set published=$2, slug=$3 where id=$1", [shop.id, publish, slug]);
  revalidatePath(`/s/${shop.slug}`);
  revalidatePath(`/s/${slug}`);
  revalidatePath("/jelajah");
  done();
  return { ok: true, slug };
}

/* ---------- Kolektif & pesanan keroyokan ---------- */

export async function createCollective(name: string): Promise<Res> {
  const shop = await requireShop();
  const n = str(name, 60);
  if (n.length < 3) return { ok: false, error: "Nama kolektif minimal 3 huruf." };
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  do {
    code = "RAJUT-" + Array.from({ length: 3 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  } while (await one("select 1 from collectives where code=$1", [code]));
  const id = newId();
  await q("insert into collectives (id, name, code, owner_shop_id) values ($1,$2,$3,$4)", [id, n, code, shop.id]);
  await q("insert into collective_members (collective_id, shop_id) values ($1,$2)", [id, shop.id]);
  done();
  return { ok: true };
}

export async function joinCollective(code: string): Promise<Res> {
  const shop = await requireShop();
  const c = await one<{ id: string }>("select id from collectives where code=$1", [str(code, 20).toUpperCase()]);
  if (!c) return { ok: false, error: "Kode tidak ditemukan. Cek lagi huruf dan angkanya." };
  await q("insert into collective_members (collective_id, shop_id) values ($1,$2) on conflict do nothing", [c.id, shop.id]);
  done();
  return { ok: true };
}

async function memberLoads(collectiveId: string): Promise<Member[]> {
  return q<Member>(
    `select s.id as shop_id, s.name, s.hours_per_day, s.days_per_week,
       coalesce((select sum(o.est_hours) from orders o where o.shop_id = s.id and o.status in ('baru','dikerjakan')), 0)::float as load
     from collective_members m join shops s on s.id = m.shop_id where m.collective_id = $1 order by m.joined_at`,
    [collectiveId]
  );
}

export async function previewSplit(collectiveId: string, quantity: number, hoursPerUnit: number, due: string) {
  const shop = await requireShop();
  if (!(await one("select 1 from collective_members where collective_id=$1 and shop_id=$2", [collectiveId, shop.id]))) {
    return { ok: false as const, error: "Kamu bukan anggota kolektif ini." };
  }
  const d = toDate(due);
  if (!d) return { ok: false as const, error: "Tanggal tenggat belum diisi." };
  const members = await memberLoads(collectiveId);
  return { ok: true as const, ...allocate(Math.max(1, Math.round(quantity)), Math.max(0.1, hoursPerUnit), d, members) };
}

export async function createGroupOrder(input: {
  collectiveId: string;
  title: string;
  client: string;
  quantity: number;
  unitPrice: number;
  hoursPerUnit: number;
  due: string;
}): Promise<Res> {
  const shop = await requireShop();
  const title = str(input.title, 120);
  if (title.length < 3) return { ok: false, error: "Judul pesanan wajib diisi." };
  const preview = await previewSplit(input.collectiveId, input.quantity, input.hoursPerUnit, input.due);
  if (!preview.ok) return preview;
  if (preview.shortfall > 0) {
    return { ok: false, error: `Kapasitas kolektif kurang ${preview.shortfall} pcs. Mundurkan tenggat atau kurangi jumlah.` };
  }
  const go = newId();
  const qty = Math.round(input.quantity);
  const unitPrice = Math.max(0, Math.round(input.unitPrice));
  await q(
    `insert into group_orders (id, collective_id, coordinator_shop_id, title, client_name, quantity, unit_price, hours_per_unit, due_date)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [go, input.collectiveId, shop.id, title, str(input.client, 80), qty, unitPrice, input.hoursPerUnit, input.due.slice(0, 10)]
  );
  const due = toDate(input.due)!;
  const handover = new Date(due);
  handover.setDate(handover.getDate() - 2);
  for (const a of preview.allocations) {
    if (a.quantity <= 0) continue;
    const aid = newId();
    await q("insert into group_allocations (id, group_order_id, shop_id, quantity) values ($1,$2,$3,$4)", [aid, go, a.shop_id, a.quantity]);
    await q(
      `insert into orders (id, shop_id, customer_name, title, details, quantity, price_total, est_hours, due_date, status, source, allocation_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'baru','kolektif',$10)`,
      [
        newId(),
        a.shop_id,
        str(input.client, 80) || "Pesanan kolektif",
        `${title} (bagian kolektif)`.slice(0, 120),
        `Bagian dari pesanan keroyokan. Serahkan ke koordinator: ${shop.name}.`,
        a.quantity,
        a.quantity * unitPrice,
        Math.round(a.quantity * input.hoursPerUnit * 10) / 10,
        isoDate(handover > new Date() ? handover : due),
        aid,
      ]
    );
  }
  done();
  return { ok: true };
}
