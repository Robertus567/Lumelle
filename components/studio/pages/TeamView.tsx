"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ListChecks,
  Users,
  Play,
  CheckCircle2,
  RotateCcw,
  Phone,
  MessageCircle,
  CalendarClock,
  Plus,
  Pencil,
  Trash2,
  Search,
  UserPlus,
  Trophy,
  Package,
  Wallet,
  StickyNote,
  Split,
  BarChart3,
} from "lucide-react";
import type { TaskRow } from "@/lib/data";
import { rupiah, tanggal, toDate, waLink } from "@/lib/format";
import { saveTask, deleteTask, setTaskStatus } from "@/lib/actions/team";
import { PageHeader, HowTo, Empty, Modal, Field, Badge, Segmented, Stat, YarnLoader, useToast, useConfirm, cx, type Tone } from "@/components/ui";

type Member = { id: string; name: string; title: string; active: boolean; phone: string };
type Ord = {
  id: string;
  title: string;
  customer_name: string;
  customer_contact: string;
  quantity: number;
  assigned: number;
  due_date: string | null;
  status: string;
  details: string;
  price_total: number;
};

const STATUS: Record<TaskRow["status"], { label: string; tone: Tone; color: string }> = {
  todo: { label: "Belum mulai", tone: "plain", color: "#8A8296" },
  proses: { label: "Sedang dikerjakan", tone: "iris", color: "#5B4BB5" },
  selesai: { label: "Selesai", tone: "teal", color: "#1E7C74" },
};

