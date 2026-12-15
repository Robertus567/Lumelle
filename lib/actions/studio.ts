"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { one, q, newId } from "../db";
import { guard, DENIED, getActor } from "../auth";
import { sanitizeDoc, THEMES, type Block, type SiteDoc } from "../blocks";
import { slugify, isoDate, toDate } from "../format";
import { cleanOption, type OptionKind } from "../options";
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
  const a = await guard("pengaturan.toko");
  if (!a) return DENIED;
  const name = str(fd.get("name"), 60);
  if (name.length < 3) return { ok: false, error: "Nama toko minimal 3 huruf." };
  const hpd = Math.min(14, Math.max(0.5, num(fd.get("hours_per_day"), 4)));
  const dpw = Math.min(7, Math.max(1, int(fd.get("days_per_week"), 5)));
  await q(
    `update shops set name=$2, tagline=$3, city=$4, whatsapp=$5, instagram=$6, hours_per_day=$7, days_per_week=$8, hourly_wage=$9 where id=$1`,
    [
      a.shop.id,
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
  const a = await getActor();
  if (!a) return DENIED;
  if (a.role === "owner") await q("update shops set easy_mode=$2 where id=$1", [a.shop.id, on]);
  return { ok: true };
}

/* ---------- Pilihan buatan pengguna: kategori produk & satuan ---------- */

export async function addOption(kind: OptionKind, name: string): Promise<Res<{ name: string }>> {
  const a = kind === "kategori" ? (await guard("produk.kelola")) ?? (await guard("harga.terapkan")) : await guard("persediaan.kelola");
  if (!a) return DENIED;
  const clean = cleanOption(name);
  if (clean.length < 2) return { ok: false, error: "Nama minimal 2 huruf." };
  const count = await one<{ n: number }>("select count(*)::int as n from shop_options where shop_id=$1 and kind=$2", [a.shop.id, kind]);
  if ((count?.n ?? 0) >= 60) return { ok: false, error: "Maksimal 60 pilihan buatan sendiri." };
  await q("insert into shop_options (shop_id, kind, name) values ($1,$2,$3) on conflict do nothing", [a.shop.id, kind, clean]);
  done();
  return { ok: true, name: clean };
}

export async function deleteOption(kind: OptionKind, name: string): Promise<Res> {
  const a = kind === "kategori" ? await guard("produk.kelola") : await guard("persediaan.kelola");
  if (!a) return DENIED;
  await q("delete from shop_options where shop_id=$1 and kind=$2 and name=$3", [a.shop.id, kind, cleanOption(name)]);
  done();
  return { ok: true };
}

/* ---------- Gambar (dikompres di browser sebelum dikirim) ---------- */

export async function uploadImage(dataUrl: string): Promise<Res<{ id: string }>> {
  const a = (await guard("produk.kelola")) ?? (await guard("website.ubah"));
  if (!a) return DENIED;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return { ok: false, error: "Format gambar tidak didukung." };
  if (m[2].length > 600_000) return { ok: false, error: "Gambar terlalu besar. Maksimal sekitar 450 KB setelah dikompres." };
  const id = newId();
  await q("insert into images (id, shop_id, mime, data) values ($1,$2,$3,$4)", [id, a.shop.id, m[1], m[2]]);
  return { ok: true, id };
}

/* ---------- Produk ---------- */

const ProductSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Nama produk minimal 2 huruf").max(80, "Nama produk maksimal 80 huruf"),
  category: z.string().trim().max(30).default("lainnya"),
  description: z.string().trim().max(600, "Deskripsi maksimal 600 huruf").default(""),
  colors: z.string().trim().max(120).default(""),
  tags: z.string().trim().max(160).default(""),
  price: z.coerce.number({ message: "Harga jual harus angka" }).int().min(0, "Harga tidak boleh minus").max(100_000_000),
  hpp: z.coerce.number().int().min(0).max(100_000_000).optional(),
  hours: z.coerce.number().min(0).max(500).default(1),
  stock: z.coerce.number().int().min(0, "Stok tidak boleh minus").max(100_000).default(0),
  made_to_order: z.boolean().default(true),
  visible: z.boolean().default(true),
  image_id: z.string().nullable().optional(),
  /** bahan untuk satu buah produk; bahan baru sekalian dicatat di Persediaan */
  materials: z
    .array(
      z.object({
        material_id: z.string().max(60).optional(),
        qty: z.coerce.number({ message: "Jumlah bahan harus angka" }).positive("Jumlah tiap bahan harus lebih dari 0").max(100_000),
        new: z
          .object({
            name: z.string().trim().min(2, "Nama bahan baru minimal 2 huruf").max(60),
            color: z.string().trim().max(40).default(""),
            unit: z.string().trim().min(1, "Pilih satuan bahan baru").max(20),
            price_per_unit: z.coerce.number({ message: "Harga bahan harus angka" }).int().min(0).max(100_000_000),
            qty: z.coerce.number({ message: "Jumlah stok bahan harus angka" }).min(0, "Stok bahan tidak boleh minus").max(1_000_000),
            min_qty: z.coerce.number({ message: "Batas aman harus angka" }).min(0).max(1_000_000),
          })
          .optional(),
      })
    )
    .max(30)
    .optional(),
});

