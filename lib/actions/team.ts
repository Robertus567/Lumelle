"use server";
import { getT } from "@/lib/i18n-server";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { one, q, newId } from "../db";
import { guard, getActor, denied, type Actor } from "../auth";
import { normalizePerms } from "../perms";
import { toDate } from "../format";
import { notify, syncOwnerTask, lowStockSweep } from "../workflow";
import { getLang } from "../i18n-server";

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
  const t = await getT();
  const a = await guard("owner");
  if (!a) return { ok: false, error: t("Hanya pemilik toko yang bisa mengelola pengguna.", "Only the shop owner can manage users.") };
  const name = str(input.name, 60);
  const username = str(input.username, 30).toLowerCase();
  if (name.length < 2) return { ok: false, error: t("Nama minimal 2 huruf.", "Name must be at least 2 characters.") };
  if (!USER_RE.test(username)) return { ok: false, error: t("Username 3–30 karakter: huruf kecil, angka, titik, atau garis bawah. Tanpa spasi.", "Username must be 3–30 characters: lowercase letters, numbers, dots, or underscores. No spaces.") };
  const pw = String(input.password ?? "");
  if (!input.id && pw.length < 8) return { ok: false, error: t("Kata sandi minimal 8 karakter.", "Password must be at least 8 characters.") };
  if (input.id && pw && pw.length < 8) return { ok: false, error: t("Kata sandi baru minimal 8 karakter.", "New password must be at least 8 characters.") };
  if (await one("select 1 from members where username=$1 and id<>$2", [username, input.id ?? ""])) {
    return { ok: false, error: t("Username itu sudah dipakai. Coba tambahkan nama toko, mis. sari.looma", "That username is already taken. Try adding the shop name, e.g. sari.looma") };
  }
  const perms = JSON.stringify(normalizePerms(input.perms));
  if (input.id) {
    const r = await q<{ id: string }>(
      "update members set name=$3, username=$4, title=$5, phone=$6, perms=$7::text::jsonb, active=$8 where id=$1 and shop_id=$2 returning id",
      [input.id, a.shop.id, name, username, str(input.title, 40), str(input.phone, 20), perms, input.active ?? true]
    );
    if (!r.length) return { ok: false, error: t("Pengguna tidak ditemukan.", "User not found.") };
    if (pw) await q("update members set password_hash=$2 where id=$1", [input.id, await bcrypt.hash(pw, 10)]);
    done();
    return { ok: true, id: input.id };
  }
  const n = await one<{ n: number }>("select count(*)::int as n from members where shop_id=$1", [a.shop.id]);
  if ((n?.n ?? 0) >= 30) return { ok: false, error: t("Maksimal 30 pengguna per toko.", "At most 30 users per shop.") };
  const id = newId();
  await q(
    "insert into members (id, shop_id, name, username, password_hash, title, phone, perms) values ($1,$2,$3,$4,$5,$6,$7,$8::text::jsonb)",
    [id, a.shop.id, name, username, await bcrypt.hash(pw, 10), str(input.title, 40), str(input.phone, 20), perms]
  );
  done();
  return { ok: true, id };
}

export async function deleteMember(id: string): Promise<Res> {
  const t = await getT();
  const a = await guard("owner");
  if (!a) return { ok: false, error: t("Hanya pemilik toko yang bisa mengelola pengguna.", "Only the shop owner can manage users.") };
  // Tugas yang belum selesai dilepas (kembali ke pemilik); riwayat yang selesai tetap disimpan.
  const touched = await q<{ order_id: string }>("delete from tasks where assignee_id=$1 and shop_id=$2 and status <> 'selesai' returning order_id", [id, a.shop.id]);
  await q("delete from members where id=$1 and shop_id=$2", [id, a.shop.id]);
  for (const oid of new Set(touched.map((t) => t.order_id))) await syncOwnerTask(a.shop.id, oid);
  await q("delete from notifications where shop_id=$1 and recipient=$2", [a.shop.id, id]);
  done();
  return { ok: true };
}

/* ---------- Kata sandi sendiri (pemilik & karyawan) ---------- */

