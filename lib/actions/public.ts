"use server";
import { getT } from "@/lib/i18n-server";
import { trMsg } from "../msg";
import { headers } from "next/headers";
import { z } from "zod";
import { one, q, newId } from "../db";
import { toDate } from "../format";
import { todayWIB } from "../range";
import { onNewOrders } from "../workflow";

const hits = new Map<string, number[]>();

const Schema = z.object({
  slug: z.string().max(60),
  name: z.string().trim().min(2, "Nama minimal 2 huruf").max(60),
  contact: z.string().trim().min(6, "Isi nomor WhatsApp atau akun Instagram").max(60),
  items: z.string().max(4000).default("[]"),
  due: z.string().max(10).optional(),
  notes: z.string().trim().max(600).default(""),
  website: z.string().max(0, "spam").optional(), // honeypot: harus kosong
});

const Item = z.object({
  product_id: z.string().max(60).optional(),
  product: z.string().trim().max(100).default(""),
  quantity: z.preprocess((v) => (v === "" || v == null ? 1 : v), z.coerce.number({ message: "Jumlah harus angka" }).int("Jumlah harus bilangan bulat").min(1, "Jumlah minimal 1").max(1000, "Jumlah maksimal 1000")),
});

export type PublicOrderState = { ok?: boolean; error?: string; values?: Record<string, string>; n?: number } | undefined;

export async function submitPublicOrder(prev: PublicOrderState, fd: FormData): Promise<PublicOrderState> {
  const r = await submit(fd);
  if (r.ok) return r;
  const values: Record<string, string> = {};
  for (const k of ["name", "contact", "due", "notes"]) values[k] = String(fd.get(k) ?? "").slice(0, 600);
  return { ...r, values, n: (prev?.n ?? 0) + 1 };
}

type Prod = { id: string; name: string; hours: number; price: number };

async function submit(fd: FormData): Promise<{ ok?: boolean; error?: string }> {
  const t = await getT();
  const p = Schema.safeParse(Object.fromEntries(fd));
  if (!p.success) {
    const issue = p.error.issues[0];
    return { error: issue.message === "spam" ? t("Permintaan ditolak.", "Request rejected.") : trMsg(issue.message, t.lang) };
  }
  const d = p.data;
  let raw: unknown;
  try {
    raw = JSON.parse(d.items);
  } catch {
    return { error: t("Daftar barang tidak terbaca. Muat ulang halaman lalu coba lagi.", "The item list couldn't be read. Reload the page and try again.") };
  }
  if (!Array.isArray(raw) || raw.length === 0) return { error: t("Pilih produk atau tulis barang yang ingin dipesan.", "Choose a product or write the item you want to order.") };
  if (raw.length > 10) return { error: t("Maksimal 10 barang dalam satu pesanan.", "At most 10 items in one order.") };
  const items: z.infer<typeof Item>[] = [];
  for (const [i, x] of raw.entries()) {
    const r = Item.safeParse(x);
    if (!r.success) return { error: t(`Barang ${i + 1}: `, `Item ${i + 1}: `) + trMsg(r.error.issues[0].message, t.lang) };
    items.push(r.data);
  }
  const due = d.due && toDate(d.due) ? d.due.slice(0, 10) : null;
  if (due && due < todayWIB()) return { error: t("Tanggal butuh tidak boleh sebelum hari ini.", "The needed date can't be before today.") };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (list.length >= 5) return { error: t("Terlalu banyak permintaan. Coba lagi beberapa menit lagi.", "Too many requests. Try again in a few minutes.") };

  const shop = await one<{ id: string }>("select id from shops where slug=$1 and published=true", [d.slug]);
  if (!shop) return { error: t("Toko tidak ditemukan.", "Shop not found.") };
  // produk dipilih dari daftar (id) atau ditulis sendiri (dicocokkan dengan nama produk bila sama)
  const rows: { title: string; qty: number; product: Prod | null }[] = [];
  for (const [i, it] of items.entries()) {
    const product = it.product_id
      ? await one<Prod>("select id, name, hours, price from products where shop_id=$1 and id=$2 and visible=true", [shop.id, it.product_id])
      : it.product
        ? await one<Prod>("select id, name, hours, price from products where shop_id=$1 and lower(name)=lower($2) and visible=true limit 1", [shop.id, it.product])
        : null;
    const title = product?.name ?? it.product;
    if (title.length < 2) return { error: items.length > 1 ? t(`Barang ${i + 1}: pilih produk atau tulis barangnya (minimal 2 huruf).`, `Item ${i + 1}: choose a product or write the item (at least 2 characters).`) : t("Pilih produk atau tulis barang yang ingin dipesan.", "Choose a product or write the item you want to order.") };
    rows.push({ title, qty: it.quantity, product });
  }
  hits.set(ip, [...list, now]);

  const group = rows.length > 1 ? newId() : null;
  const made: { id: string; title: string; quantity: number }[] = [];
  for (const r of rows) {
    const id = newId();
    await q(
      `insert into orders (id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours, due_date, source, product_id, group_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'web',$11,$12)`,
      [
        id,
        shop.id,
        d.name,
        d.contact,
        r.title,
        d.notes,
        r.qty,
        r.product ? r.product.price * r.qty : 0,
        r.product ? Math.round(r.product.hours * r.qty * 10) / 10 : 2 * r.qty,
        due,
        r.product?.id ?? null,
        group,
      ]
    );
    made.push({ id, title: r.title, quantity: r.qty });
  }
  await onNewOrders(shop.id, made, { customer: d.name, source: "web" });
  return { ok: true };
}
