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
  ArrowRightLeft,
  Camera,
  ImageIcon,
  Inbox,
} from "lucide-react";
import { useT } from "@/components/common/Lang";
import { uploadImage } from "@/lib/actions/studio";
import { compressImage } from "@/lib/client/image";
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

type TFn = ReturnType<typeof useT>;
const STATUS: Record<TaskRow["status"], { label: readonly [string, string]; tone: Tone; color: string }> = {
  todo: { label: ["Belum mulai", "Not started"], tone: "plain", color: "#8A8296" },
  proses: { label: ["Sedang dikerjakan", "In progress"], tone: "iris", color: "#5B4BB5" },
  selesai: { label: ["Selesai", "Done"], tone: "teal", color: "#1E7C74" },
};

/** Tenggat dengan jam (opsional). Tanpa jam = akhir hari itu. */
function dueInfo(d: string | null, time: string | null | undefined, t: TFn): { text: string; tone: Tone } | null {
  const x = toDate(d);
  if (!x) return null;
  const at = new Date(x);
  if (time) at.setHours(Number(time.slice(0, 2)), Number(time.slice(3, 5)), 0, 0);
  else at.setHours(23, 59, 59, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((x.getTime() - today.getTime()) / 86_400_000);
  const jam = time ? ` ${time}` : "";
  const day = tanggal(d, t.lang);
  if (at.getTime() < Date.now()) {
    if (diff >= 0) return { text: t(`Lewat tenggat (hari ini${jam})`, `Overdue (today${jam})`), tone: "bad" };
    return { text: t(`Lewat ${-diff} hari (${day}${jam})`, `${-diff} day(s) overdue (${day}${jam})`), tone: "bad" };
  }
  if (diff === 0) return { text: t(`Tenggat hari ini${jam}`, `Due today${jam}`), tone: "warn" };
  if (diff === 1) return { text: t(`Tenggat besok${jam}`, `Due tomorrow${jam}`), tone: "warn" };
  if (diff <= 3) return { text: t(`${diff} hari lagi · ${day}${jam}`, `In ${diff} days · ${day}${jam}`), tone: "marigold" };
  return { text: t(`Tenggat ${day}${jam}`, `Due ${day}${jam}`), tone: "plain" };
}

const share = (t: TaskRow) => (t.order_qty > 0 ? Math.round((t.order_price * t.quantity) / t.order_qty) : 0);
/** bagian pemilik yang belum dimulai = pesanan masuk yang belum dibagi */
const isPool = (t: TaskRow) => t.assignee_id === "owner" && t.status === "todo";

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
  const t = useT();
  const [tab, setTab] = useState<"saya" | "kelola">(mineOk ? "saya" : "kelola");
  const names = useMemo(() => {
    const m = new Map<string, string>([["owner", ownerName]]);
    for (const x of members) m.set(x.id, x.name);
    return m;
  }, [members, ownerName]);
  const mine = tasks.filter((x) => x.assignee_id === me);

  return (
    <div className="rise">
      <PageHeader
        eyebrow={t("Meja kerja tim", "Team desk")}
        accent="#6A4FB0"
        title={t("Tim & Tugas", "Team & Tasks")}
        desc={
          manage
            ? t("Setiap pesanan masuk lebih dulu ke tugas pemilik. Bagi ke anggota tim, alihkan bila perlu, pantau tenggat, dan lihat hasil kerja tiap orang.", "Every new order lands in the owner's tasks first. Assign it to team members, reassign when needed, watch deadlines, and see everyone's results.")
            : t("Daftar pekerjaan yang dibagikan untukmu. Tandai saat mulai dan saat selesai.", "The work assigned to you. Mark it when you start and when you finish.")
        }
      />
      {mineOk && manage && (
        <Segmented
          label={t("Bagian", "Section")}
          className="mb-6"
          value={tab}
          onChange={setTab}
          options={[
            { value: "saya", label: <><ListChecks size={16} /> {t("Tugasku", "My tasks")} <span className="rounded-full bg-white/25 px-1.5 text-[0.78rem]">{mine.filter((x) => x.status !== "selesai").length}</span></> },
            { value: "kelola", label: <><Users size={16} /> {t("Kelola pengerjaan", "Manage work")}</> },
          ]}
        />
      )}
      {tab === "saya" && mineOk ? (
        <MyTasks tasks={mine} money={money} isOwner={me === "owner"} canManage={manage} onManage={() => setTab("kelola")} />
      ) : (
        <Manage tasks={tasks} members={members} orders={orders} names={names} isOwner={isOwner} money={money} />
      )}
    </div>
  );
}

/* ================= Tugasku ================= */