export async function changeOwnPassword(oldPw: string, newPw: string): Promise<Res> {
  const t = await getT();
  const a = await getActor();
  if (!a) return denied();
  if (newPw.length < 8) return { ok: false, error: t("Kata sandi baru minimal 8 karakter.", "New password must be at least 8 characters.") };
  const table = a.role === "owner" ? "users" : "members";
  const row = await one<{ password_hash: string }>(`select password_hash from ${table} where id=$1`, [a.id]);
  if (!row || !(await bcrypt.compare(oldPw, row.password_hash))) return { ok: false, error: t("Kata sandi lama tidak cocok.", "The old password doesn't match.") };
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
  dueTime?: string | null;
  note?: string;
};

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const enName = (n: string) => (n === "Pemilik" ? "the owner" : n === "Anggota tim" ? "a team member" : n);

async function personName(shopId: string, assigneeId: string) {
  if (assigneeId === "owner") return "Pemilik";
  return (await one<{ name: string }>("select name from members where id=$1 and shop_id=$2", [assigneeId, shopId]))?.name ?? "Anggota tim";
}

export async function saveTask(input: TaskInput): Promise<Res<{ id: string }>> {
  const t = await getT();
  const a = await guard("tugas.atur");
  if (!a) return denied();
  const order = await one<{ id: string; title: string; quantity: number; due_date: string | null; status: string }>(
    "select id, title, quantity, due_date::text as due_date, status from orders where id=$1 and shop_id=$2",
    [input.orderId, a.shop.id]
  );
  if (!order) return { ok: false, error: t("Pesanan tidak ditemukan.", "Order not found.") };
  if (order.status === "selesai" && !input.id) return { ok: false, error: t("Pesanan ini sudah selesai, tidak perlu dibagi lagi.", "This order is already done, no need to split it again.") };
  if (!(await validAssignee(a, input.assigneeId))) return { ok: false, error: t("Pilih anggota tim yang masih aktif.", "Choose an active team member.") };
  const qty = Math.round(Number(input.quantity));
  if (!Number.isFinite(qty) || qty < 1) return { ok: false, error: t("Jumlah yang dikerjakan minimal 1.", "The amount to work on must be at least 1.") };
  const prev = input.id
    ? await one<{ id: string; assignee_id: string; status: string; quantity: number }>("select id, assignee_id, status, quantity from tasks where id=$1 and shop_id=$2", [input.id, a.shop.id])
    : null;
  if (input.id && !prev) return { ok: false, error: t("Tugas tidak ditemukan.", "Task not found.") };
  const moved = !!prev && prev.assignee_id !== input.assigneeId;
  if (moved && prev!.status === "selesai") return { ok: false, error: t("Tugas yang sudah selesai tidak bisa dialihkan.", "A finished task can't be moved.") };
  // Bagian pemilik yang belum dimulai ("pesanan masuk") boleh diambil untuk dibagi ke orang lain.
  const pool = await one<{ id: string }>("select id from tasks where order_id=$1 and assignee_id='owner' and status='todo' and id<>$2 order by created_at limit 1", [
    order.id,
    input.id ?? "",
  ]);
  const other = await one<{ n: number }>("select coalesce(sum(quantity),0)::int as n from tasks where order_id=$1 and id<>$2 and id<>$3", [
    order.id,
    input.id ?? "",
    pool?.id ?? "",
  ]);
  const left = order.quantity - (other?.n ?? 0);
  if (qty > left) {
    return { ok: false, error: left > 0 ? t(`Jumlah maksimal ${left} pcs (sisa yang belum dikerjakan orang lain).`, `At most ${left} pcs (the amount not yet taken by others).`) : t("Semua jumlah pesanan ini sudah dipegang orang lain.", "The whole quantity of this order is already taken by others.") };
  }
  const due = input.dueDate && toDate(input.dueDate) ? input.dueDate.slice(0, 10) : order.due_date;
  const time = input.dueTime && TIME_RE.test(input.dueTime) ? input.dueTime : null;
  if (input.dueTime && !time) return { ok: false, error: t("Jam tenggat tidak valid. Contoh: 17:00", "Invalid deadline time. Example: 17:00") };
  const note = str(input.note, 400);
  let id = input.id ?? "";
  if (prev) {
    await q(
      `update tasks set assignee_id=$3, quantity=$4, due_date=$5, due_time=$6, note=$7,
         status = case when $8 then 'todo' else status end,
         started_at = case when $8 then null else started_at end,
         assigned_by = case when $8 then $9 else assigned_by end
       where id=$1 and shop_id=$2`,
      [prev.id, a.shop.id, input.assigneeId, qty, due, time, note, moved, a.assigneeId]
    );
  } else {
    id = newId();
    await q(
      "insert into tasks (id, shop_id, order_id, assignee_id, quantity, due_date, due_time, note, created_by, assigned_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)",
      [id, a.shop.id, order.id, input.assigneeId, qty, due, time, note, a.assigneeId]
    );
  }
  // sisa yang tidak dipegang siapa pun kembali ke pemilik
  await syncOwnerTask(a.shop.id, order.id);
  const when = due ? `${due}${time ? ` ${time}` : ""}` : "";
  const from = await personName(a.shop.id, a.assigneeId);
  if ((moved || !prev) && input.assigneeId !== a.assigneeId) {
    await notify(a.shop.id, input.assigneeId, {
      kind: "task",
      title: moved ? [`Tugas dialihkan ke kamu: ${order.title}`, `Task moved to you: ${order.title}`] : [`Tugas baru: ${order.title}`, `New task: ${order.title}`],
      body: [
        `${qty} pcs${when ? ` · tenggat ${when}` : ""}. Dari ${from}.${note ? ` Catatan: ${note}` : ""}`,
        `${qty} pcs${when ? ` · due ${when}` : ""}. From ${enName(from)}.${note ? ` Note: ${note}` : ""}`,
      ],
      link: "/studio/tugas",
    });
  }
  if (moved && prev!.assignee_id !== a.assigneeId) {
    const to = await personName(a.shop.id, input.assigneeId);
    await notify(a.shop.id, prev!.assignee_id, {
      kind: "task",
      title: [`Tugas dialihkan: ${order.title}`, `Task reassigned: ${order.title}`],
      body: [`Tugas ${prev!.quantity} pcs ini sekarang dikerjakan ${to}.`, `This ${prev!.quantity} pcs task is now handled by ${enName(to)}.`],
      link: "/studio/tugas",
    });
  }
  done();
  return { ok: true, id };
}

