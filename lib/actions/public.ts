"use server";
import { headers } from "next/headers";
import { z } from "zod";
import { one, q, newId } from "../db";
import { toDate } from "../format";

const hits = new Map<string, number[]>();

const Schema = z.object({
  slug: z.string().max(60),
  name: z.string().trim().min(2, "Nama minimal 2 huruf").max(60),
  contact: z.string().trim().min(6, "Isi nomor WhatsApp atau akun Instagram").max(60),
  product_id: z.string().max(60).optional(),
  product: z.string().trim().max(100).default(""),
  quantity: z.preprocess((v) => (v === "" || v == null ? 1 : v), z.coerce.number({ message: "Jumlah harus angka" }).int("Jumlah harus bilangan bulat").min(1, "Jumlah minimal 1").max(1000, "Jumlah maksimal 1000")),
  due: z.string().max(10).optional(),
  notes: z.string().trim().max(600).default(""),
  website: z.string().max(0, "spam").optional(), // honeypot: harus kosong
});

export type PublicOrderState = { ok?: boolean; error?: string } | undefined;

export async function submitPublicOrder(_: PublicOrderState, fd: FormData): Promise<PublicOrderState> {
  const p = Schema.safeParse(Object.fromEntries(fd));
  if (!p.success) {
    const issue = p.error.issues[0];
    return { error: issue.message === "spam" ? "Permintaan ditolak." : issue.message };
  }
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (list.length >= 5) return { error: "Terlalu banyak permintaan. Coba lagi beberapa menit lagi." };
  hits.set(ip, [...list, now]);

  const d = p.data;
  const shop = await one<{ id: string }>("select id from shops where slug=$1 and published=true", [d.slug]);
  if (!shop) return { error: "Toko tidak ditemukan." };
  // produk dipilih dari daftar (id) atau ditulis sendiri (dicocokkan dengan nama produk bila sama)
  const product = d.product_id
    ? await one<{ id: string; name: string; hours: number; price: number }>("select id, name, hours, price from products where shop_id=$1 and id=$2 and visible=true", [shop.id, d.product_id])
    : d.product
      ? await one<{ id: string; name: string; hours: number; price: number }>("select id, name, hours, price from products where shop_id=$1 and lower(name)=lower($2) limit 1", [shop.id, d.product])
      : null;
  const title = product?.name ?? d.product;
  if (title.length < 2) return { error: "Pilih produk atau tulis barang yang ingin dipesan." };
  const due = d.due && toDate(d.due) ? d.due : null;
  await q(
    `insert into orders (id, shop_id, customer_name, customer_contact, title, details, quantity, price_total, est_hours, due_date, source, product_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'web',$11)`,
    [
      newId(),
      shop.id,
      d.name,
      d.contact,
      title,
      d.notes,
      d.quantity,
      product ? product.price * d.quantity : 0,
      product ? Math.round(product.hours * d.quantity * 10) / 10 : 2 * d.quantity,
      due,
      product?.id ?? null,
    ]
  );
  return { ok: true };
}