function dueInfo(d: string | null): { text: string; tone: Tone } | null {
  const x = toDate(d);
  if (!x) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((x.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return { text: `Lewat ${-diff} hari (${tanggal(d)})`, tone: "bad" };
  if (diff === 0) return { text: "Tenggat hari ini", tone: "warn" };
  if (diff === 1) return { text: "Tenggat besok", tone: "warn" };
  if (diff <= 3) return { text: `${diff} hari lagi · ${tanggal(d)}`, tone: "marigold" };
  return { text: `Tenggat ${tanggal(d)}`, tone: "plain" };
}

const share = (t: TaskRow) => (t.order_qty > 0 ? Math.round((t.order_price * t.quantity) / t.order_qty) : 0);

export function TeamView({
  me,
  isOwner,
  manage,
  mineOk,
  money,
  ownerName,
  tasks,
  members,
  orders,
}: {
  me: string;
  isOwner: boolean;
  manage: boolean;
  mineOk: boolean;
  money: boolean;
  ownerName: string;
  tasks: TaskRow[];
  members: Member[];
  orders: Ord[];
}) {
  const [tab, setTab] = useState<"saya" | "kelola">(mineOk ? "saya" : "kelola");
  const names = useMemo(() => {
    const m = new Map<string, string>([["owner", ownerName]]);
    for (const x of members) m.set(x.id, x.name);
    return m;
  }, [members, ownerName]);
  const mine = tasks.filter((t) => t.assignee_id === me);

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Meja kerja tim"
        accent="#6A4FB0"
        title="Tim & Tugas"
        desc={manage ? "Bagi pesanan ke anggota tim, pantau tenggatnya, dan lihat hasil kerja tiap orang." : "Daftar pekerjaan yang dibagikan untukmu. Tandai saat mulai dan saat selesai."}
      />
      {mineOk && manage && (
        <Segmented
          label="Bagian"
          className="mb-6"
          value={tab}
          onChange={setTab}
          options={[
            { value: "saya", label: <><ListChecks size={16} /> Tugasku <span className="rounded-full bg-white/25 px-1.5 text-[0.78rem]">{mine.filter((t) => t.status !== "selesai").length}</span></> },
            { value: "kelola", label: <><Users size={16} /> Kelola pengerjaan</> },
          ]}
        />
      )}
      {tab === "saya" && mineOk ? <MyTasks tasks={mine} money={money} /> : <Manage tasks={tasks} members={members} orders={orders} names={names} isOwner={isOwner} money={money} />}
    </div>
  );
}

/* ================= Tugasku ================= */

function MyTasks({ tasks, money }: { tasks: TaskRow[]; money: boolean }) {
  const [filter, setFilter] = useState<"aktif" | "todo" | "proses" | "selesai">("aktif");
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const list = tasks.filter((t) => (filter === "aktif" ? t.status !== "selesai" : t.status === filter));
  const count = (s: string) => tasks.filter((t) => (s === "aktif" ? t.status !== "selesai" : t.status === s)).length;

  const move = async (t: TaskRow, s: TaskRow["status"]) => {
    setBusy(t.id);
    const r = await setTaskStatus(t.id, s);
    setBusy("");
    if (!r.ok) return toast(r.error, "bad");
    toast(s === "selesai" ? "Mantap! Tugas ditandai selesai" : s === "proses" ? "Selamat bekerja!" : "Tugas dikembalikan");
    router.refresh();
  };

  return (
    <>
      <HowTo
        id="tugasku"
        steps={[
          <>Setiap kartu adalah bagian pesanan yang harus kamu kerjakan, lengkap dengan <b>tenggat</b> dan <b>kontak pembeli</b>.</>,
          <>Tekan <b>Mulai kerjakan</b> saat mulai mengerjakan, supaya tim tahu.</>,
          <>Sudah jadi? Tekan <b>Tandai selesai</b>. Kalau semua bagian selesai, pesanan otomatis pindah ke &ldquo;Siap kirim&rdquo;.</>,
        ]}
      />
      <Segmented
        label="Saring tugas"
        className="mb-5"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "aktif", label: `Belum beres (${count("aktif")})` },
          { value: "todo", label: `Belum mulai (${count("todo")})` },
          { value: "proses", label: `Dikerjakan (${count("proses")})` },
          { value: "selesai", label: `Selesai (${count("selesai")})` },
        ]}
      />
      {tasks.length === 0 ? (
        <Empty title="Belum ada tugas untukmu" desc="Kalau pemilik toko membagikan pesanan ke kamu, tugasnya muncul di sini." />
      ) : list.length === 0 ? (
        <p className="card p-8 text-center text-ink-2">{filter === "aktif" ? "Semua tugas sudah beres. Kerja bagus!" : "Tidak ada tugas di bagian ini."}</p>
      ) : (
        <div className="grid gap-4 @4xl:grid-cols-2">
          {list.map((t) => {
            const due = t.status !== "selesai" ? dueInfo(t.due_date || t.order_due) : null;
            const st = STATUS[t.status];
            return (
              <article key={t.id} className="card overflow-hidden">
                <div className="h-1.5" style={{ background: st.color }} />
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[1.1rem] leading-snug font-semibold">{t.order_title}</h3>
                      <p className="mt-0.5 text-[0.92rem] text-ink-2">
                        Bagianmu: <b className="text-ink">{t.quantity} pcs</b> dari {t.order_qty} pcs
                        {money && t.order_price > 0 && <> · nilai {rupiah(share(t))}</>}
                      </p>
                    </div>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {due && (
                      <Badge tone={due.tone}>
                        <CalendarClock size={14} />
                        {due.text}
                      </Badge>
                    )}
                    {t.status === "selesai" && t.done_at && <Badge tone="teal">Selesai {tanggal(t.done_at)}</Badge>}
                  </div>
                  <div className="mt-4 grid gap-2 rounded-[14px] bg-paper-2/70 p-3.5 text-[0.92rem]">
                    <p className="flex items-center gap-2">
                      <Users size={15} className="text-ink-3" /> Pembeli: <b>{t.customer_name}</b>
                    </p>
                    {t.customer_contact && (
                      <p className="flex flex-wrap items-center gap-2">
                        <Phone size={15} className="text-ink-3" /> {t.customer_contact}
                        {/^[+0-9\s-]{8,}$/.test(t.customer_contact) && (
                          <a href={waLink(t.customer_contact, `Halo ${t.customer_name}, saya dari tim toko. Mau mengabarkan pesanan ${t.order_title}.`)} target="_blank" rel="noreferrer" className="btn btn-xs btn-soft">
                            <MessageCircle size={13} /> WhatsApp
                          </a>
                        )}
                      </p>
                    )}
                    {t.order_details && <p className="text-ink-2">Detail: {t.order_details}</p>}
                    {t.note && (
                      <p className="flex items-start gap-2 text-ink-2">
                        <StickyNote size={15} className="mt-0.5 shrink-0 text-marigold" /> Catatan: {t.note}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {t.status === "todo" && (
                      <button className="btn btn-cool btn-sm" disabled={busy === t.id} onClick={() => move(t, "proses")}>
                        {busy === t.id ? <YarnLoader size={16} /> : <Play size={15} />} Mulai kerjakan
                      </button>
                    )}
                    {t.status !== "selesai" && (
                      <button className="btn btn-primary btn-sm" disabled={busy === t.id} onClick={() => move(t, "selesai")}>
                        {busy === t.id ? <YarnLoader size={16} /> : <CheckCircle2 size={15} />} Tandai selesai
                      </button>
                    )}
                    {t.status !== "todo" && (
                      <button className="btn btn-ghost btn-sm" disabled={busy === t.id} onClick={() => move(t, t.status === "selesai" ? "proses" : "todo")}>
                        <RotateCcw size={15} /> {t.status === "selesai" ? "Belum selesai" : "Batal mulai"}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

/* ================= Kelola pengerjaan ================= */

type Draft = { id?: string; orderId: string; assigneeId: string; quantity: string; dueDate: string; note: string };

function Manage({
  tasks,
  members,
  orders,
  names,
  isOwner,
  money,
}: {
  tasks: TaskRow[];
  members: Member[];
  orders: Ord[];
  names: Map<string, string>;
  isOwner: boolean;
  money: boolean;
}) {
  const [sub, setSub] = useState<"bagi" | "rekap">("bagi");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [term, setTerm] = useState("");
  const [orderFilter, setOrderFilter] = useState<"perlu" | "penuh" | "semua">("perlu");
  const [who, setWho] = useState<string>("semua");
  const router = useRouter();
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();
  const active = members.filter((m) => m.active);
  const people = [{ id: "owner", name: names.get("owner") ?? "Pemilik", title: "Pemilik toko" }, ...active.map((m) => ({ id: m.id, name: m.name, title: m.title }))];

  if (members.length === 0) {
    return (
      <Empty
        title="Belum ada anggota tim"
        desc="Untuk membagi pesanan, tambahkan dulu akun karyawan beserta aksesnya. Setelah itu nama mereka muncul di sini."
        action={
          isOwner ? (
            <Link href="/studio/pengguna" className="btn btn-primary">
              <UserPlus size={18} /> Tambah anggota tim
            </Link>
          ) : undefined
        }
      />
    );
  }

  const byOrder = (id: string) => tasks.filter((t) => t.order_id === id);
  const visibleOrders = orders.filter((o) => {
    const left = Math.max(0, o.quantity - o.assigned);
    if (orderFilter === "perlu" && left <= 0) return false;
    if (orderFilter === "penuh" && left > 0) return false;
    if (who !== "semua" && !byOrder(o.id).some((t) => t.assignee_id === who)) return false;
    return !term.trim() || `${o.title} ${o.customer_name}`.toLowerCase().includes(term.trim().toLowerCase());
  });

  const remove = async (t: TaskRow) => {
    if (!(await ask(`Hapus tugas ${names.get(t.assignee_id) ?? ""} untuk "${t.order_title}" (${t.quantity} pcs)? Jumlahnya kembali menjadi "belum dibagi".`))) return;
    const r = await deleteTask(t.id);
    if (!r.ok) return toast(r.error, "bad");
    toast("Tugas dihapus");
    router.refresh();
  };

  return (
    <>
      <HowTo
        id="kelola-tugas"
        steps={[
          <>Di <b>Bagi pesanan</b>, pilih pesanan lalu tekan <b>Bagi tugas</b>. Satu pesanan boleh dibagi ke beberapa orang.</>,
          <>Tentukan <b>siapa</b>, <b>berapa pcs</b>, dan <b>tenggatnya</b>. Orang itu langsung melihatnya di daftar Tugasku.</>,
          <>Buka <b>Rekap per orang</b> untuk melihat pesanan apa saja yang sudah diselesaikan tiap anggota.</>,
        ]}
      />
      <Segmented
        label="Kelola"
        className="mb-5"
        value={sub}
        onChange={setSub}
        options={[
          { value: "bagi", label: <><Split size={15} /> Bagi pesanan</> },
          { value: "rekap", label: <><BarChart3 size={15} /> Rekap per orang</> },
        ]}
      />

      {sub === "bagi" ? (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Segmented
              label="Saring pesanan"
              size="sm"
              value={orderFilter}
              onChange={setOrderFilter}
              options={[
                { value: "perlu", label: "Belum dibagi semua" },
                { value: "penuh", label: "Sudah dibagi semua" },
                { value: "semua", label: "Semua" },
              ]}
            />
            <select className="input !min-h-[40px] !w-auto py-1.5 text-[0.92rem]" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Saring orang">
              <option value="semua">Semua orang</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <label className="relative ml-auto w-full @2xl:w-[240px]">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
              <input className="input !min-h-[40px] py-1.5 pl-9" placeholder="Cari pesanan / pembeli…" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Cari pesanan" />
            </label>
          </div>
          {orders.length === 0 ? (
            <Empty title="Tidak ada pesanan aktif" desc="Pesanan yang belum selesai akan muncul di sini untuk dibagi ke tim." />
          ) : visibleOrders.length === 0 ? (
            <p className="card p-8 text-center text-ink-2">Tidak ada pesanan yang cocok dengan saringan.</p>
          ) : (
            <div className="grid gap-4">
              {visibleOrders.map((o) => {
                const left = Math.max(0, o.quantity - o.assigned);
                const ts = byOrder(o.id);
                const doneQty = ts.filter((t) => t.status === "selesai").reduce((s, t) => s + t.quantity, 0);
                const due = dueInfo(o.due_date);
                return (
                  <article key={o.id} className="card p-5">
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-[1_1_14rem]">
                        <h3 className="text-[1.08rem] font-semibold">{o.title}</h3>
                        <p className="mt-0.5 text-[0.9rem] text-ink-2">
                          {o.customer_name}
                          {o.customer_contact && ` · ${o.customer_contact}`} · {o.quantity} pcs
                          {money && o.price_total > 0 && ` · ${rupiah(o.price_total)}`}
                        </p>
                      </div>
                      {due && <Badge tone={due.tone}><CalendarClock size={14} />{due.text}</Badge>}
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={left <= 0}
                        title={left <= 0 ? "Semua jumlah sudah dibagi" : undefined}
                        onClick={() => setDraft({ orderId: o.id, assigneeId: active[0]?.id ?? "owner", quantity: String(left), dueDate: o.due_date ?? "", note: "" })}
                      >
                        <Plus size={15} /> Bagi tugas
                      </button>
                    </div>
                    <div className="mt-4">
                      <div className="flex h-3 overflow-hidden rounded-full bg-paper-2" aria-label={`Selesai ${doneQty}, dibagi ${o.assigned}, dari ${o.quantity}`}>
                        <div className="h-full bg-teal" style={{ width: `${(doneQty / o.quantity) * 100}%` }} />
                        <div className="h-full bg-iris/50" style={{ width: `${(Math.max(0, o.assigned - doneQty) / o.quantity) * 100}%` }} />
                      </div>
                      <p className="mt-1.5 flex flex-wrap gap-x-4 text-[0.84rem] text-ink-2">
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teal" />Selesai {doneQty}</span>
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-iris/50" />Sedang/akan dikerjakan {Math.max(0, o.assigned - doneQty)}</span>
                        <span className={cx("flex items-center gap-1.5", left > 0 && "font-semibold text-berry")}><span className="h-2.5 w-2.5 rounded-full bg-paper-2 ring-1 ring-line-2" />Belum dibagi {left}</span>
                      </p>
                    </div>
                    {ts.length > 0 && (
                      <ul className="mt-4 grid gap-2">
                        {ts.map((t) => (
                          <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[14px] border border-line px-3.5 py-2.5">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-iris-soft text-[0.85rem] font-bold text-iris-deep">
                              {(names.get(t.assignee_id) ?? "?").slice(0, 1)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <b>{names.get(t.assignee_id) ?? "Anggota dihapus"}</b> <span className="text-ink-2">· {t.quantity} pcs</span>
                              {t.note && <span className="block truncate text-[0.84rem] text-ink-3">{t.note}</span>}
                            </span>
                            <Badge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Badge>
                            {t.due_date && <span className="text-[0.84rem] text-ink-3">tenggat {tanggal(t.due_date)}</span>}
                            <span className="flex gap-1">
                              <button
                                className="btn btn-xs btn-icon btn-ghost"
                                aria-label="Ubah tugas"
                                title="Ubah"
                                onClick={() => setDraft({ id: t.id, orderId: o.id, assigneeId: t.assignee_id, quantity: String(t.quantity), dueDate: t.due_date ?? "", note: t.note })}
                              >
                                <Pencil size={14} />
                              </button>
                              <button className="btn btn-xs btn-icon text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label="Hapus tugas" title="Hapus" onClick={() => remove(t)}>
                                <Trash2 size={14} />
                              </button>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <Recap tasks={tasks} people={people} money={money} />
      )}

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? "Ubah tugas" : "Bagi tugas"} desc={draft ? orders.find((o) => o.id === draft.orderId)?.title : undefined}>
        {draft && (
          <TaskForm
            key={draft.id ?? draft.orderId}
            draft={draft}
            order={orders.find((o) => o.id === draft.orderId)!}
            current={draft.id ? Number(tasks.find((t) => t.id === draft.id)?.quantity ?? 0) : 0}
            people={people}
            onDone={() => {
              setDraft(null);
              toast(draft.id ? "Tugas diperbarui" : "Tugas dibagikan");
              router.refresh();
            }}
          />
        )}
      </Modal>
      {confirmNode}
    </>
  );
}

function TaskForm({ draft, order, current, people, onDone }: { draft: Draft; order: Ord; current: number; people: { id: string; name: string; title: string }[]; onDone: () => void }) {
  const [d, setD] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const max = order ? order.quantity - order.assigned + current : 0;
  const submit = async () => {
    setBusy(true);
    const r = await saveTask({ id: d.id, orderId: d.orderId, assigneeId: d.assigneeId, quantity: Number(d.quantity), dueDate: d.dueDate || null, note: d.note });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone();
  };
  return (
    <div className="grid gap-5">
      <div>
        <span id="task-who" className="field-label">
          Dikerjakan oleh<span className="ml-0.5 text-berry">*</span>
        </span>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby="task-who">
          {people.map((p) => (
            <button
              type="button"
              role="radio"
              aria-checked={d.assigneeId === p.id}
              key={p.id}
              onClick={() => setD({ ...d, assigneeId: p.id })}
              className={cx(
                "flex min-h-[52px] items-center gap-3 rounded-[14px] border px-3 text-left transition-colors",
                d.assigneeId === p.id ? "border-iris bg-iris-soft/60" : "border-line hover:border-iris/40"
              )}
            >
              <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.85rem] font-bold", d.assigneeId === p.id ? "bg-iris text-white" : "bg-paper-2 text-ink-2")}>{p.name.slice(0, 1)}</span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{p.name}</span>
                {p.title && <span className="block truncate text-[0.8rem] text-ink-3">{p.title}</span>}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Jumlah dikerjakan (pcs)" required hint={`Maksimal ${max} pcs (sisa yang belum dibagi).`}>
          <input className="input tabular" inputMode="numeric" value={d.quantity} onChange={(e) => setD({ ...d, quantity: e.target.value.replace(/[^0-9]/g, "") })} />
        </Field>
        <Field label="Tenggat" hint="Bawaan: tenggat pesanan.">
          <input type="date" className="input" value={d.dueDate} onChange={(e) => setD({ ...d, dueDate: e.target.value })} />
        </Field>
      </div>
      <Field label="Catatan untuk yang mengerjakan" hint="Mis. warna, ukuran, atau bagian yang dikerjakan.">
        <textarea className="input" rows={3} value={d.note} maxLength={400} onChange={(e) => setD({ ...d, note: e.target.value })} placeholder="Kerjakan bagian kelopak dulu, warna salem." />
      </Field>
      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy || !d.quantity || Number(d.quantity) < 1 || Number(d.quantity) > max} onClick={submit}>
          {busy ? <YarnLoader /> : "Simpan tugas"}
        </button>
      </div>
    </div>
  );
}

/* ---------- Rekap per orang ---------- */

function Recap({ tasks, people, money }: { tasks: TaskRow[]; people: { id: string; name: string; title: string }[]; money: boolean }) {
  const [who, setWho] = useState(people.find((p) => p.id !== "owner")?.id ?? "owner");
  const [period, setPeriod] = useState<"30" | "90" | "semua">("30");
  const cutoff = period === "semua" ? 0 : Date.now() - Number(period) * 86_400_000;
  const all = tasks.filter((t) => t.assignee_id === who);
  const done = all.filter((t) => t.status === "selesai" && (!cutoff || (t.done_at && Date.parse(t.done_at) >= cutoff)));
  const activeCount = all.filter((t) => t.status !== "selesai").length;
  const pcs = done.reduce((s, t) => s + t.quantity, 0);
  const value = done.reduce((s, t) => s + share(t), 0);
  const onTime = done.filter((t) => !t.due_date || (t.done_at && t.done_at.slice(0, 10) <= t.due_date)).length;
  const person = people.find((p) => p.id === who);

  return (
    <div className="grid gap-5 @4xl:grid-cols-[260px_1fr]">
      <aside className="card h-fit p-2">
        <p className="px-3 pt-2 pb-1 text-[0.8rem] font-semibold tracking-[0.12em] text-ink-3 uppercase">Pilih orang</p>
        <ul className="grid gap-1">
          {people.map((p) => {
            const n = tasks.filter((t) => t.assignee_id === p.id && t.status === "selesai").length;
            return (
              <li key={p.id}>
                <button
                  onClick={() => setWho(p.id)}
                  className={cx("flex min-h-[50px] w-full items-center gap-3 rounded-[12px] px-3 text-left transition-colors", who === p.id ? "bg-iris text-white" : "hover:bg-paper-2")}
                >
                  <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.85rem] font-bold", who === p.id ? "bg-white/25" : "bg-iris-soft text-iris-deep")}>{p.name.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className={cx("block truncate text-[0.8rem]", who === p.id ? "text-white/75" : "text-ink-3")}>{p.title || "Tim"}</span>
                  </span>
                  <span className={cx("rounded-full px-2 text-[0.78rem] font-bold", who === p.id ? "bg-white/25" : "bg-paper-2 text-ink-2")}>{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[1.2rem] font-semibold">Hasil kerja {person?.name}</h2>
          <Segmented
            label="Periode"
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: "30", label: "30 hari" },
              { value: "90", label: "3 bulan" },
              { value: "semua", label: "Semua" },
            ]}
          />
        </div>
        <div className="grid gap-3 @2xl:grid-cols-2 @6xl:grid-cols-4">
          <Stat label="Pesanan selesai" value={done.length} tone="teal" icon={<Trophy size={18} />} />
          <Stat label="Jumlah dibuat" value={`${pcs} pcs`} tone="iris" icon={<Package size={18} />} />
          {money && <Stat label="Nilai pekerjaan" value={rupiah(value)} tone="marigold" icon={<Wallet size={18} />} hint="Harga pesanan × bagiannya" />}
          <Stat label="Tepat waktu" value={done.length ? `${Math.round((onTime / done.length) * 100)}%` : "—"} tone="sky" icon={<CalendarClock size={18} />} hint={`${activeCount} tugas masih berjalan`} />
        </div>
        {done.length === 0 ? (
          <p className="card mt-4 p-8 text-center text-ink-2">Belum ada pesanan yang diselesaikan {person?.name} pada periode ini.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[0.93rem]">
              <thead className="bg-paper-2/70 text-ink-2">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pesanan</th>
                  <th className="px-4 py-3 font-semibold">Pembeli</th>
                  <th className="px-4 py-3 text-right font-semibold">Jumlah</th>
                  {money && <th className="px-4 py-3 text-right font-semibold">Nilai</th>}
                  <th className="px-4 py-3 font-semibold">Selesai</th>
                </tr>
              </thead>
              <tbody>
                {done.map((t) => {
                  const late = t.due_date && t.done_at && t.done_at.slice(0, 10) > t.due_date;
                  return (
                    <tr key={t.id} className="border-t border-line">
                      <td className="px-4 py-3 font-medium">{t.order_title}</td>
                      <td className="px-4 py-3 text-ink-2">{t.customer_name}</td>
                      <td className="px-4 py-3 text-right tabular">
                        {t.quantity}/{t.order_qty} pcs
                      </td>
                      {money && <td className="px-4 py-3 text-right font-semibold tabular">{rupiah(share(t))}</td>}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {tanggal(t.done_at)} {late ? <Badge tone="warn">terlambat</Badge> : <Badge tone="teal">tepat waktu</Badge>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
