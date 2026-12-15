"use client";
import { useT } from "@/components/common/Lang";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  MessageSquareText,
  Sparkles,
  Leaf,
  ArrowRight,
  MessageCircle,
  Trash2,
  CalendarClock,
  AlertTriangle,
  Globe,
  PenLine,
  Search,
  Users,
  Check,
  Undo2,
  Pencil,
} from "lucide-react";
import type { Order, OrderStatus, RecipeRow } from "@/lib/types";
import { rupiah, tanggal, hours, waLink, isoDate } from "@/lib/format";
import { finishDate } from "@/lib/capacity";
import { parseOrderText } from "@/lib/parse";
import { saveOrder, setOrderStatus, setOrderPaid, deleteOrder } from "@/lib/actions/studio";
import { aiReadOrderChat } from "@/lib/actions/ai";
import { PageHeader, Modal, Field, Badge, AiSource, YarnLoader, useToast, cx, HowTo, Empty, useConfirm, Segmented, NumInput } from "@/components/ui";
import { useAccess } from "../access";

export const STAGES: { key: OrderStatus; label: string; short: string; color: string; next?: string }[] = [
  { key: "baru", label: "Baru masuk", short: "Baru", color: "#D9534F", next: "Mulai dikerjakan" },
  { key: "dikerjakan", label: "Sedang dikerjakan", short: "Dikerjakan", color: "#E09A2D", next: "Tandai siap kirim" },
  { key: "siap", label: "Siap kirim", short: "Siap", color: "#1E7C74", next: "Tandai selesai" },
  { key: "selesai", label: "Selesai", short: "Selesai", color: "#23794A" },
];

type Cap = { hoursPerDay: number; daysPerWeek: number; weekly: number };
type Prod = { id: string; name: string; price: number; hours: number; stock?: number; mto?: boolean };
export type StockMat = { id: string; name: string; color: string; unit: string; qty: number };
type Need = { mat: StockMat; need: number; short: number };

const findProduct = (o: { product_id?: string | null; title?: string }, products: Prod[]) =>
  products.find((p) => p.id === o.product_id) ?? products.find((p) => p.name.toLowerCase() === (o.title ?? "").trim().toLowerCase());

/** Berapa buah diambil dari stok produk jadi (produk ready stock), sisanya harus dibuat. */
function fromReady(o: Order, p: Prod | undefined) {
  if (!p || p.mto !== false) return 0;
  return Math.max(0, Math.min(Number(p.stock) || 0, o.quantity));
}

/** Kebutuhan bahan satu pesanan (resep × jumlah yang harus dibuat) dibandingkan stok sekarang. */
function orderNeeds(o: Order, products: Prod[], recipes: RecipeRow[], mats: StockMat[]): Need[] {
  const p = findProduct(o, products);
  if (!p) return [];
  const toMake = o.quantity - fromReady(o, p);
  if (toMake <= 0) return [];
  return recipes
    .filter((r) => r.product_id === p.id)
    .flatMap((r) => {
      const mat = mats.find((m) => m.id === r.material_id);
      if (!mat) return [];
      const need = Math.round(r.qty * toMake * 1000) / 1000;
      return [{ mat, need, short: Math.max(0, Math.round((need - mat.qty) * 1000) / 1000) }];
    });
}
type Tab = "aktif" | OrderStatus | "semua";

/** Cocokkan barang dari chat ke produk: nama persis dulu, lalu yang paling banyak kata sama (minimal 2 kata sama, atau nama produk 1 kata). */
function matchProduct(text: string, products: Prod[]) {
  const t = text.toLowerCase();
  const exact = products.find((p) => t.includes(p.name.toLowerCase()));
  if (exact) return exact;
  const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  const tw = new Set(words(t));
  let best: Prod | undefined;
  let score = 0;
  for (const p of products) {
    const pw = words(p.name);
    const hit = pw.filter((w) => tw.has(w)).length;
    const s = hit / Math.max(1, pw.length);
    if ((hit >= 2 || (hit === 1 && pw.length === 1)) && s > score) {
      best = p;
      score = s;
    }
  }
  return best;
}