export async function deleteTask(id: string): Promise<Res> {
  const t = await getT();
  const a = await guard("tugas.atur");
  if (!a) return denied();
  const tk = await one<{ order_id: string; assignee_id: string; status: string }>("select order_id, assignee_id, status from tasks where id=$1 and shop_id=$2", [id, a.shop.id]);
  if (!tk) return { ok: false, error: t("Tugas tidak ditemukan.", "Task not found.") };
  await q("delete from tasks where id=$1 and shop_id=$2", [id, a.shop.id]);
  // jumlahnya kembali ke pemilik
  await syncOwnerTask(a.shop.id, tk.order_id);
  done();
  return { ok: true };
}

/**
 * Ubah tahap tugas. Pemegang tugas boleh mengubah tugasnya sendiri; pengatur tim boleh semua.
 * Saat selesai boleh melampirkan foto bukti (opsional).
 * Efek ke pesanan: mulai dikerjakan -> pesanan pindah ke "Dikerjakan";
 * semua bagian selesai -> pesanan pindah ke "Siap kirim".
 */
export async function setTaskStatus(id: string, status: "todo" | "proses" | "selesai", proofImageId?: string | null): Promise<Res> {
  const t = await getT();
  const a = await getActor();
  if (!a) return denied();
  if (!["todo", "proses", "selesai"].includes(status)) return { ok: false, error: t("Tahap tidak dikenal.", "Unknown stage.") };
  const tk = await one<{ id: string; assignee_id: string; order_id: string; quantity: number; title: string }>(
    "select t.id, t.assignee_id, t.order_id, t.quantity, o.title from tasks t join orders o on o.id=t.order_id where t.id=$1 and t.shop_id=$2",
    [id, a.shop.id]
  );
  if (!tk) return { ok: false, error: t("Tugas tidak ditemukan.", "Task not found.") };
  const mine = tk.assignee_id === a.assigneeId && (a.role === "owner" || a.perms.includes("tugas.daftar"));
  const manager = a.role === "owner" || a.perms.includes("tugas.atur");
  if (!mine && !manager) return denied();
  let proof: string | null = null;
  if (status === "selesai" && proofImageId) {
    if (!(await one("select 1 from images where id=$1 and shop_id=$2", [proofImageId, a.shop.id]))) return { ok: false, error: t("Foto bukti tidak ditemukan. Coba unggah ulang.", "Proof photo not found. Try uploading it again.") };
    proof = proofImageId;
  }
  await q(
    `update tasks set status=$2,
       started_at = case when $2 = 'todo' then null else coalesce(started_at, now()) end,
       done_at = case when $2 = 'selesai' then now() else null end,
       proof_image_id = case when $2 = 'selesai' then coalesce($3, proof_image_id) else null end
     where id=$1`,
    [id, status, proof]
  );
  const s = await one<{ total: number; done: number; started: number; qty: number }>(
    `select coalesce(sum(t.quantity),0)::int as total,
            coalesce(sum(t.quantity) filter (where t.status='selesai'),0)::int as done,
            count(*) filter (where t.status<>'todo')::int as started,
            o.quantity as qty
     from orders o left join tasks t on t.order_id=o.id where o.id=$1 group by o.quantity`,
    [tk.order_id]
  );
  if (s) {
    if (s.done >= s.qty && s.qty > 0) {
      await q("update orders set status='siap' where id=$1 and status in ('baru','dikerjakan')", [tk.order_id]);
    } else if (s.started > 0) {
      await q("update orders set status='dikerjakan' where id=$1 and status in ('baru','siap')", [tk.order_id]);
    }
  }
  if (status === "selesai" && a.role !== "owner") {
    await notify(a.shop.id, "owner", {
      kind: "done",
      title: [`${a.name} menyelesaikan tugas`, `${a.name} finished a task`],
      body: [`${tk.title} · ${tk.quantity} pcs${proof ? " · ada foto bukti" : ""}.`, `${tk.title} · ${tk.quantity} pcs${proof ? " · proof photo attached" : ""}.`],
      link: "/studio/tugas",
    });
  }
  done();
  return { ok: true };
}

