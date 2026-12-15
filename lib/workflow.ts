import { one, q, newId } from "./db";
import type { Pair } from "./i18n";

/** Kirim notifikasi ke satu penerima di toko: "owner" atau id anggota tim. */
export async function notify(shopId: string, recipient: string, n: { kind?: string; title: Pair; body?: Pair; link?: string }) {
  await q("insert into notifications (id, shop_id, recipient, kind, title, body, link, title_en, body_en) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [
    newId(),
    shopId,
    recipient,
    n.kind ?? "info",
    n.title[0].slice(0, 140),
    (n.body?.[0] ?? "").slice(0, 400),
    (n.link ?? "").slice(0, 200),
    n.title[1].slice(0, 140),
    (n.body?.[1] ?? "").slice(0, 400),
  ]).catch(() => undefined);
  // simpan paling banyak 200 notifikasi terbaru per penerima
  await q(
    `delete from notifications where shop_id=$1 and recipient=$2 and id not in
       (select id from notifications where shop_id=$1 and recipient=$2 order by created_at desc limit 200)`,
    [shopId, recipient]
  ).catch(() => undefined);
}

/**
 * Jumlah pesanan yang belum dipegang siapa pun otomatis jadi tugas pemilik (tahap "belum mulai").
 * Dipanggil saat pesanan dibuat/diubah. Bagian pemilik yang belum dimulai bisa diambil saat membagi tugas ke tim.
 */
export async function syncOwnerTask(shopId: string, orderId: string) {
  const o = await one<{ quantity: number; due_date: string | null; status: string }>(
    "select quantity, due_date::text as due_date, status from orders where id=$1 and shop_id=$2",
    [orderId, shopId]
  );
  if (!o || o.status === "selesai") return;
  const pool = await one<{ id: string; quantity: number }>(
    "select id, quantity from tasks where order_id=$1 and assignee_id='owner' and status='todo' order by created_at limit 1",
    [orderId]
  );
  const other = await one<{ n: number }>(
    "select coalesce(sum(quantity),0)::int as n from tasks where order_id=$1 and id<>$2",
    [orderId, pool?.id ?? ""]
  );
  const want = Math.max(0, o.quantity - (other?.n ?? 0));
  if (pool) {
    if (want === 0) await q("delete from tasks where id=$1", [pool.id]);
    else if (want !== pool.quantity) await q("update tasks set quantity=$2 where id=$1", [pool.id, want]);
  } else if (want > 0) {
    await q(
      "insert into tasks (id, shop_id, order_id, assignee_id, quantity, due_date, note, created_by, assigned_by) values ($1,$2,$3,'owner',$4,$5,'',$6,$6)",
      [newId(), shopId, orderId, want, o.due_date, "sistem"]
    );
  }
}

/** Pesanan baru masuk: jadi tugas pemilik + notifikasi ke pemilik. */
export async function onNewOrders(shopId: string, orders: { id: string; title: string; quantity: number }[], from: { customer: string; source: string; by?: string }) {
  for (const o of orders) await syncOwnerTask(shopId, o.id);
  if (from.by === "owner") return; // pemilik sendiri yang mencatat, tidak perlu diberi tahu
  const what = orders.map((o) => `${o.title} ×${o.quantity}`).join(", ");
  await notify(shopId, "owner", {
    kind: "order",
    title: [`Pesanan baru dari ${from.customer}${from.source === "web" ? " (website)" : ""}`, `New order from ${from.customer}${from.source === "web" ? " (website)" : ""}`],
    body: [
      `${what}${from.by ? ` · dicatat oleh ${from.by}` : ""}. Bagi tugasnya ke tim atau kerjakan sendiri — sudah masuk ke Tugasku.`,
      `${what}${from.by ? ` · recorded by ${from.by}` : ""}. Assign it to your team or do it yourself — it is already in My tasks.`,
    ],
    link: "/studio/tugas",
  });
}
