"use server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { one, q, newId } from "../db";
import { guard, getActor, DENIED, type Actor } from "../auth";
import { normalizePerms } from "../perms";
import { toDate } from "../format";

type Res<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const done = () => revalidatePath("/studio", "layout");
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

/* ---------- Kelola Pengguna (khusus pemilik) ---------- */

export type MemberInput = {
  id?: string;
  name: string;
  username: string;
  password?: string;
  title?: string;
  phone?: string;
  perms: string[];
  active?: boolean;
};

const USER_RE = /^[a-z0-9][a-z0-9._]{2,29}$/;

export async function saveMember(input: MemberInput): Promise<Res<{ id: string }>> {
  const a = await guard("owner");
  if (!a) return { ok: false, error: "Hanya pemilik toko yang bisa mengelola pengguna." };
  const name = str(input.name, 60);
  const username = str(input.username, 30).toLowerCase();
  if (name.length < 2) return { ok: false, error: "Nama minimal 2 huruf." };
  if (!USER_RE.test(username)) return { ok: false, error: "Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah. Tanpa spasi." };
  const pw = String(input.password ?? "");
  if (!input.id && pw.length < 8) return { ok: false, error: "Kata sandi minimal 8 karakter." };
  if (input.id && pw && pw.length < 8) return { ok: false, error: "Kata sandi baru minimal 8 karakter." };
  if (await one("select 1 from members where username=$1 and id<>$2", [username, input.id ?? ""])) {
    return { ok: false, error: "Username itu sudah dipakai. Coba tambahkan nama toko, mis. sari.looma" };
  }
  const perms = JSON.stringify(normalizePerms(input.perms));
  if (input.id) {
    const r = await q<{ id: string }>(
      "update members set name=$3, username=$4, title=$5, phone=$6, perms=$7::text::jsonb, active=$8 where id=$1 and shop_id=$2 returning id",
      [input.id, a.shop.id, name, username, str(input.title, 40), str(input.phone, 20), perms, input.active ?? true]
    );
    if (!r.length) return { ok: false, error: "Pengguna tidak ditemukan." };
    if (pw) await q("update members set password_hash=$2 where id=$1", [input.id, await bcrypt.hash(pw, 10)]);
    done();
    return { ok: true, id: input.id };
  }
  const n = await one<{ n: number }>("select count(*)::int as n from members where shop_id=$1", [a.shop.id]);
  if ((n?.n ?? 0) >= 30) return { ok: false, error: "Maksimal 30 pengguna per toko." };
  const id = newId();
  await q(
    "insert into members (id, shop_id, name, username, password_hash, title, phone, perms) values ($1,$2,$3,$4,$5,$6,$7,$8::text::jsonb)",
    [id, a.shop.id, name, username, await bcrypt.hash(pw, 10), str(input.title, 40), str(input.phone, 20), perms]
  );
  done();
  return { ok: true, id };
}

export async function deleteMember(id: string): Promise<Res> {
  const a = await guard("owner");
  if (!a) return { ok: false, error: "Hanya pemilik toko yang bisa mengelola pengguna." };
  // Tugas yang belum selesai dilepas (kembali ke daftar belum dibagi); riwayat yang selesai tetap disimpan.
  await q("delete from tasks where assignee_id=$1 and shop_id=$2 and status <> 'selesai'", [id, a.shop.id]);
  await q("delete from members where id=$1 and shop_id=$2", [id, a.shop.id]);
  done();
  return { ok: true };
}

/* ---------- Kata sandi sendiri (pemilik & karyawan) ---------- */

export async function changeOwnPassword(oldPw: string, newPw: string): Promise<Res> {
  const a = await getActor();
  if (!a) return DENIED;
  if (newPw.length < 8) return { ok: false, error: "Kata sandi baru minimal 8 karakter." };
  const table = a.role === "owner" ? "users" : "members";
  const row = await one<{ password_hash: string }>(`select password_hash from ${table} where id=$1`, [a.id]);
  if (!row || !(await bcrypt.compare(oldPw, row.password_hash))) return { ok: false, error: "Kata sandi lama tidak cocok." };
  await q(`update ${table} set password_hash=$2 where id=$1`, [a.id, await bcrypt.hash(newPw, 10)]);
  return { ok: true };
}

/* ---------- Tim & Tugas ---------- */

async function validAssignee(a: Actor, assigneeId: string) {
  if (assigneeId === "owner") return true;
  return !!(await one("select 1 from members where id=$1 and shop_id=$2 and active", [assigneeId, a.shop.id]));
}

export type TaskInput = {
  id?: string;
  orderId: string;
  assigneeId: string;
  quantity: number;
  dueDate?: string | null;
  note?: string;
};