export function OrdersView({
  orders,
  finish,
  capacity,
  products,
  materials = [],
  recipes = [],
}: {
  orders: Order[];
  finish: Record<string, { finish: string; late: boolean }>;
  capacity: Cap;
  products: Prod[];
  materials?: StockMat[];
  recipes?: RecipeRow[];
}) {
  const { can } = useAccess();
  const canEdit = can("pesanan.kelola");
  const canMoney = can("pesanan.bayar");
  const [items, setItems] = useState(orders);
  useEffect(() => setItems(orders), [orders]);
  const [tab, setTab] = useState<Tab>("aktif");
  const [term, setTerm] = useState("");
  const [form, setForm] = useState<Partial<Order> | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();

  const activeHours = useMemo(
    () => items.filter((o) => o.status === "baru" || o.status === "dikerjakan").reduce((s, o) => s + Number(o.est_hours), 0),
    [items]
  );
  const loadPct = Math.round((activeHours / Math.max(1, capacity.weekly)) * 100);
  const count = (t: Tab) => items.filter((o) => (t === "semua" ? true : t === "aktif" ? o.status !== "selesai" : o.status === t)).length;

  const shown = items
    .filter((o) => (tab === "semua" ? true : tab === "aktif" ? o.status !== "selesai" : o.status === tab))
    .filter((o) => {
      const t = term.trim().toLowerCase();
      return !t || `${o.title} ${o.customer_name} ${o.details}`.toLowerCase().includes(t);
    })
    .sort((a, b) => {
      const sa = STAGES.findIndex((s) => s.key === a.status);
      const sb = STAGES.findIndex((s) => s.key === b.status);
      if (tab === "semua" || tab === "aktif") if (sa !== sb) return sa - sb;
      return (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999");
    });

  const [askMove, moveConfirm] = useConfirm();
  const move = async (o: Order, status: OrderStatus) => {
    if (status === "selesai" && !o.stock_used) {
      const short = orderNeeds(o, products, recipes, materials).filter((n) => n.short > 0);
      if (
        short.length &&
        !(await askMove(
          `Persediaan belum cukup (${short.map((n) => `${n.mat.name}${n.mat.color ? " " + n.mat.color : ""} kurang ${n.short} ${n.mat.unit}`).join(", ")}). Tetap tandai selesai? Stok bahan itu akan menjadi 0.`,
          "Tetap selesai"
        ))
      )
        return;
    }
    setItems((x) => x.map((y) => (y.id === o.id ? { ...y, status } : y)));
    start(async () => {
      const r = await setOrderStatus(o.id, status);
      if (!r.ok) toast(r.error, "bad");
      else toast(`“${o.title}” → ${STAGES.find((c) => c.key === status)!.label}`);
      router.refresh();
    });
  };

  const pay = (o: Order, paid: boolean) => {
    setItems((x) => x.map((y) => (y.id === o.id ? { ...y, paid } : y)));
    start(async () => {
      const r = await setOrderPaid(o.id, paid);
      if (!r.ok) toast(r.error, "bad");
      else toast(paid ? "Tercatat lunas dan masuk ke Keuangan" : "Tanda lunas dibatalkan");
      router.refresh();
    });
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Papan gabus"
        title="Pesanan"
        accent="#D9534F"
        desc="Semua pesanan di satu tempat. Pesanan dari website tokomu masuk otomatis ke tahap Baru."
        action={
          canEdit && (
            <>
              <button className="btn btn-ghost" onClick={() => setChatOpen(true)}>
                <MessageSquareText size={18} /> Tempel chat
              </button>
              <button className="btn btn-primary" onClick={() => setForm({})}>
                <Plus size={19} /> Pesanan baru
              </button>
            </>
          )
        }
      />

      <HowTo
        id="pesanan"
        steps={[
          <>Tekan <b>Pesanan baru</b>, atau <b>Tempel chat</b> pembeli dan biarkan AI mengisi formulirnya.</>,
          <>Setiap pesanan punya 4 tahap. Tekan tombol <b>Mulai dikerjakan</b>, <b>Tandai siap kirim</b>, lalu <b>Tandai selesai</b> saat pekerjaan maju.</>,
          <>Centang <b>Lunas</b> saat pembeli sudah bayar. Uangnya otomatis tercatat di Keuangan.</>,
        ]}
      />

      {/* Penjaga kapasitas */}
      <section className={cx("card mb-6 grid gap-4 p-4 sm:p-5 @3xl:grid-cols-[auto_1fr_auto] @3xl:items-center", loadPct > 200 ? "bg-bad-soft/60" : loadPct > 100 ? "bg-warn-soft/60" : "")}>
        <div className="flex items-center gap-3">
          <span className={cx("grid h-10 w-10 place-items-center rounded-[12px]", loadPct > 100 ? "bg-warn-soft text-warn" : "bg-teal-soft text-teal")}>
            <CalendarClock size={20} />
          </span>
          <div>
            <p className="font-semibold leading-tight">Penjaga kapasitas</p>
            <p className="text-[0.88rem] text-ink-2">{capacity.hoursPerDay} jam/hari · {capacity.daysPerWeek} hari/minggu</p>
          </div>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap justify-between gap-x-3 text-[0.9rem] font-semibold">
            <span>Antrian kerja {hours(activeHours)}</span>
            <span className={loadPct > 200 ? "text-bad" : "text-ink-2"}>
              ≈ {(activeHours / Math.max(1, capacity.weekly)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} minggu
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-paper-2">
            <div className={cx("h-full rounded-full transition-all duration-700", loadPct > 200 ? "bg-bad" : loadPct > 100 ? "bg-warn" : "bg-teal")} style={{ width: `${Math.min(100, loadPct)}%` }} />
          </div>
        </div>
        <p className="text-[0.9rem] text-ink-2">
          Pesanan baru paling cepat selesai <b className="text-ink">{tanggal(isoDate(finishDate(activeHours + 1, capacity.hoursPerDay, capacity.daysPerWeek)))}</b>
        </p>
      </section>

      {/* Tab tahap + cari */}
      <div className="mb-4 flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
        <Segmented
          label="Tahap pesanan"
          value={tab}
          onChange={setTab}
          options={[
            { value: "aktif", label: <>Belum selesai <Count n={count("aktif")} /></> },
            ...STAGES.map((s) => ({
              value: s.key as Tab,
              label: (
                <>
                  <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                  {s.short} <Count n={count(s.key)} />
                </>
              ),
            })),
            { value: "semua", label: <>Semua <Count n={count("semua")} /></> },
          ]}
        />
        <label className="relative block @3xl:w-[280px]">
          <Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
          <input className="input min-h-[44px] pl-10" placeholder="Cari pesanan atau pemesan" value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
      </div>

      {shown.length === 0 ? (
        <Empty
          title={term ? "Tidak ada yang cocok" : "Belum ada pesanan di sini"}
          desc={term ? "Coba kata lain atau pilih tab Semua." : "Pesanan dari website, chat, atau catatan manual akan muncul di sini."}
          action={canEdit && !term ? <button className="btn btn-primary" onClick={() => setForm({})}><Plus size={18} /> Pesanan baru</button> : undefined}
        />
      ) : (
        <ul className="grid gap-3">
          {shown.map((o) => (
            <OrderRow
              key={o.id}
              o={o}
              plan={finish[o.id]}
              canEdit={canEdit}
              canMoney={canMoney}
              needs={orderNeeds(o, products, recipes, materials)}
              ready={fromReady(o, findProduct(o, products))}
              materials={materials}
              onMove={(s) => move(o, s)}
              onEdit={() => setForm(o)}
              onPaid={(p) => pay(o, p)}
              group={o.group_id ? items.filter((x) => x.group_id === o.group_id).length : 0}
            />
          ))}
        </ul>
      )}

      <OrderForm
        initial={form}
        capacity={capacity}
        activeHours={activeHours}
        products={products}
        canMoney={canMoney}
        canDelete={can("pesanan.hapus")}
        onClose={() => setForm(null)}
        onSaved={(msg) => {
          setForm(null);
          toast(msg);
          router.refresh();
        }}
      />
      {moveConfirm}
      <ChatModal
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onParsed={(p) => {
          setChatOpen(false);
          const prod = matchProduct(p.title, products);
          setForm({
            customer_name: p.customer_name,
            title: prod ? prod.name : p.title,
            product_id: prod?.id ?? null,
            quantity: p.quantity,
            due_date: p.due_date,
            details: [p.colors && `Warna: ${p.colors}.`, p.details].filter(Boolean).join(" "),
            est_hours: prod ? prod.hours * p.quantity : undefined,
            price_total: prod ? prod.price * p.quantity : undefined,
            source: "chat",
          });
        }}
      />
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="rounded-full bg-black/10 px-1.5 text-[0.75rem] tabular">{n}</span>;
}

function OrderRow({
  o,
  plan,
  canEdit,
  canMoney,
  needs,
  ready,
  materials,
  onMove,
  onEdit,
  onPaid,
  group = 0,
}: {
  group?: number;
  o: Order;
  plan?: { finish: string; late: boolean };
  canEdit: boolean;
  canMoney: boolean;
  needs: Need[];
  ready: number;
  materials: StockMat[];
  onMove: (s: OrderStatus) => void;
  onEdit: () => void;
  onPaid: (v: boolean) => void;
}) {
  const t = useT();
  const si = STAGES.findIndex((s) => s.key === o.status);
  const stage = STAGES[si];
  const next = STAGES[si + 1];
  const prev = STAGES[si - 1];
  const phone = /^[0-9+\s-]{8,}/.test(o.customer_contact) ? o.customer_contact : "";
  const overdue = o.due_date && o.status !== "selesai" && o.due_date < isoDate(new Date());
  return (
    <li className="card card-hover relative overflow-hidden">
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: stage.color }} />
      <div className="grid gap-4 p-4 pl-5 sm:p-5 sm:pl-6 @4xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto] @4xl:items-center">
        {/* judul & pemesan */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge className="!px-2" tone="plain">
              <span className="h-2 w-2 rounded-full" style={{ background: stage.color }} />
              {stage.label}
            </Badge>
            {o.source === "web" && <Badge tone="sky"><Globe size={12} /> Website</Badge>}
            {group > 1 && <Badge tone="marigold" className="!px-2">{t(`1 dari ${group} barang pemesan ini`, `1 of ${group} items from this buyer`)}</Badge>}
            {o.source === "chat" && <Badge tone="teal"><MessageSquareText size={12} /> Chat</Badge>}
            {o.source === "manual" && <Badge tone="plain"><PenLine size={12} /> Manual</Badge>}
          </div>
          <button onClick={onEdit} className="mt-2 block max-w-full text-left">
            <h3 className="truncate text-[1.08rem] font-semibold leading-snug hover:underline">{o.title}</h3>
          </button>
          <p className="mt-0.5 truncate text-[0.92rem] text-ink-2">
            {o.customer_name} · {o.quantity} pcs{o.customer_contact ? ` · ${o.customer_contact}` : ""}
          </p>
          {o.details && <p className="mt-1 line-clamp-1 text-[0.88rem] text-ink-3">{o.details}</p>}
        </div>

        {/* waktu */}
        <div className="flex flex-wrap items-center gap-2 @4xl:flex-col @4xl:items-start @4xl:gap-1">
          {o.due_date ? (
            <Badge tone={overdue ? "bad" : "plain"}>
              {overdue && <AlertTriangle size={12} />}Tenggat {tanggal(o.due_date)}
            </Badge>
          ) : (
            <Badge>Tanpa tenggat</Badge>
          )}
          {plan && (o.status === "baru" || o.status === "dikerjakan") && (
            <span className={cx("text-[0.86rem]", plan.late ? "font-semibold text-bad" : "text-ink-2")}>
              Perkiraan selesai {tanggal(plan.finish)} · {hours(o.est_hours)}
            </span>
          )}
          {(o.assigned ?? 0) > 0 && (
            <Link href="/studio/tugas" className="inline-flex items-center gap-1 text-[0.86rem] font-semibold text-iris hover:underline">
              <Users size={13} /> Tim: {o.assigned}/{o.quantity} pcs dibagi
            </Link>
          )}
        </div>

        {/* uang */}
        <div className="flex items-center gap-3 @4xl:block">
          {canMoney ? (
            <>
              <p className="font-display text-[1.25rem] tabular">{o.price_total ? rupiah(o.price_total) : "Rp —"}</p>
              <label className="mt-0.5 inline-flex cursor-pointer items-center gap-2 text-[0.88rem] font-semibold">
                <input type="checkbox" checked={o.paid} onChange={(e) => onPaid(e.target.checked)} className="h-[18px] w-[18px] accent-[#23794A]" />
                <span className={o.paid ? "text-ok" : "text-ink-2"}>{o.paid ? "Lunas" : "Belum lunas"}</span>
              </label>
            </>
          ) : (
            <span className="text-[0.86rem] text-ink-3">Harga hanya untuk pemilik/admin</span>
          )}
        </div>

        {/* aksi */}
        <div className="flex flex-wrap items-center gap-1.5 @4xl:justify-end">
          {phone && (
            <a href={waLink(phone, `Halo ${o.customer_name}, ini kabar pesanan ${o.title}.`)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm btn-icon text-teal" title="Chat WhatsApp" aria-label="Chat WhatsApp">
              <MessageCircle size={18} />
            </a>
          )}
          {canEdit && (
            <>
              <button onClick={onEdit} className="btn btn-ghost btn-sm btn-icon" title="Ubah" aria-label="Ubah pesanan">
                <Pencil size={16} />
              </button>
              {prev && (
                <button onClick={() => onMove(prev.key)} className="btn btn-ghost btn-sm btn-icon" title={`Kembalikan ke ${prev.label}`} aria-label={`Kembalikan ke ${prev.label}`}>
                  <Undo2 size={16} />
                </button>
              )}
              {next && (
                <button onClick={() => onMove(next.key)} className="btn btn-dark btn-sm">
                  {next.key === "selesai" ? <Check size={16} /> : <ArrowRight size={16} />} {stage.next}
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {/* stok yang dipakai pesanan ini: produk jadi dulu, lalu bahan */}
      {o.stock_used ? (
        <StockUsed o={o} materials={materials} />
      ) : (
        (needs.length > 0 || ready > 0) && (
          <div className="border-t border-line/70 px-4 py-2.5 pl-5 sm:px-5 sm:pl-6">
            <div className="flex flex-wrap items-center gap-1.5">
              {ready > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-[0.8rem] font-semibold text-ok tabular">
                  <Check size={12} /> {ready} dari {o.quantity} pcs ambil dari stok jadi
                </span>
              )}
              {needs.length > 0 && <span className="mr-1 text-[0.8rem] font-semibold text-ink-2">Bahan untuk {o.quantity - ready} pcs:</span>}
              {needs.map((n) => (
                <span
                  key={n.mat.id}
                  className={cx(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.8rem] tabular",
                    n.short > 0 ? "bg-bad-soft font-semibold text-bad" : "bg-teal-soft/70 text-ink-2"
                  )}
                  title={`Butuh ${n.need} ${n.mat.unit}, stok ${n.mat.qty} ${n.mat.unit}`}
                >
                  {n.short > 0 && <AlertTriangle size={12} />}
                  {n.mat.name}
                  {n.mat.color ? ` ${n.mat.color}` : ""} · butuh {n.need} / stok {n.mat.qty} {n.mat.unit}
                </span>
              ))}
            </div>
            {needs.some((n) => n.short > 0) && (
              <p role="alert" className="mt-1.5 text-[0.84rem] font-semibold text-bad">
                Persediaan tidak cukup untuk menyelesaikan pesanan ini:{" "}
                {needs
                  .filter((n) => n.short > 0)
                  .map((n) => `${n.mat.name}${n.mat.color ? " " + n.mat.color : ""} kurang ${n.short} ${n.mat.unit}`)
                  .join(", ")}
                . Kulakan dulu di <Link href="/studio/persediaan" className="underline">Persediaan</Link>.
              </p>
            )}
          </div>
        )
      )}
      {/* langkah tahap */}
      <div className="flex border-t border-line/70 bg-paper/50">
        {STAGES.map((s, i) => (
          <div key={s.key} className="flex-1 px-2 py-1.5 text-center text-[0.75rem] font-semibold" style={{ color: i <= si ? s.color : "#b8b0bf" }}>
            <span className="mx-auto mb-1 block h-1 rounded-full" style={{ background: i <= si ? s.color : "#e6dde3" }} />
            {s.short}
          </div>
        ))}
      </div>
    </li>
  );
}

/** Ringkasan stok yang sudah dipotong saat pesanan ditandai selesai. */
function StockUsed({ o, materials }: { o: Order; materials: StockMat[] }) {
  const log = o.stock_log;
  if (!log) return null;
  const parts = [
    ...(log.p?.n ? [`${log.p.n} pcs dari stok jadi`] : []),
    ...Object.entries(log.m ?? {}).flatMap(([id, n]) => {
      const m = materials.find((x) => x.id === id);
      return m ? [`${m.name}${m.color ? " " + m.color : ""} ${Math.round(Number(n) * 1000) / 1000} ${m.unit}`] : [];
    }),
  ];
  if (!parts.length) return null;
  return (
    <div className="border-t border-line/70 px-4 py-2.5 pl-5 sm:px-5 sm:pl-6">
      <p className="flex items-start gap-1.5 text-[0.84rem] text-ink-3">
        <Check size={14} className="mt-0.5 shrink-0 text-ok" /> <span>Sudah dipotong dari stok: {parts.join(", ")}. Kembalikan tahapnya untuk membatalkan.</span>
      </p>
    </div>
  );
}

function OrderForm({
  initial,
  capacity,
  activeHours,
  products,
  canMoney,
  canDelete,
  onClose,
  onSaved,
}: {
  initial: Partial<Order> | null;
  capacity: Cap;
  activeHours: number;
  products: Prod[];
  canMoney: boolean;
  canDelete: boolean;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [d, setD] = useState<Partial<Order>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [ask, confirmNode] = useConfirm();
  useEffect(() => {
    if (initial) setD({ quantity: 1, est_hours: 2, ...initial });
    setErr("");
  }, [initial]);
  const set = <K extends keyof Order>(k: K, v: Order[K]) => setD((x) => ({ ...x, [k]: v }));
  const isNew = !initial?.id;
  const extra = isNew ? Number(d.est_hours || 0) : 0;
  const fin = finishDate(activeHours + extra, capacity.hoursPerDay, capacity.daysPerWeek);
  const late = d.due_date ? isoDate(fin) > d.due_date : false;

  const prodOf = (x: Partial<Order>) => findProduct(x, products);
  // ketik sendiri: barang custom yang tidak ada di katalog
  const [custom, setCustom] = useState(false);
  useEffect(() => {
    if (initial) setCustom(!!initial.title && !findProduct(initial, products));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);
  const pickProduct = (id: string) => {
    const p = products.find((x) => x.id === id);
    if (!p) return;
    setD((x) => ({
      ...x,
      title: p.name,
      product_id: p.id,
      est_hours: Math.round(p.hours * (x.quantity || 1) * 10) / 10,
      price_total: p.price * (x.quantity || 1),
    }));
  };
  const setQty = (q: number | null) => {
    const p = prodOf(d);
    setD((x) => ({
      ...x,
      quantity: (q ?? undefined) as number,
      ...(p && q ? { est_hours: Math.round(p.hours * q * 10) / 10, price_total: p.price * q } : {}),
    }));
  };

  const submit = async () => {
    setBusy(true);
    setErr("");
    const r = await saveOrder({
      id: initial?.id,
      customer_name: d.customer_name ?? "",
      customer_contact: d.customer_contact ?? "",
      title: d.title ?? "",
      details: d.details ?? "",
      quantity: d.quantity || 1,
      price_total: canMoney ? d.price_total ?? 0 : undefined,
      est_hours: d.est_hours ?? 1,
      product_id: custom ? null : prodOf(d)?.id ?? null,
      due_date: d.due_date ?? null,
      source: d.source === "web" || d.source === "chat" ? d.source : "manual",
    });
    setBusy(false);
    if (!r.ok) setErr(r.error);
    else onSaved(isNew ? "Pesanan baru tersimpan" : "Perubahan pesanan tersimpan");
  };

  return (
    <Modal
      open={!!initial}
      onClose={onClose}
      title={isNew ? "Pesanan baru" : "Ubah pesanan"}
      desc="Kolom bertanda * wajib diisi."
      wide
      footer={
        <>
          {!isNew && canDelete && initial?.id && (
            <button
              className="btn btn-danger btn-sm mr-auto"
              onClick={async () => {
                if (!(await ask(`Pesanan “${initial.title}” dan catatan uangnya akan dihapus permanen.`))) return;
                const r = await deleteOrder(initial.id!);
                if (!r.ok) setErr(r.error);
                else onSaved("Pesanan dihapus");
              }}
            >
              <Trash2 size={16} /> Hapus
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Batal</button>
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={submit}>
            {busy ? <YarnLoader size={18} /> : "Simpan pesanan"}
          </button>
        </>
      }
    >
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
        <Field label="Nama pemesan" required>
          <input className="input" value={d.customer_name ?? ""} onChange={(e) => set("customer_name", e.target.value)} maxLength={80} placeholder="Contoh: Dewi" />
        </Field>
        <Field label="Kontak (WhatsApp / Instagram)" hint="Dipakai untuk tombol chat WhatsApp.">
          <input className="input" value={d.customer_contact ?? ""} onChange={(e) => set("customer_contact", e.target.value)} maxLength={80} placeholder="08xx atau @akun" />
        </Field>
        <Field
          label="Barang yang dipesan"
          required
          className="sm:col-span-2"
          hint={custom ? "Barang custom: harga dan jam kerja diisi sendiri." : "Pilih produk tokomu supaya harga, jam kerja, dan kebutuhan bahan terisi otomatis."}
        >
          <select
            className="input"
            aria-label="Pilih produk"
            value={custom ? "__custom" : prodOf(d)?.id ?? ""}
            onChange={(e) => {
              if (e.target.value === "__custom") {
                setCustom(true);
                setD((x) => ({ ...x, product_id: null, title: prodOf(x) ? "" : x.title }));
              } else {
                setCustom(false);
                pickProduct(e.target.value);
              }
            }}
          >
            <option value="" disabled>Pilih produk…</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {canMoney && p.price ? ` · ${rupiah(p.price)}` : ""}
              </option>
            ))}
            <option value="__custom">✎ Ketik sendiri (barang di luar katalog)</option>
          </select>
          {custom && (
            <input
              className="input mt-2"
              autoFocus
              value={d.title ?? ""}
              onChange={(e) => set("title", e.target.value)}
              maxLength={120}
              placeholder="Contoh: Boneka Beruang warna krem ukuran 40 cm"
              aria-label="Nama barang yang dipesan"
            />
          )}
        </Field>
        <Field label="Jumlah (pcs)">
          <NumInput value={d.quantity ?? null} onChange={setQty} fallback={1} placeholder="1" />
        </Field>
        <Field label="Tenggat dari pembeli" hint="Tanggal pembeli ingin barang diterima.">
          <input className="input" type="date" value={d.due_date ?? ""} onChange={(e) => set("due_date", e.target.value || null)} />
        </Field>
        {canMoney && (
          <Field label="Total harga (Rp)">
            <NumInput value={d.price_total ?? null} onChange={(n) => set("price_total", (n ?? undefined) as number)} placeholder="0" />
          </Field>
        )}
        <Field label="Perkiraan jam kerja (total)" hint="Untuk menghitung kapan pesanan bisa selesai.">
          <NumInput decimal value={d.est_hours ?? null} onChange={(n) => set("est_hours", (n ?? undefined) as number)} placeholder="2" />
        </Field>
        <Field label="Catatan" className="sm:col-span-2">
          <textarea className="input" value={d.details ?? ""} onChange={(e) => set("details", e.target.value)} maxLength={800} placeholder="Warna, ukuran, permintaan khusus…" />
        </Field>
      </div>
      {isNew && (
        <div className={cx("mt-5 rounded-[16px] p-4", late ? "bg-bad-soft" : "bg-teal-soft/70")}>
          <p className="font-semibold">{late ? "Tenggat ini terlalu mepet" : "Tanggal selesai yang jujur"}</p>
          <p className="mt-1 text-[0.95rem] text-ink-2">
            Dengan antrian sekarang ({hours(activeHours)}), pesanan ini paling cepat selesai <b className="text-ink">{tanggal(isoDate(fin))}</b>.
            {late && " Tawarkan tanggal itu ke pembeli, atau bagi pengerjaannya ke tim di Tim & Tugas."}
          </p>
        </div>
      )}
      {err && <p role="alert" className="mt-4 rounded-[12px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      {confirmNode}
    </Modal>
  );
}

function ChatModal({ open, onClose, onParsed }: { open: boolean; onClose: () => void; onParsed: (p: ReturnType<typeof parseOrderText>) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [src, setSrc] = useState<{ source: "ai" | "cache" | "hemat"; note?: string } | null>(null);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ubah chat jadi pesanan"
      desc="Tempel chat pembeli dari WhatsApp atau Instagram. AI membaca nama, barang, jumlah, warna, dan tanggalnya."
      footer={
        <>
          <button className="btn btn-ghost btn-sm" disabled={!text.trim()} onClick={() => onParsed(parseOrderText(text))}>
            <Leaf size={16} /> Isi tanpa AI
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={!text.trim() || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await aiReadOrderChat(text);
                setSrc({ source: r.source, note: r.note });
                onParsed(r.data);
                setText("");
              } catch {
                onParsed(parseOrderText(text));
              }
              setBusy(false);
            }}
          >
            {busy ? <YarnLoader size={18} /> : <><Sparkles size={16} /> Rapikan dengan AI</>}
          </button>
        </>
      }
    >
      <textarea
        className="input"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1200}
        placeholder={"Halo kak, saya Dewi. Mau pesan boneka beruang 2 ya, warna krem sama pink, buat kado tgl 20. Bisa?"}
      />
      <p className="mt-2 text-[0.85rem] text-ink-3">Tips: hapus nomor HP dan alamat sebelum ditempel.</p>
      {src && <div className="mt-3"><AiSource source={src.source} note={src.note} /></div>}
    </Modal>
  );
}