function MyTasks({ tasks, money, isOwner, canManage, onManage }: { tasks: TaskRow[]; money: boolean; isOwner: boolean; canManage: boolean; onManage: () => void }) {
  const t = useT();
  const [filter, setFilter] = useState<"aktif" | "todo" | "proses" | "selesai">("aktif");
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const [finish, setFinish] = useState<TaskRow | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const list = tasks.filter((x) => (filter === "aktif" ? x.status !== "selesai" : x.status === filter));
  const count = (s: string) => tasks.filter((x) => (s === "aktif" ? x.status !== "selesai" : x.status === s)).length;

  const move = async (task: TaskRow, s: TaskRow["status"], proof?: string | null) => {
    setBusy(task.id);
    const r = await setTaskStatus(task.id, s, proof ?? null);
    setBusy("");
    if (!r.ok) return toast(r.error, "bad");
    toast(s === "selesai" ? t("Mantap! Tugas ditandai selesai", "Nice! Task marked as done") : s === "proses" ? t("Selamat bekerja!", "Have a good session!") : t("Tugas dikembalikan", "Task moved back"));
    router.refresh();
  };

  return (
    <>
      <HowTo
        id="tugasku"
        title={t("Cara pakai fitur ini", "How to use this")}
        steps={[
          isOwner ? (
            <>{t("Setiap pesanan baru otomatis masuk ke sini sebagai tugasmu. Kerjakan sendiri, atau buka ", "Every new order automatically lands here as your task. Do it yourself, or open ")}<b>{t("Kelola pengerjaan", "Manage work")}</b>{t(" untuk membaginya ke tim.", " to assign it to your team.")}</>
          ) : (
            <>{t("Setiap kartu adalah bagian pesanan yang harus kamu kerjakan, lengkap dengan ", "Each card is a part of an order you need to make, with its ")}<b>{t("tenggat", "deadline")}</b>{t(" dan ", " and the ")}<b>{t("kontak pembeli", "buyer's contact")}</b>.</>
          ),
          <>{t("Tekan ", "Press ")}<b>{t("Mulai kerjakan", "Start working")}</b>{t(" saat mulai mengerjakan, supaya tim tahu.", " when you begin, so the team knows.")}</>,
          <>{t("Sudah jadi? Tekan ", "Finished? Press ")}<b>{t("Tandai selesai", "Mark as done")}</b>{t(" dan lampirkan foto hasil bila ada (boleh dilewati).", " and attach a photo of the result if you have one (optional).")}</>,
        ]}
      />
      <Segmented
        label={t("Saring tugas", "Filter tasks")}
        className="mb-5"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "aktif", label: `${t("Belum beres", "Open")} (${count("aktif")})` },
          { value: "todo", label: `${t("Belum mulai", "Not started")} (${count("todo")})` },
          { value: "proses", label: `${t("Dikerjakan", "In progress")} (${count("proses")})` },
          { value: "selesai", label: `${t("Selesai", "Done")} (${count("selesai")})` },
        ]}
      />
      {tasks.length === 0 ? (
        <Empty
          title={t("Belum ada tugas untukmu", "No tasks for you yet")}
          desc={isOwner ? t("Pesanan baru (dari website atau yang kamu catat) otomatis muncul di sini.", "New orders (from your website or ones you record) show up here automatically.") : t("Kalau pemilik toko membagikan pesanan ke kamu, tugasnya muncul di sini.", "When the shop owner assigns an order to you, it shows up here.")}
        />
      ) : list.length === 0 ? (
        <p className="card p-8 text-center text-ink-2">{filter === "aktif" ? t("Semua tugas sudah beres. Kerja bagus!", "All tasks are done. Great work!") : t("Tidak ada tugas di bagian ini.", "No tasks in this section.")}</p>
      ) : (
        <div className="grid gap-4 @4xl:grid-cols-2">
          {list.map((task) => {
            const due = task.status !== "selesai" ? dueInfo(task.due_date || task.order_due, task.due_time, t) : null;
            const st = STATUS[task.status];
            const pool = isOwner && isPool(task);
            return (
              <article key={task.id} className="card overflow-hidden" data-task-card>
                <div className="h-1.5" style={{ background: st.color }} />
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[1.1rem] leading-snug font-semibold [overflow-wrap:anywhere]">{task.order_title}</h3>
                      <p className="mt-0.5 text-[0.92rem] text-ink-2">
                        {t("Bagianmu", "Your part")}: <b className="text-ink">{task.quantity} pcs</b> {t("dari", "of")} {task.order_qty} pcs
                        {money && task.order_price > 0 && <> · {t("nilai", "value")} {rupiah(share(task))}</>}
                      </p>
                    </div>
                    <Badge tone={st.tone}>{t.p(st.label)}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {pool && (
                      <Badge tone="marigold">
                        <Inbox size={14} /> {t("Pesanan masuk · belum dibagi", "New order · not assigned yet")}
                      </Badge>
                    )}
                    {due && (
                      <Badge tone={due.tone}>
                        <CalendarClock size={14} />
                        {due.text}
                      </Badge>
                    )}
                    {task.status === "selesai" && task.done_at && <Badge tone="teal">{t("Selesai", "Done")} {tanggal(task.done_at, t.lang)} {task.done_at.slice(11, 16)}</Badge>}
                  </div>
                  <div className="mt-4 grid gap-2 rounded-[14px] bg-paper-2/70 p-3.5 text-[0.92rem]">
                    <p className="flex items-center gap-2">
                      <Users size={15} className="shrink-0 text-ink-3" /> {t("Pembeli", "Buyer")}: <b className="min-w-0 [overflow-wrap:anywhere]">{task.customer_name}</b>
                    </p>
                    {task.customer_contact && (
                      <p className="flex flex-wrap items-center gap-2">
                        <Phone size={15} className="text-ink-3" /> {task.customer_contact}
                        {/^[+0-9\s-]{8,}$/.test(task.customer_contact) && (
                          <a
                            href={waLink(task.customer_contact, t(`Halo ${task.customer_name}, saya dari tim toko. Mau mengabarkan pesanan ${task.order_title}.`, `Hi ${task.customer_name}, this is the shop team. An update on your order: ${task.order_title}.`))}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-xs btn-soft"
                          >
                            <MessageCircle size={13} /> WhatsApp
                          </a>
                        )}
                      </p>
                    )}
                    {task.order_details && <p className="text-ink-2 [overflow-wrap:anywhere]">{t("Detail", "Details")}: {task.order_details}</p>}
                    {task.note && (
                      <p className="flex items-start gap-2 text-ink-2 [overflow-wrap:anywhere]">
                        <StickyNote size={15} className="mt-0.5 shrink-0 text-marigold" /> {t("Catatan", "Note")}: {task.note}
                      </p>
                    )}
                    {task.proof_image_id && (
                      <a href={`/api/img/${task.proof_image_id}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-semibold text-iris-deep">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/api/img/${task.proof_image_id}`} alt={t("Foto bukti", "Proof photo")} className="h-14 w-14 rounded-[10px] object-cover" />
                        {t("Foto bukti selesai", "Proof of completion")}
                      </a>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {task.status === "todo" && (
                      <button className="btn btn-cool btn-sm" disabled={busy === task.id} onClick={() => move(task, "proses")}>
                        {busy === task.id ? <YarnLoader size={16} /> : <Play size={15} />} {t("Mulai kerjakan", "Start working")}
                      </button>
                    )}
                    {task.status !== "selesai" && (
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={busy === task.id}
                        onClick={() => {
                          setPhoto(null);
                          setFinish(task);
                        }}
                      >
                        <CheckCircle2 size={15} /> {t("Tandai selesai", "Mark as done")}
                      </button>
                    )}
                    {task.status !== "todo" && (
                      <button className="btn btn-ghost btn-sm" disabled={busy === task.id} onClick={() => move(task, task.status === "selesai" ? "proses" : "todo")}>
                        <RotateCcw size={15} /> {task.status === "selesai" ? t("Belum selesai", "Not done yet") : t("Batal mulai", "Undo start")}
                      </button>
                    )}
                    {pool && canManage && (
                      <button className="btn btn-soft btn-sm" onClick={onManage}>
                        <Split size={15} /> {t("Bagi ke tim", "Assign to team")}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Modal open={!!finish} onClose={() => setFinish(null)} title={t("Tandai selesai", "Mark as done")} desc={finish?.order_title}>
        {finish && (
          <FinishForm
            photo={photo}
            setPhoto={setPhoto}
            busy={busy === finish.id}
            onSubmit={async () => {
              const task = finish;
              await move(task, "selesai", photo);
              setFinish(null);
            }}
          />
        )}
      </Modal>
    </>
  );
}

function FinishForm({ photo, setPhoto, busy, onSubmit }: { photo: string | null; setPhoto: (v: string | null) => void; busy: boolean; onSubmit: () => void }) {
  const t = useT();
  const [up, setUp] = useState(false);
  const [err, setErr] = useState("");
  const pickFile = async (f: File | undefined) => {
    if (!f) return;
    setErr("");
    setUp(true);
    try {
      const data = await compressImage(f, 1024, 0.72);
      const r = await uploadImage(data);
      if (!r.ok) setErr(r.error);
      else setPhoto(r.id);
    } catch {
      setErr(t("Gambar tidak bisa dibaca. Coba foto lain.", "Could not read that image. Try another photo."));
    }
    setUp(false);
  };
  return (
    <div className="grid gap-5">
      <div>
        <span className="field-label">
          {t("Foto bukti hasil", "Photo of the result")} <span className="font-normal text-ink-3">({t("opsional", "optional")})</span>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/img/${photo}`} alt={t("Foto bukti", "Proof photo")} className="h-24 w-24 rounded-[14px] object-cover ring-1 ring-line" />
          ) : (
            <span className="grid h-24 w-24 place-items-center rounded-[14px] border border-dashed border-line-2 text-ink-3">
              <ImageIcon size={26} />
            </span>
          )}
          <span className="grid gap-2">
            <label className={cx("btn btn-soft btn-sm cursor-pointer", up && "pointer-events-none opacity-60")}>
              {up ? <YarnLoader size={16} /> : <Camera size={15} />} {photo ? t("Ganti foto", "Change photo") : t("Pilih / ambil foto", "Choose / take a photo")}
              <input type="file" accept="image/*" className="sr-only" data-proof-input onChange={(e) => pickFile(e.target.files?.[0])} />
            </label>
            {photo && (
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => setPhoto(null)}>
                <Trash2 size={13} /> {t("Hapus foto", "Remove photo")}
              </button>
            )}
          </span>
        </div>
        <p className="mt-2 text-[0.86rem] text-ink-3">{t("Foto membantu pemilik memeriksa hasil tanpa harus bertemu. Boleh dilewati.", "A photo helps the owner check the result remotely. You can skip it.")}</p>
        {err && <p role="alert" className="mt-2 text-[0.9rem] font-medium text-bad">{err}</p>}
      </div>
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy || up} onClick={onSubmit} data-finish-submit>
          {busy ? <YarnLoader /> : <><CheckCircle2 size={16} /> {photo ? t("Selesai + kirim foto", "Done + send photo") : t("Selesai tanpa foto", "Done without photo")}</>}
        </button>
      </div>
    </div>
  );
}

/* ================= Kelola pengerjaan ================= */

type Draft = { id?: string; orderId: string; assigneeId: string; quantity: string; dueDate: string; dueTime: string; note: string; move?: boolean };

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
  const t = useT();
  const [sub, setSub] = useState<"bagi" | "rekap">("bagi");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [term, setTerm] = useState("");
  const [orderFilter, setOrderFilter] = useState<"perlu" | "penuh" | "semua">("perlu");
  const [who, setWho] = useState<string>("semua");
  const router = useRouter();
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();
  const active = members.filter((m) => m.active);
  const ownerLabel = t("Pemilik toko", "Shop owner");
  const people = [{ id: "owner", name: names.get("owner") ?? t("Pemilik", "Owner"), title: ownerLabel }, ...active.map((m) => ({ id: m.id, name: m.name, title: m.title }))];

  const byOrder = (id: string) => tasks.filter((x) => x.order_id === id);
  /** jumlah yang belum dipegang siapa pun selain "pesanan masuk" di pemilik */
  const poolOf = (id: string) => byOrder(id).filter(isPool).reduce((s, x) => s + x.quantity, 0);
  const leftOf = (o: Ord) => Math.max(0, o.quantity - o.assigned + poolOf(o.id));
  const visibleOrders = orders.filter((o) => {
    const left = leftOf(o);
    if (orderFilter === "perlu" && left <= 0) return false;
    if (orderFilter === "penuh" && left > 0) return false;
    if (who !== "semua" && !byOrder(o.id).some((x) => x.assignee_id === who)) return false;
    return !term.trim() || `${o.title} ${o.customer_name}`.toLowerCase().includes(term.trim().toLowerCase());
  });

  const remove = async (task: TaskRow) => {
    if (!(await ask(t(`Hapus tugas ${names.get(task.assignee_id) ?? ""} untuk "${task.order_title}" (${task.quantity} pcs)? Jumlahnya kembali ke pemilik.`, `Delete ${names.get(task.assignee_id) ?? ""}'s task for "${task.order_title}" (${task.quantity} pcs)? The quantity goes back to the owner.`), t("Ya, hapus", "Yes, delete")))) return;
    const r = await deleteTask(task.id);
    if (!r.ok) return toast(r.error, "bad");
    toast(t("Tugas dihapus", "Task deleted"));
    router.refresh();
  };
  const blank = (o: Ord): Draft => ({ orderId: o.id, assigneeId: active[0]?.id ?? "owner", quantity: String(leftOf(o)), dueDate: o.due_date ?? "", dueTime: "", note: "" });
  const edit = (task: TaskRow, move?: boolean): Draft => ({
    id: task.id,
    orderId: task.order_id,
    assigneeId: move ? (people.find((p) => p.id !== task.assignee_id)?.id ?? task.assignee_id) : task.assignee_id,
    quantity: String(task.quantity),
    dueDate: task.due_date ?? "",
    dueTime: task.due_time ?? "",
    note: task.note,
    move,
  });

  return (
    <>
      <HowTo
        id="kelola-tugas"
        title={t("Cara pakai fitur ini", "How to use this")}
        steps={[
          <>{t("Pesanan baru otomatis jadi tugas ", "New orders automatically become tasks for the ")}<b>{t("pemilik", "owner")}</b>{t(" (tanda ", " (marked ")}<b>{t("Pesanan masuk", "New order")}</b>{t("). Tekan ", "). Press ")}<b>{t("Bagi tugas", "Assign")}</b>{t(" untuk memberikannya ke anggota tim; jumlahnya diambil dari bagian pemilik.", " to give it to a team member; the quantity is taken from the owner's part.")}</>,
          <>{t("Tentukan ", "Choose ")}<b>{t("siapa", "who")}</b>, <b>{t("berapa pcs", "how many pcs")}</b>{t(", serta ", ", and the ")}<b>{t("tanggal & jam tenggat", "due date & time")}</b>{t(". Orang itu langsung mendapat notifikasi.", ". That person gets a notification right away.")}</>,
          <>{t("Pakai ", "Use ")}<b>{t("Alihkan", "Reassign")}</b>{t(" untuk memindahkan tugas ke orang lain atau kembali ke pemilik. Tugas hilang dari daftar orang lama dan muncul di daftar orang baru.", " to move a task to someone else or back to the owner. It leaves the old person's list and appears in the new one.")}</>,
        ]}
      />
      <Segmented
        label={t("Kelola", "Manage")}
        className="mb-5"
        value={sub}
        onChange={setSub}
        options={[
          { value: "bagi", label: <><Split size={15} /> {t("Bagi pesanan", "Assign orders")}</> },
          { value: "rekap", label: <><BarChart3 size={15} /> {t("Rekap per orang", "Summary per person")}</> },
        ]}
      />

      {sub === "bagi" ? (
        <>
          {members.length === 0 && (
            <div className="card mb-5 flex flex-wrap items-center gap-3 p-4">
              <p className="min-w-0 flex-[1_1_16rem] text-[0.93rem] text-ink-2">{t("Belum ada anggota tim. Semua pesanan tetap menjadi tugasmu. Tambahkan karyawan untuk mulai membagi pekerjaan.", "No team members yet. All orders stay as your tasks. Add staff to start sharing the work.")}</p>
              {isOwner && (
                <Link href="/studio/pengguna" className="btn btn-primary btn-sm">
                  <UserPlus size={16} /> {t("Tambah anggota tim", "Add a team member")}
                </Link>
              )}
            </div>
          )}
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Segmented
              label={t("Saring pesanan", "Filter orders")}
              size="sm"
              value={orderFilter}
              onChange={setOrderFilter}
              options={[
                { value: "perlu", label: t("Belum dibagi semua", "Not fully assigned") },
                { value: "penuh", label: t("Sudah dibagi semua", "Fully assigned") },
                { value: "semua", label: t("Semua", "All") },
              ]}
            />
            <select className="input !min-h-[40px] !w-auto py-1.5 text-[0.92rem]" value={who} onChange={(e) => setWho(e.target.value)} aria-label={t("Saring orang", "Filter by person")}>
              <option value="semua">{t("Semua orang", "Everyone")}</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <label className="relative ml-auto w-full @2xl:w-[240px]">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
              <input className="input !min-h-[40px] py-1.5 pl-9" placeholder={t("Cari pesanan / pembeli…", "Search orders / buyers…")} value={term} onChange={(e) => setTerm(e.target.value)} aria-label={t("Cari pesanan", "Search orders")} />
            </label>
          </div>
          {orders.length === 0 ? (
            <Empty title={t("Tidak ada pesanan aktif", "No active orders")} desc={t("Pesanan yang belum selesai akan muncul di sini untuk dibagi ke tim.", "Unfinished orders show up here so you can assign them.")} />
          ) : visibleOrders.length === 0 ? (
            <p className="card p-8 text-center text-ink-2">{t("Tidak ada pesanan yang cocok dengan saringan.", "No orders match the filter.")}</p>
          ) : (
            <div className="grid gap-4">
              {visibleOrders.map((o) => {
                const left = leftOf(o);
                const pool = poolOf(o.id);
                const ts = byOrder(o.id);
                const doneQty = ts.filter((x) => x.status === "selesai").reduce((s, x) => s + x.quantity, 0);
                const working = Math.max(0, o.assigned - pool - doneQty);
                const unheld = Math.max(0, o.quantity - o.assigned);
                const due = dueInfo(o.due_date, null, t);
                return (
                  <article key={o.id} className="card p-5" data-order-card>
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-[1_1_14rem]">
                        <h3 className="text-[1.08rem] font-semibold [overflow-wrap:anywhere]">{o.title}</h3>
                        <p className="mt-0.5 text-[0.9rem] text-ink-2 [overflow-wrap:anywhere]">
                          {o.customer_name}
                          {o.customer_contact && ` · ${o.customer_contact}`} · {o.quantity} pcs
                          {money && o.price_total > 0 && ` · ${rupiah(o.price_total)}`}
                        </p>
                      </div>
                      {due && <Badge tone={due.tone}><CalendarClock size={14} />{due.text}</Badge>}
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={left <= 0}
                        title={left <= 0 ? t("Semua jumlah sudah dipegang tim", "All of it is already assigned") : undefined}
                        onClick={() => setDraft(blank(o))}
                      >
                        <Plus size={15} /> {t("Bagi tugas", "Assign")}
                      </button>
                    </div>
                    <div className="mt-4">
                      <div className="flex h-3 overflow-hidden rounded-full bg-paper-2" aria-hidden>
                        <div className="h-full bg-teal" style={{ width: `${(doneQty / o.quantity) * 100}%` }} />
                        <div className="h-full bg-iris/50" style={{ width: `${(working / o.quantity) * 100}%` }} />
                        <div className="h-full bg-marigold/45" style={{ width: `${((pool + unheld) / o.quantity) * 100}%` }} />
                      </div>
                      <p className="mt-1.5 flex flex-wrap gap-x-4 text-[0.84rem] text-ink-2">
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teal" />{t("Selesai", "Done")} {doneQty}</span>
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-iris/50" />{t("Dipegang tim", "With the team")} {working}</span>
                        <span className={cx("flex items-center gap-1.5", left > 0 && "font-semibold text-berry")}><span className="h-2.5 w-2.5 rounded-full bg-marigold/45" />{t("Belum dibagi (di pemilik)", "Not assigned (with owner)")} {left}</span>
                      </p>
                    </div>
                    {ts.length > 0 && (
                      <ul className="mt-4 grid gap-2">
                        {ts.map((task) => {
                          const d = dueInfo(task.due_date, task.due_time, t);
                          return (
                            <li key={task.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[14px] border border-line px-3.5 py-2.5" data-task-row>
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-iris-soft text-[0.85rem] font-bold text-iris-deep">
                                {(names.get(task.assignee_id) ?? "?").slice(0, 1)}
                              </span>
                              <span className="min-w-0 flex-1">
                                <b>{names.get(task.assignee_id) ?? t("Anggota dihapus", "Removed member")}</b> <span className="text-ink-2">· {task.quantity} pcs</span>
                                {isPool(task) && <span className="ml-1.5 text-[0.8rem] font-semibold text-marigold-deep">{t("pesanan masuk", "new order")}</span>}
                                {task.note && <span className="block truncate text-[0.84rem] text-ink-3">{task.note}</span>}
                              </span>
                              <Badge tone={STATUS[task.status].tone}>{t.p(STATUS[task.status].label)}</Badge>
                              {task.status !== "selesai" && d && <span className="text-[0.84rem] text-ink-3">{d.text}</span>}
                              {task.proof_image_id && (
                                <a href={`/api/img/${task.proof_image_id}`} target="_blank" rel="noreferrer" title={t("Lihat foto bukti", "View proof photo")}>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={`/api/img/${task.proof_image_id}`} alt={t("Foto bukti", "Proof photo")} className="h-9 w-9 rounded-[8px] object-cover ring-1 ring-line" />
                                </a>
                              )}
                              <span className="flex gap-1">
                                {task.status !== "selesai" && people.length > 1 && (
                                  <button className="btn btn-xs btn-soft" onClick={() => setDraft(edit(task, true))} data-reassign>
                                    <ArrowRightLeft size={13} /> {t("Alihkan", "Reassign")}
                                  </button>
                                )}
                                <button className="btn btn-xs btn-icon btn-ghost" aria-label={t("Ubah tugas", "Edit task")} title={t("Ubah", "Edit")} onClick={() => setDraft(edit(task))}>
                                  <Pencil size={14} />
                                </button>
                                {!isPool(task) && (
                                  <button className="btn btn-xs btn-icon text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={t("Hapus tugas", "Delete task")} title={t("Hapus", "Delete")} onClick={() => remove(task)}>
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </span>
                            </li>
                          );
                        })}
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

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.move ? t("Alihkan tugas", "Reassign task") : draft?.id ? t("Ubah tugas", "Edit task") : t("Bagi tugas", "Assign task")}
        desc={draft ? orders.find((o) => o.id === draft.orderId)?.title : undefined}
      >
        {draft && (
          <TaskForm
            key={(draft.id ?? draft.orderId) + (draft.move ? "m" : "")}
            draft={draft}
            max={(() => {
              const o = orders.find((x) => x.id === draft.orderId);
              if (!o) return 0;
              const cur = draft.id ? tasks.find((x) => x.id === draft.id) : undefined;
              // sisa = jumlah pesanan - tugas orang lain (bagian "pesanan masuk" pemilik boleh diambil)
              const others = byOrder(o.id).filter((x) => x.id !== cur?.id && !(isPool(x) && x.id !== cur?.id));
              return Math.max(0, o.quantity - others.reduce((s, x) => s + x.quantity, 0));
            })()}
            people={people}
            onDone={() => {
              const d = draft;
              setDraft(null);
              toast(d.move ? t("Tugas dialihkan", "Task reassigned") : d.id ? t("Tugas diperbarui", "Task updated") : t("Tugas dibagikan", "Task assigned"));
              router.refresh();
            }}
          />
        )}
      </Modal>
      {confirmNode}
    </>
  );
}

function TaskForm({ draft, max, people, onDone }: { draft: Draft; max: number; people: { id: string; name: string; title: string }[]; onDone: () => void }) {
  const t = useT();
  const [d, setD] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async () => {
    setBusy(true);
    const r = await saveTask({ id: d.id, orderId: d.orderId, assigneeId: d.assigneeId, quantity: Number(d.quantity), dueDate: d.dueDate || null, dueTime: d.dueTime || null, note: d.note });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone();
  };
  return (
    <div className="grid gap-5">
      <div>
        <span id="task-who" className="field-label">
          {draft.move ? t("Alihkan ke", "Move to") : t("Dikerjakan oleh", "Done by")}
          <span className="ml-0.5 text-berry">*</span>
        </span>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-labelledby="task-who">
          {people.map((p) => (
            <button
              type="button"
              role="radio"
              aria-checked={d.assigneeId === p.id}
              key={p.id}
              onClick={() => setD({ ...d, assigneeId: p.id })}
              className={cx("flex min-h-[52px] items-center gap-3 rounded-[14px] border px-3 text-left transition-colors", d.assigneeId === p.id ? "border-iris bg-iris-soft/60" : "border-line hover:border-iris/40")}
            >
              <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.85rem] font-bold", d.assigneeId === p.id ? "bg-iris text-white" : "bg-paper-2 text-ink-2")}>{p.name.slice(0, 1)}</span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{p.name}</span>
                {p.title && <span className="block truncate text-[0.8rem] text-ink-3">{p.title}</span>}
              </span>
            </button>
          ))}
        </div>
        {draft.move && <p className="mt-2 text-[0.86rem] text-ink-3">{t("Tugas pindah dari daftar orang lama ke orang baru dan mulai lagi dari tahap “Belum mulai”.", "The task moves from the old person's list to the new one and restarts at “Not started”.")}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-[1fr_1fr_0.8fr]">
        <Field label={t("Jumlah (pcs)", "Quantity (pcs)")} required hint={t(`Maksimal ${max} pcs.`, `Up to ${max} pcs.`)}>
          <input className="input tabular" inputMode="numeric" value={d.quantity} onChange={(e) => setD({ ...d, quantity: e.target.value.replace(/[^0-9]/g, "") })} />
        </Field>
        <Field label={t("Tanggal tenggat", "Due date")} hint={t("Bawaan: tenggat pesanan.", "Default: the order's due date.")}>
          <input type="date" className="input" value={d.dueDate} onChange={(e) => setD({ ...d, dueDate: e.target.value })} />
        </Field>
        <Field label={t("Jam", "Time")} hint={t("Kosong = akhir hari.", "Empty = end of day.")}>
          <input type="time" className="input" value={d.dueTime} onChange={(e) => setD({ ...d, dueTime: e.target.value })} aria-label={t("Jam tenggat", "Due time")} data-due-time />
        </Field>
      </div>
      <Field label={t("Catatan untuk yang mengerjakan", "Note for the person doing it")} hint={t("Mis. warna, ukuran, atau bagian yang dikerjakan.", "E.g. colour, size, or which part to make.")}>
        <textarea className="input" rows={3} value={d.note} maxLength={400} onChange={(e) => setD({ ...d, note: e.target.value })} placeholder={t("Kerjakan bagian kelopak dulu, warna salem.", "Start with the petals, salmon colour.")} />
      </Field>
      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy || !d.quantity || Number(d.quantity) < 1 || Number(d.quantity) > max} onClick={submit}>
          {busy ? <YarnLoader /> : draft.move ? t("Alihkan tugas", "Reassign task") : t("Simpan tugas", "Save task")}
        </button>
      </div>
    </div>
  );
}

/* ---------- Rekap per orang ---------- */

function Recap({ tasks, people, money }: { tasks: TaskRow[]; people: { id: string; name: string; title: string }[]; money: boolean }) {
  const t = useT();
  const [who, setWho] = useState(people.find((p) => p.id !== "owner")?.id ?? "owner");
  const [period, setPeriod] = useState<"30" | "90" | "semua">("30");
  const cutoff = period === "semua" ? 0 : Date.now() - Number(period) * 86_400_000;
  const all = tasks.filter((x) => x.assignee_id === who);
  const done = all.filter((x) => x.status === "selesai" && (!cutoff || (x.done_at && Date.parse(x.done_at) >= cutoff)));
  const activeCount = all.filter((x) => x.status !== "selesai").length;
  const pcs = done.reduce((s, x) => s + x.quantity, 0);
  const value = done.reduce((s, x) => s + share(x), 0);
  const deadline = (x: TaskRow) => (x.due_date ? `${x.due_date}T${x.due_time ?? "23:59"}` : null);
  const late = (x: TaskRow) => {
    const dl = deadline(x);
    return !!(dl && x.done_at && x.done_at.slice(0, 16) > dl);
  };
  const onTime = done.filter((x) => !late(x)).length;
  const person = people.find((p) => p.id === who);

  return (
    <div className="grid gap-5 @4xl:grid-cols-[260px_1fr]">
      <aside className="card h-fit p-2">
        <p className="px-3 pt-2 pb-1 text-[0.8rem] font-semibold tracking-[0.12em] text-ink-3 uppercase">{t("Pilih orang", "Choose a person")}</p>
        <ul className="grid gap-1">
          {people.map((p) => {
            const n = tasks.filter((x) => x.assignee_id === p.id && x.status === "selesai").length;
            return (
              <li key={p.id}>
                <button onClick={() => setWho(p.id)} className={cx("flex min-h-[50px] w-full items-center gap-3 rounded-[12px] px-3 text-left transition-colors", who === p.id ? "bg-iris text-white" : "hover:bg-paper-2")}>
                  <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full text-[0.85rem] font-bold", who === p.id ? "bg-white/25" : "bg-iris-soft text-iris-deep")}>{p.name.slice(0, 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className={cx("block truncate text-[0.8rem]", who === p.id ? "text-white/75" : "text-ink-3")}>{p.title || t("Tim", "Team")}</span>
                  </span>
                  <span className={cx("rounded-full px-2 text-[0.78rem] font-bold", who === p.id ? "bg-white/25" : "bg-paper-2 text-ink-2")}>{n}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>
      <section className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[1.2rem] font-semibold">{t("Hasil kerja", "Work by")} {person?.name}</h2>
          <Segmented
            label={t("Periode", "Period")}
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: "30", label: t("30 hari", "30 days") },
              { value: "90", label: t("3 bulan", "3 months") },
              { value: "semua", label: t("Semua", "All") },
            ]}
          />
        </div>
        <div className="grid gap-3 @2xl:grid-cols-2 @6xl:grid-cols-4">
          <Stat label={t("Tugas selesai", "Tasks done")} value={done.length} tone="teal" icon={<Trophy size={18} />} />
          <Stat label={t("Jumlah dibuat", "Pieces made")} value={`${pcs} pcs`} tone="iris" icon={<Package size={18} />} />
          {money && <Stat label={t("Nilai pekerjaan", "Work value")} value={rupiah(value)} tone="marigold" icon={<Wallet size={18} />} hint={t("Harga pesanan × bagiannya", "Order price × their share")} />}
          <Stat label={t("Tepat waktu", "On time")} value={done.length ? `${Math.round((onTime / done.length) * 100)}%` : "—"} tone="sky" icon={<CalendarClock size={18} />} hint={t(`${activeCount} tugas masih berjalan`, `${activeCount} task(s) still open`)} />
        </div>
        {done.length === 0 ? (
          <p className="card mt-4 p-8 text-center text-ink-2">{t(`Belum ada tugas yang diselesaikan ${person?.name ?? ""} pada periode ini.`, `${person?.name ?? ""} hasn't finished any tasks in this period.`)}</p>
        ) : (
          <div className="card mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[0.93rem]">
              <thead className="bg-paper-2/70 text-ink-2">
                <tr>
                  <th className="px-4 py-3 font-semibold">{t("Pesanan", "Order")}</th>
                  <th className="px-4 py-3 font-semibold">{t("Pembeli", "Buyer")}</th>
                  <th className="px-4 py-3 text-right font-semibold">{t("Jumlah", "Qty")}</th>
                  {money && <th className="px-4 py-3 text-right font-semibold">{t("Nilai", "Value")}</th>}
                  <th className="px-4 py-3 font-semibold">{t("Selesai", "Finished")}</th>
                </tr>
              </thead>
              <tbody>
                {done.map((x) => (
                  <tr key={x.id} className="border-t border-line">
                    <td className="px-4 py-3 font-medium">{x.order_title}</td>
                    <td className="px-4 py-3 text-ink-2">{x.customer_name}</td>
                    <td className="px-4 py-3 text-right tabular">
                      {x.quantity}/{x.order_qty} pcs
                    </td>
                    {money && <td className="px-4 py-3 text-right font-semibold tabular">{rupiah(share(x))}</td>}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {tanggal(x.done_at, t.lang)} {late(x) ? <Badge tone="warn">{t("terlambat", "late")}</Badge> : <Badge tone="teal">{t("tepat waktu", "on time")}</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