/* ---------- Notifikasi ---------- */

export type Notif = { id: string; kind: string; title: string; body: string; link: string; read: boolean; created_at: string };

export async function getMyNotifications(): Promise<{ ok: true; items: Notif[]; unread: number } | { ok: false; error: string }> {
  const a = await getActor();
  if (!a) return denied();
  // stok yang sudah menipis sebelum ada notifikasi tetap diberitahukan (dicek paling sering tiap 5 menit per toko)
  const sweeps = ((globalThis as unknown as { __lumelleSweep?: Map<string, number> }).__lumelleSweep ??= new Map());
  if (Date.now() - (sweeps.get(a.shop.id) ?? 0) > 5 * 60_000) {
    sweeps.set(a.shop.id, Date.now());
    await lowStockSweep(a.shop.id);
  }
  const items = await q<Notif>(
    `select id, kind, case when $3 = 'en' and title_en <> '' then title_en else title end as title,
            case when $3 = 'en' and title_en <> '' then body_en else body end as body, link, read, to_char(created_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI:SS') as created_at
     from notifications where shop_id=$1 and recipient=$2 order by created_at desc limit 40`,
    [a.shop.id, a.assigneeId, await getLang()]
  );
  const u = await one<{ n: number }>("select count(*)::int as n from notifications where shop_id=$1 and recipient=$2 and not read", [a.shop.id, a.assigneeId]);
  return { ok: true, items, unread: u?.n ?? 0 };
}

export async function markNotificationsRead(ids?: string[]): Promise<Res> {
  const a = await getActor();
  if (!a) return denied();
  if (ids?.length) await q("update notifications set read=true where shop_id=$1 and recipient=$2 and id in (select jsonb_array_elements_text($3::text::jsonb))", [a.shop.id, a.assigneeId, JSON.stringify(ids.slice(0, 100))]);
  else await q("update notifications set read=true where shop_id=$1 and recipient=$2 and not read", [a.shop.id, a.assigneeId]);
  return { ok: true };
}