export async function saveTask(input: TaskInput): Promise<Res<{ id: string }>> {
  const a = await guard("tugas.atur");
  if (!a) return DENIED;
  const order = await one<{ id: string; quantity: number; due_date: string | null; status: string }>(
    "select id, quantity, due_date::text as due_date, status from orders where id=$1 and shop_id=$2",
    [input.orderId, a.shop.id]
  );
  if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
  if (order.status === "selesai" && !input.id) return { ok: false, error: "Pesanan ini sudah selesai, tidak perlu dibagi lagi." };
  if (!(await validAssignee(a, input.assigneeId))) return { ok: false, error: "Pilih anggota tim yang masih aktif." };
  const qty = Math.round(Number(input.quantity));
  if (!Number.isFinite(qty) || qty < 1) return { ok: false, error: "Jumlah yang dikerjakan minimal 1." };
  const other = await one<{ n: number }>(
    "select coalesce(sum(quantity),0)::int as n from tasks where order_id=$1 and id<>$2",
    [order.id, input.id ?? ""]
  );
  const left = order.quantity - (other?.n ?? 0);
  if (qty > left) {
    return { ok: false, error: left > 0 ? `Sisa yang belum dibagi hanya ${left} pcs.` : "Semua jumlah pesanan ini sudah dibagi." };
  }
  const due = input.dueDate && toDate(input.dueDate) ? input.dueDate.slice(0, 10) : order.due_date;
  const note = str(input.note, 400);
  if (input.id) {
    const r = await q("update tasks set assignee_id=$3, quantity=$4, due_date=$5, note=$6 where id=$1 and shop_id=$2 returning id", [
      input.id,
      a.shop.id,
      input.assigneeId,
      qty,
      due,
      note,
    ]);
    if (!r.length) return { ok: false, error: "Tugas tidak ditemukan." };
    done();
    return { ok: true, id: input.id };
  }
  const id = newId();
  await q(
    "insert into tasks (id, shop_id, order_id, assignee_id, quantity, due_date, note, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8)",
    [id, a.shop.id, order.id, input.assigneeId, qty, due, note, a.assigneeId]
  );
  done();
  return { ok: true, id };
}

export async function deleteTask(id: string): Promise<Res> {
  const a = await guard("tugas.atur");
  if (!a) return DENIED;
  await q("delete from tasks where id=$1 and shop_id=$2", [id, a.shop.id]);
  done();
  return { ok: true };
}

/**
 * Ubah tahap tugas. Pemegang tugas boleh mengubah tugasnya sendiri; pengatur tim boleh semua.
 * Efek ke pesanan: mulai dikerjakan -> pesanan pindah ke "Dikerjakan";
 * semua bagian selesai -> pesanan pindah ke "Siap kirim".
 */
export async function setTaskStatus(id: string, status: "todo" | "proses" | "selesai"): Promise<Res> {
  const a = await getActor();
  if (!a) return DENIED;
  if (!["todo", "proses", "selesai"].includes(status)) return { ok: false, error: "Tahap tidak dikenal." };
  const t = await one<{ id: string; assignee_id: string; order_id: string }>(
    "select id, assignee_id, order_id from tasks where id=$1 and shop_id=$2",
    [id, a.shop.id]
  );
  if (!t) return { ok: false, error: "Tugas tidak ditemukan." };
  const mine = t.assignee_id === a.assigneeId && (a.role === "owner" || a.perms.includes("tugas.daftar"));
  const manager = a.role === "owner" || a.perms.includes("tugas.atur");
  if (!mine && !manager) return DENIED;
  await q(
    `update tasks set status=$2,
       started_at = case when $2 = 'todo' then null else coalesce(started_at, now()) end,
       done_at = case when $2 = 'selesai' then now() else null end
     where id=$1`,
    [id, status]
  );
  const s = await one<{ total: number; done: number; started: number; qty: number }>(
    `select coalesce(sum(t.quantity),0)::int as total,
            coalesce(sum(t.quantity) filter (where t.status='selesai'),0)::int as done,
            count(*) filter (where t.status<>'todo')::int as started,
            o.quantity as qty
     from orders o left join tasks t on t.order_id=o.id where o.id=$1 group by o.quantity`,
    [t.order_id]
  );
  if (s) {
    if (s.done >= s.qty && s.qty > 0) {
      await q("update orders set status='siap' where id=$1 and status in ('baru','dikerjakan')", [t.order_id]);
    } else if (s.started > 0) {
      await q("update orders set status='dikerjakan' where id=$1 and status in ('baru','siap')", [t.order_id]);
    }
  }
  done();
  return { ok: true };
}