/** Simpan resep bahan produk. Bahan baru dibuat di Persediaan lebih dulu. */
async function saveRecipe(shopId: string, productId: string, rows: NonNullable<z.output<typeof ProductSchema>["materials"]>) {
  const byId = new Map<string, number>();
  for (const r of rows) {
    let mid = r.material_id;
    if (r.new) {
      mid = newId();
      const n = r.new;
      await q("insert into materials (id, shop_id, name, color, unit, qty, min_qty, price_per_unit, kind) values ($1,$2,$3,$4,$5,$6,$7,$8,'bahan')", [
        mid, shopId, n.name, n.color, cleanOption(n.unit) || "pcs", Math.round(n.qty * 100) / 100, Math.round(n.min_qty * 100) / 100, n.price_per_unit,
      ]);
    } else if (!mid || !(await one("select 1 from materials where id=$1 and shop_id=$2", [mid, shopId]))) continue;
    byId.set(mid, (byId.get(mid) ?? 0) + r.qty);
  }
  await q("delete from product_materials where product_id=$1", [productId]);
  for (const [mid, qty] of byId)
    await q("insert into product_materials (product_id, material_id, qty) values ($1,$2,$3)", [productId, mid, Math.round(qty * 1000) / 1000]);
}

export async function saveProduct(input: z.input<typeof ProductSchema>): Promise<Res<{ id: string }>> {
  const a = await guard("produk.kelola");
  if (!a) return DENIED;
  const p = ProductSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const d = p.data;
  const category = cleanOption(d.category) || "lainnya";
  if (d.image_id && !(await one("select 1 from images where id=$1 and shop_id=$2", [d.image_id, a.shop.id]))) d.image_id = null;
  const canCost = a.role === "owner" || a.perms.includes("produk.modal");
  const mats = d.materials;
  if (!d.id && (!mats || !mats.length)) return { ok: false, error: "Tambahkan minimal satu bahan yang dipakai untuk produk ini." };
  if (mats?.some((m) => !m.new && !m.material_id)) return { ok: false, error: "Ada baris bahan yang belum dipilih." };
  const canStock = a.role === "owner" || a.perms.includes("persediaan.kelola");
  if (mats?.some((m) => m.new) && !canStock) return { ok: false, error: "Kamu belum punya akses menambah bahan baru ke Persediaan. Pilih bahan yang sudah ada." };
  if (d.id) {
    const prev = await one<{ hpp: number }>("select hpp from products where id=$1 and shop_id=$2", [d.id, a.shop.id]);
    if (!prev) return { ok: false, error: "Produk tidak ditemukan. Mungkin sudah dihapus." };
    const hpp = canCost && d.hpp !== undefined ? d.hpp : prev.hpp;
    await q(
      `update products set name=$3, category=$4, description=$5, colors=$6, tags=$7, price=$8, hpp=$9, hours=$10, stock=$11, made_to_order=$12, visible=$13, image_id=$14
       where id=$1 and shop_id=$2`,
      [d.id, a.shop.id, d.name, category, d.description, d.colors, d.tags, d.price, hpp, d.hours, d.stock, d.made_to_order, d.visible, d.image_id ?? null]
    );
    if (mats) await saveRecipe(a.shop.id, d.id, mats);
    done();
    return { ok: true, id: d.id };
  }
  const id = newId();
  await q(
    `insert into products (id, shop_id, name, category, description, colors, tags, price, hpp, hours, stock, made_to_order, visible, image_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [id, a.shop.id, d.name, category, d.description, d.colors, d.tags, d.price, canCost ? d.hpp ?? 0 : 0, d.hours, d.stock, d.made_to_order, d.visible, d.image_id ?? null]
  );
  if (mats) await saveRecipe(a.shop.id, id, mats);
  done();
  return { ok: true, id };
}

export async function deleteProduct(id: string): Promise<Res> {
  const a = await guard("produk.hapus");
  if (!a) return DENIED;
  await q("delete from products where id=$1 and shop_id=$2", [id, a.shop.id]);
  done();
  return { ok: true };
}

/** Harga Adil: terapkan ke produk lama, atau simpan sebagai produk baru. */
export async function applyPrice(input: {
  productId?: string | null;
  newName?: string;
  category?: string;
  price: number;
  hpp: number;
  hoursPerUnit: number;
}): Promise<Res<{ id: string }>> {
  const a = await guard("harga.terapkan");
  if (!a) return DENIED;
  const price = Math.max(0, Math.round(input.price));
  const hpp = Math.max(0, Math.round(input.hpp));
  const hours = Math.max(0, Math.min(500, input.hoursPerUnit || 0));
  if (input.productId) {
    const r = await q<{ id: string }>("update products set price=$3, hpp=$4, hours=$5 where id=$1 and shop_id=$2 returning id", [
      input.productId,
      a.shop.id,
      price,
      hpp,
      hours,
    ]);
    if (!r.length) return { ok: false, error: "Produk tidak ditemukan." };
    done();
    return { ok: true, id: input.productId };
  }
  const name = str(input.newName, 80);
  if (name.length < 2) return { ok: false, error: "Tulis nama produk baru (minimal 2 huruf)." };
  const id = newId();
  await q(
    `insert into products (id, shop_id, name, category, price, hpp, hours, stock, made_to_order, visible) values ($1,$2,$3,$4,$5,$6,$7,0,true,true)`,
    [id, a.shop.id, name, cleanOption(input.category ?? "") || "lainnya", price, hpp, hours]
  );
  done();
  return { ok: true, id };
}

/* ---------- Pesanan ---------- */

const OrderSchema = z.object({
  id: z.string().optional(),
  customer_name: z.string().trim().min(1, "Nama pemesan wajib diisi").max(80),
  customer_contact: z.string().trim().max(80).default(""),
  title: z.string().trim().min(2, "Nama barang pesanan wajib diisi").max(120),
  details: z.string().trim().max(800).default(""),
  quantity: z.coerce.number().int().min(1, "Jumlah minimal 1").max(10_000).default(1),
  price_total: z.coerce.number().int().min(0).max(1_000_000_000).optional(),
  est_hours: z.coerce.number().min(0).max(5000).default(1),
  due_date: z.string().nullable().optional(),
  source: z.enum(["web", "manual", "chat"]).default("manual"),
  product_id: z.string().max(60).nullable().optional(),
});

/* Bahan untuk satu pesanan = resep produk × jumlah pesanan. */
async function orderNeeds(shopId: string, orderId: string) {
  return q<{ material_id: string; need: number }>(
    `select pm.material_id, (pm.qty * o.quantity)::float as need
       from orders o
       join products p on p.shop_id = o.shop_id and (p.id = o.product_id or (o.product_id is null and lower(p.name) = lower(o.title)))
       join product_materials pm on pm.product_id = p.id
      where o.id = $1 and o.shop_id = $2`,
    [orderId, shopId]
  );
}
/** sign 1 = potong stok (pesanan selesai), -1 = kembalikan stok. */
async function useOrderStock(shopId: string, orderId: string, sign: 1 | -1) {
  for (const n of await orderNeeds(shopId, orderId))
    await q("update materials set qty = greatest(0, round((qty - $3)::numeric, 2)) where id=$1 and shop_id=$2", [n.material_id, shopId, sign * n.need]);
  await q("update orders set stock_used=$3 where id=$1 and shop_id=$2", [orderId, shopId, sign === 1]);
}

export async function saveOrder(input: z.input<typeof OrderSchema>): Promise<Res<{ id: string }>> {
  const a = await guard("pesanan.kelola");
  if (!a) return DENIED;
  const p = OrderSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const d = p.data;
  const due = d.due_date && toDate(d.due_date) ? d.due_date.slice(0, 10) : null;
  const canMoney = a.role === "owner" || a.perms.includes("pesanan.bayar");
  const productId = d.product_id && (await one("select 1 from products where id=$1 and shop_id=$2", [d.product_id, a.shop.id])) ? d.product_id : null;
  if (d.id) {
    const prev = await one<{ price_total: number; stock_used: boolean }>("select price_total, stock_used from orders where id=$1 and shop_id=$2", [d.id, a.shop.id]);
    if (!prev) return { ok: false, error: "Pesanan tidak ditemukan." };
    const price = canMoney && d.price_total !== undefined ? d.price_total : prev.price_total;
    // pesanan selesai yang diubah: stok lama dikembalikan, lalu dipotong ulang sesuai isi baru
    if (prev.stock_used) await useOrderStock(a.shop.id, d.id, -1);
    await q(
      `update orders set customer_name=$3, customer_contact=$4, title=$5, details=$6, quantity=$7, price_total=$8, est_hours=$9, due_date=$10, product_id=$11 where id=$1 and shop_id=$2`,
      [d.id, a.shop.id, d.customer_name, d.customer_contact, d.title, d.details, d.quantity, price, d.est_hours, due, productId]
    );
    if (prev.stock_used) await useOrderStock(a.shop.id, d.id, 1);
    // Jika sudah lunas, catatan pemasukan ikut menyesuaikan nominal baru
    await q("update transactions set amount=$3 where order_id=$1 and shop_id=$2 and $3 > 0", [d.id, a.shop.id, price]);
    done();
    return { ok: true, id: d.id };
  }
  const id = newId();
  await q(
    `insert into orders (id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours, due_date, source, product_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [id, a.shop.id, d.customer_name, d.customer_contact, d.title, d.details, d.quantity, canMoney ? d.price_total ?? 0 : 0, d.est_hours, due, d.source, productId]
  );
  done();
  return { ok: true, id };
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<Res> {
  const a = await guard("pesanan.kelola");
  if (!a) return DENIED;
  if (!["baru", "dikerjakan", "siap", "selesai"].includes(status)) return { ok: false, error: "Status tidak dikenal." };
  const prev = await one<{ stock_used: boolean }>("select stock_used from orders where id=$1 and shop_id=$2", [id, a.shop.id]);
  if (!prev) return { ok: false, error: "Pesanan tidak ditemukan." };
  await q("update orders set status=$3 where id=$1 and shop_id=$2", [id, a.shop.id, status]);
  // selesai = bahan terpakai: potong dari persediaan; dibatalkan dari selesai = kembalikan
  if (status === "selesai" && !prev.stock_used) await useOrderStock(a.shop.id, id, 1);
  if (status !== "selesai" && prev.stock_used) await useOrderStock(a.shop.id, id, -1);
  done();
  return { ok: true };
}

/** Tandai lunas -> otomatis tercatat sebagai pemasukan di Keuangan. */
export async function setOrderPaid(id: string, paid: boolean): Promise<Res> {
  const a = await guard("pesanan.bayar");
  if (!a) return DENIED;
  const order = await one<Order>("select * from orders where id=$1 and shop_id=$2", [id, a.shop.id]);
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
  await q("update orders set paid=$3 where id=$1 and shop_id=$2", [id, a.shop.id, paid]);
  await q("delete from transactions where order_id=$1 and shop_id=$2", [id, a.shop.id]);
  if (paid && order.price_total > 0) {
    await q("insert into transactions (id, shop_id, kind, amount, note, order_id, category) values ($1,$2,'masuk',$3,$4,$5,'Penjualan')", [
      newId(),
      a.shop.id,
      order.price_total,
      `${order.title} — ${order.customer_name}`.slice(0, 120),
      id,
    ]);
  }
  done();
  return { ok: true };
}

export async function deleteOrder(id: string): Promise<Res> {
  const a = await guard("pesanan.hapus");
  if (!a) return DENIED;
  await q("delete from transactions where order_id=$1 and shop_id=$2", [id, a.shop.id]);
  await q("delete from orders where id=$1 and shop_id=$2", [id, a.shop.id]);
  done();
  return { ok: true };
}

/* ---------- Persediaan (bahan & alat) ---------- */

export async function saveMaterial(fd: FormData): Promise<Res> {
  const a = await guard("persediaan.kelola");
  if (!a) return DENIED;
  const name = str(fd.get("name"), 60);
  if (name.length < 2) return { ok: false, error: "Nama barang wajib diisi (minimal 2 huruf)." };
  const qty = num(fd.get("qty"), NaN);
  const minQty = num(fd.get("min_qty"), NaN);
  if (!Number.isFinite(qty) || qty < 0) return { ok: false, error: "Jumlah sekarang harus angka 0 atau lebih." };
  if (!Number.isFinite(minQty) || minQty < 0) return { ok: false, error: "Batas aman harus angka 0 atau lebih." };
  const vals = [
    name,
    str(fd.get("color"), 40),
    cleanOption(str(fd.get("unit"), 20)) || "pcs",
    Math.round(qty * 100) / 100,
    Math.round(minQty * 100) / 100,
    Math.max(0, int(fd.get("price_per_unit"))),
    fd.get("kind") === "alat" ? "alat" : "bahan",
  ];
  const id = str(fd.get("id"), 60);
  if (id) {
    const r = await q(
      "update materials set name=$3, color=$4, unit=$5, qty=$6, min_qty=$7, price_per_unit=$8, kind=$9 where id=$1 and shop_id=$2 returning id",
      [id, a.shop.id, ...vals]
    );
    if (!r.length) return { ok: false, error: "Barang tidak ditemukan." };
  } else {
    await q(
      "insert into materials (id, shop_id, name, color, unit, qty, min_qty, price_per_unit, kind) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
      [newId(), a.shop.id, ...vals]
    );
  }
  done();
  return { ok: true };
}

/** Ubah jumlah stok. buy=true berarti kulakan: otomatis tercatat sebagai pengeluaran. */
export async function adjustMaterial(id: string, delta: number, buy: boolean, cost?: number): Promise<Res> {
  const a = buy ? await guard("persediaan.kulakan") : await guard("persediaan.pakai");
  if (!a) return DENIED;
  if (!Number.isFinite(delta) || delta === 0) return { ok: false, error: "Jumlah perubahan belum diisi." };
  const m = await one<{ qty: number; price_per_unit: number; name: string; color: string; unit: string }>(
    "select qty, price_per_unit, name, color, unit from materials where id=$1 and shop_id=$2",
    [id, a.shop.id]
  );
  if (!m) return { ok: false, error: "Barang tidak ditemukan." };
  const next = Math.max(0, Math.round((Number(m.qty) + delta) * 100) / 100);
  await q("update materials set qty=$3 where id=$1 and shop_id=$2", [id, a.shop.id, next]);
  if (buy && delta > 0) {
    const amount = Math.round(cost !== undefined && cost >= 0 ? cost : delta * m.price_per_unit);
    if (amount > 0) {
      await q("insert into transactions (id, shop_id, kind, amount, note, category) values ($1,$2,'keluar',$3,$4,'Bahan & alat')", [
        newId(),
        a.shop.id,
        amount,
        `Kulakan ${m.name}${m.color ? " " + m.color : ""} ${delta} ${m.unit}`.slice(0, 120),
      ]);
    }
  }
  done();
  return { ok: true };
}

export async function deleteMaterial(id: string): Promise<Res> {
  const a = await guard("persediaan.kelola");
  if (!a) return DENIED;
  await q("delete from materials where id=$1 and shop_id=$2", [id, a.shop.id]);
  done();
  return { ok: true };
}

/* ---------- Keuangan ---------- */

export async function addTransaction(fd: FormData): Promise<Res> {
  const a = await guard("keuangan.catat");
  if (!a) return DENIED;
  const kind = fd.get("kind") === "keluar" ? "keluar" : "masuk";
  const amount = int(fd.get("amount"));
  if (amount <= 0) return { ok: false, error: "Nominal harus lebih dari 0." };
  if (amount > 1_000_000_000) return { ok: false, error: "Nominal terlalu besar." };
  const date = str(fd.get("tx_date"), 10);
  const id = str(fd.get("id"), 60);
  const vals = [
    kind,
    amount,
    str(fd.get("note"), 120) || (kind === "masuk" ? "Pemasukan" : "Pengeluaran"),
    toDate(date) ? date : isoDate(new Date()),
    str(fd.get("category"), 40) || (kind === "masuk" ? "Lainnya" : "Lainnya"),
  ];
  if (id) {
    const r = await q("update transactions set kind=$3, amount=$4, note=$5, tx_date=$6, category=$7 where id=$1 and shop_id=$2 and order_id is null returning id", [
      id,
      a.shop.id,
      ...vals,
    ]);
    if (!r.length) return { ok: false, error: "Catatan ini otomatis dari pesanan. Ubah lewat pesanannya." };
  } else {
    await q("insert into transactions (id, shop_id, kind, amount, note, tx_date, category) values ($1,$2,$3,$4,$5,$6,$7)", [newId(), a.shop.id, ...vals]);
  }
  done();
  return { ok: true };
}

export async function deleteTransaction(id: string): Promise<Res> {
  const a = await guard("keuangan.catat");
  if (!a) return DENIED;
  const t = await one<{ order_id: string | null }>("select order_id from transactions where id=$1 and shop_id=$2", [id, a.shop.id]);
  if (t?.order_id) await q("update orders set paid=false where id=$1 and shop_id=$2", [t.order_id, a.shop.id]);
  await q("delete from transactions where id=$1 and shop_id=$2", [id, a.shop.id]);
  done();
  return { ok: true };
}

/* ---------- Website toko ---------- */

/** Simpan isi website (semua halaman + Menu Atas). Menerima juga format lama (daftar widget). */
export async function saveSite(doc: SiteDoc | Block[], theme: string): Promise<Res> {
  const a = await guard("website.ubah");
  if (!a) return DENIED;
  const clean = sanitizeDoc(doc);
  const th = theme in THEMES ? theme : "hangat";
  await q("update shops set site=$2::text::jsonb, theme=$3 where id=$1", [a.shop.id, JSON.stringify(clean), th]);
  revalidatePath(`/s/${a.shop.slug}`, "layout");
  done();
  return { ok: true };
}

const RESERVED = new Set(["studio", "admin", "masuk", "daftar", "api", "jelajah", "s", "login", "lumelle", "editor", "tentang", "faq"]);

export async function publishSite(publish: boolean, slugInput: string): Promise<Res<{ slug: string }>> {
  const a = await guard("website.terbit");
  if (!a) return DENIED;
  const slug = slugify(slugInput);
  if (slug.length < 3) return { ok: false, error: "Alamat minimal 3 huruf (a–z, angka, tanda minus)." };
  if (RESERVED.has(slug)) return { ok: false, error: "Alamat itu dipakai sistem. Coba yang lain." };
  if (await one("select 1 from shops where slug=$1 and id<>$2", [slug, a.shop.id])) {
    return { ok: false, error: "Alamat itu sudah dipakai toko lain." };
  }
  await q("update shops set published=$2, slug=$3 where id=$1", [a.shop.id, publish, slug]);
  revalidatePath(`/s/${a.shop.slug}`);
  revalidatePath(`/s/${slug}`);
  revalidatePath("/jelajah");
  done();
  return { ok: true, slug };
}
