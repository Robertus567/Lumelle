"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, useDraggable, useDroppable, type DragEndEvent } from "@dnd-kit/core";
import { Plus, MessageSquareText, Sparkles, Leaf, GripVertical, ArrowRight, MessageCircle, Trash2, CalendarClock, AlertTriangle, Users, Globe } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";
import { rupiah, tanggal, hours, waLink, isoDate } from "@/lib/format";
import { finishDate } from "@/lib/capacity";
import { parseOrderText } from "@/lib/parse";
import { saveOrder, setOrderStatus, setOrderPaid, deleteOrder } from "@/lib/actions/studio";
import { aiReadOrderChat } from "@/lib/actions/ai";
import { PageHeader, Modal, Field, Badge, AiSource, YarnLoader, useToast, cx } from "@/components/ui";

const COLS: { key: OrderStatus; label: string; hint: string; dot: string }[] = [
  { key: "baru", label: "Baru masuk", hint: "Cek & konfirmasi ke pembeli", dot: "bg-coral" },
  { key: "dikerjakan", label: "Dirajut", hint: "Sedang dikerjakan", dot: "bg-mustard" },
  { key: "siap", label: "Siap kirim", hint: "Tinggal dikemas", dot: "bg-sea" },
  { key: "selesai", label: "Selesai", hint: "Sudah diterima pembeli", dot: "bg-ok" },
];

type Cap = { hoursPerDay: number; daysPerWeek: number; weekly: number };
type Prod = { name: string; price: number; hours: number };

export function OrdersView({
  orders,
  finish,
  capacity,
  products,
}: {
  orders: Order[];
  finish: Record<string, { finish: string; late: boolean }>;
  capacity: Cap;
  products: Prod[];
}) {
  const [items, setItems] = useState(orders);
  useEffect(() => setItems(orders), [orders]);
  const [form, setForm] = useState<Partial<Order> | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const activeHours = useMemo(
    () => items.filter((o) => o.status === "baru" || o.status === "dikerjakan").reduce((s, o) => s + Number(o.est_hours), 0),
    [items]
  );
  const loadPct = Math.round((activeHours / Math.max(1, capacity.weekly)) * 100);

  const move = (id: string, status: OrderStatus) => {
    const o = items.find((x) => x.id === id);
    if (!o || o.status === status) return;
    setItems((x) => x.map((y) => (y.id === id ? { ...y, status } : y)));
    start(async () => {
      const r = await setOrderStatus(id, status);
      if (!r.ok) toast(r.error, "bad");
      else toast(`Dipindah ke “${COLS.find((c) => c.key === status)!.label}”`);
      router.refresh();
    });
  };

  const onDragEnd = (e: DragEndEvent) => {
    if (e.over) move(String(e.active.id), e.over.id as OrderStatus);
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Papan gabus"
        title="Pesanan"
        desc="Seret kartu ke kolom berikutnya saat pekerjaan maju. Pesanan dari website masuk otomatis ke kolom “Baru masuk”."
        action={
          <>
            <button className="btn btn-ghost" onClick={() => setChatOpen(true)}>
              <MessageSquareText size={18} /> Tempel chat
            </button>
            <button className="btn btn-primary" onClick={() => setForm({})}>
              <Plus size={19} /> Pesanan baru
            </button>
          </>
        }
      />

      {/* Penjaga kapasitas */}
      <section className={cx("card mb-7 flex flex-wrap items-center gap-6 p-5", loadPct > 200 ? "bg-bad-soft/60" : loadPct > 100 ? "bg-warn-soft/50" : "")}>
        <div className="flex items-center gap-3">
          <CalendarClock className={loadPct > 200 ? "text-bad" : "text-sea"} />
          <div>
            <p className="font-semibold">Penjaga kapasitas</p>
            <p className="text-[0.9375rem] text-ink-2">
              {capacity.hoursPerDay} jam/hari · {capacity.daysPerWeek} hari/minggu = {hours(capacity.weekly)} per minggu
            </p>
          </div>
        </div>
        <div className="min-w-[220px] flex-1">
          <div className="flex justify-between text-[0.9375rem] font-semibold">
            <span>Antrian {hours(activeHours)}</span>
            <span className={loadPct > 200 ? "text-bad" : "text-ink-2"}>≈ {(activeHours / Math.max(1, capacity.weekly)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} minggu kerja</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-paper-2">
            <div className={cx("h-full rounded-full transition-all duration-700", loadPct > 200 ? "bg-bad" : loadPct > 100 ? "bg-warn" : "bg-sea")} style={{ width: `${Math.min(100, loadPct)}%` }} />
          </div>
        </div>
        <p className="text-[0.9375rem] text-ink-2">
          Pesanan baru paling cepat selesai <strong className="text-ink">{tanggal(isoDate(finishDate(activeHours + 1, capacity.hoursPerDay, capacity.daysPerWeek)))}</strong>
        </p>
      </section>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-4 @4xl:grid @4xl:grid-cols-4 @4xl:overflow-visible">
          {COLS.map((c) => (
            <Column key={c.key} col={c} count={items.filter((o) => o.status === c.key).length}>
              {items
                .filter((o) => o.status === c.key)
                .map((o) => (
                  <OrderCard
                    key={o.id}
                    o={o}
                    plan={finish[o.id]}
                    onNext={() => {
                      const i = COLS.findIndex((x) => x.key === o.status);
                      if (i < COLS.length - 1) move(o.id, COLS[i + 1].key);
                    }}
                    onEdit={() => setForm(o)}
                    onPaid={(paid) =>
                      start(async () => {
                        setItems((x) => x.map((y) => (y.id === o.id ? { ...y, paid } : y)));
                        await setOrderPaid(o.id, paid);
                        toast(paid ? "Tercatat lunas & masuk Keuangan" : "Status lunas dibatalkan");
                        router.refresh();
                      })
                    }
                  />
                ))}
            </Column>
          ))}
        </div>
      </DndContext>

      <OrderForm
        initial={form}
        capacity={capacity}
        activeHours={activeHours}
        products={products}
        onClose={() => setForm(null)}
        onSaved={() => {
          setForm(null);
          toast("Pesanan tersimpan");
          router.refresh();
        }}
      />
      <ChatModal
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        onParsed={(p) => {
          setChatOpen(false);
          const prod = products.find((x) => p.title.toLowerCase().includes(x.name.toLowerCase().split(" ")[0]));
          setForm({
            customer_name: p.customer_name,
            title: p.title,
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

function Column({ col, count, children }: { col: (typeof COLS)[number]; count: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.key });
  return (
    <section
      ref={setNodeRef}
      aria-label={col.label}
      className={cx(
        "flex min-h-[340px] w-[290px] shrink-0 snap-start flex-col rounded-[22px] border p-3 transition-all duration-300 @4xl:w-auto",
        isOver ? "border-coral bg-coral-soft/40 shadow-[inset_0_0_0_2px_var(--color-coral)]" : "border-line bg-paper-2/55"
      )}
    >
      <header className="mb-3 flex items-center justify-between gap-2 px-2 pt-1">
        <div>
          <p className="flex items-center gap-2 font-semibold"><span className={cx("h-2.5 w-2.5 rounded-full", col.dot)} />{col.label}</p>
          <p className="text-[0.875rem] text-ink-3">{col.hint}</p>
        </div>
        <span className="grid h-8 min-w-8 place-items-center rounded-full bg-card px-2 text-[0.9375rem] font-bold tabular">{count}</span>
      </header>
      <div className="grid gap-3">{children}</div>
    </section>
  );
}

function OrderCard({
  o,
  plan,
  onNext,
  onEdit,
  onPaid,
}: {
  o: Order;
  plan?: { finish: string; late: boolean };
  onNext: () => void;
  onEdit: () => void;
  onPaid: (v: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: o.id });
  const phone = /^[0-9+\s-]{8,}/.test(o.customer_contact) ? o.customer_contact : "";
  const SourceIcon = o.source === "web" ? Globe : o.source === "kolektif" ? Users : o.source === "chat" ? MessageSquareText : null;
  return (
    <article
      ref={setNodeRef}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0) rotate(1.5deg)` } : undefined}
      className={cx(
        "rounded-2xl border border-line bg-card p-4 shadow-[var(--shadow-1)] transition-shadow duration-300 hover:shadow-[var(--shadow-2)]",
        isDragging && "z-50 shadow-[var(--shadow-3)] ring-2 ring-coral"
      )}
    >
      <div className="flex items-start gap-2">
        <button {...listeners} {...attributes} className="-ml-1 mt-0.5 cursor-grab rounded-lg p-1 text-ink-3 hover:bg-paper-2 hover:text-ink active:cursor-grabbing" aria-label={`Seret ${o.title}`}>
          <GripVertical size={18} />
        </button>
        <button onClick={onEdit} className="min-w-0 flex-1 text-left">
          <h3 className="leading-snug font-semibold">{o.title}</h3>
          <p className="mt-0.5 text-[0.9375rem] text-ink-2">
            {o.customer_name} · {o.quantity} pcs
          </p>
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SourceIcon && <Badge tone="sea"><SourceIcon size={13} />{o.source === "web" ? "Website" : o.source === "kolektif" ? "Kolektif" : "Chat"}</Badge>}
        {plan?.late && <Badge tone="bad"><AlertTriangle size={13} />Telat</Badge>}
        {o.due_date && <Badge>Tenggat {tanggal(o.due_date)}</Badge>}
      </div>
      {plan && (o.status === "baru" || o.status === "dikerjakan") && (
        <p className="mt-2.5 text-[0.9rem] text-ink-2">Perkiraan selesai: <strong className="text-ink">{tanggal(plan.finish)}</strong> · {hours(o.est_hours)}</p>
      )}
      <div className="stitch-line my-3" />
      <div className="flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2 text-[0.9375rem] font-semibold">
          <input type="checkbox" checked={o.paid} onChange={(e) => onPaid(e.target.checked)} className="h-5 w-5 accent-[#2F7A4F]" />
          {o.price_total ? rupiah(o.price_total) : "Rp—"} {o.paid ? <span className="text-ok">lunas</span> : null}
        </label>
        <div className="flex items-center gap-1">
          {phone && (
            <a href={waLink(phone, `Halo ${o.customer_name}, ini kabar pesanan ${o.title}.`)} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-xl text-sea transition-colors hover:bg-sea-soft" aria-label="Chat WhatsApp">
              <MessageCircle size={18} />
            </a>
          )}
          {o.status !== "selesai" && (
            <button onClick={onNext} className="grid h-9 w-9 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-ink hover:text-paper" aria-label="Pindah ke kolom berikutnya">
              <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function OrderForm({
  initial,
  capacity,
  activeHours,
  products,
  onClose,
  onSaved,
}: {
  initial: Partial<Order> | null;
  capacity: Cap;
  activeHours: number;
  products: Prod[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [d, setD] = useState<Partial<Order>>({});
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  useEffect(() => {
    if (initial) setD({ quantity: 1, est_hours: 2, ...initial });
    setErr("");
  }, [initial]);
  const set = <K extends keyof Order>(k: K, v: Order[K]) => setD((x) => ({ ...x, [k]: v }));
  const isNew = !initial?.id;
  const extra = isNew ? Number(d.est_hours || 0) : 0;
  const fin = finishDate(activeHours + extra, capacity.hoursPerDay, capacity.daysPerWeek);
  const late = d.due_date ? isoDate(fin) > d.due_date : false;

  const pickProduct = (name: string) => {
    const p = products.find((x) => x.name === name);
    setD((x) => ({
      ...x,
      title: name,
      ...(p ? { est_hours: Math.round(p.hours * (x.quantity || 1) * 10) / 10, price_total: p.price * (x.quantity || 1) } : {}),
    }));
  };

  return (
    <Modal open={!!initial} onClose={onClose} title={isNew ? "Pesanan baru" : "Ubah pesanan"} wide>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama pemesan *">
          <input className="input" value={d.customer_name ?? ""} onChange={(e) => set("customer_name", e.target.value)} maxLength={80} />
        </Field>
        <Field label="Kontak (WA / IG)">
          <input className="input" value={d.customer_contact ?? ""} onChange={(e) => set("customer_contact", e.target.value)} maxLength={80} placeholder="08xx" />
        </Field>
        <Field label="Barang yang dipesan *" className="sm:col-span-2">
          <input className="input" list="order-products" value={d.title ?? ""} onChange={(e) => pickProduct(e.target.value)} maxLength={120} />
          <datalist id="order-products">{products.map((p) => <option key={p.name} value={p.name} />)}</datalist>
        </Field>
        <Field label="Jumlah">
          <input
            className="input tabular"
            inputMode="numeric"
            value={d.quantity ?? 1}
            onChange={(e) => {
              const q = Math.max(1, Number(e.target.value.replace(/[^0-9]/g, "")) || 1);
              const p = products.find((x) => x.name === d.title);
              setD((x) => ({ ...x, quantity: q, ...(p ? { est_hours: Math.round(p.hours * q * 10) / 10, price_total: p.price * q } : {}) }));
            }}
          />
        </Field>
        <Field label="Total harga (Rp)">
          <input className="input tabular" inputMode="numeric" value={d.price_total ?? ""} onChange={(e) => set("price_total", Number(e.target.value.replace(/[^0-9]/g, "")) || 0)} />
        </Field>
        <Field label="Perkiraan jam kerja total">
          <input className="input tabular" inputMode="decimal" value={d.est_hours ?? ""} onChange={(e) => set("est_hours", Number(e.target.value.replace(",", ".")) || 0)} />
        </Field>
        <Field label="Tenggat dari pembeli">
          <input className="input" type="date" value={d.due_date ?? ""} onChange={(e) => set("due_date", e.target.value || null)} />
        </Field>
        <Field label="Catatan" className="sm:col-span-2">
          <textarea className="input" value={d.details ?? ""} onChange={(e) => set("details", e.target.value)} maxLength={800} />
        </Field>
      </div>
      {isNew && (
        <div className={cx("mt-6 rounded-2xl p-4", late ? "bg-bad-soft" : "bg-sea-soft/70")}>
          <p className="font-semibold">{late ? "Tenggat ini terlalu mepet" : "Tanggal selesai yang jujur"}</p>
          <p className="mt-1 text-ink-2">
            Dengan antrian sekarang ({hours(activeHours)}), pesanan ini paling cepat selesai <strong className="text-ink">{tanggal(isoDate(fin))}</strong>.
            {late && " Tawarkan tanggal itu ke pembeli, atau bagi ke kolektif."}
          </p>
        </div>
      )}
      {err && <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="mt-6 flex flex-wrap justify-between gap-3">
        {!isNew && initial?.id && !initial.allocation_id ? (
          <button
            className="btn btn-ghost text-bad"
            onClick={async () => {
              if (!confirm("Hapus pesanan ini?")) return;
              await deleteOrder(initial.id!);
              toast("Pesanan dihapus");
              onClose();
              router.refresh();
            }}
          >
            <Trash2 size={17} /> Hapus
          </button>
        ) : (
          <span />
        )}
        <button
          className="btn btn-primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await saveOrder({
              id: initial?.id,
              customer_name: d.customer_name ?? "",
              customer_contact: d.customer_contact ?? "",
              title: d.title ?? "",
              details: d.details ?? "",
              quantity: d.quantity ?? 1,
              price_total: d.price_total ?? 0,
              est_hours: d.est_hours ?? 1,
              due_date: d.due_date ?? null,
              source: (d.source as Order["source"]) ?? "manual",
            });
            setBusy(false);
            if (!r.ok) setErr(r.error);
            else onSaved();
          }}
        >
          {busy ? <YarnLoader /> : "Simpan pesanan"}
        </button>
      </div>
    </Modal>
  );
}

function ChatModal({ open, onClose, onParsed }: { open: boolean; onClose: () => void; onParsed: (p: ReturnType<typeof parseOrderText>) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [src, setSrc] = useState<{ source: "ai" | "cache" | "hemat"; note?: string } | null>(null);
  return (
    <Modal open={open} onClose={onClose} title="Rapikan chat jadi pesanan" desc="Tempel chat pembeli dari WhatsApp atau Instagram. Hapus nomor HP dan alamat sebelum dikirim ke AI.">
      <textarea
        className="input"
        rows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1200}
        placeholder={"Halo kak, saya Dewi. Mau pesan boneka beruang 2 ya, warna krem sama pink, buat kado tgl 20. Bisa?"}
      />
      {src && <div className="mt-3"><AiSource source={src.source} note={src.note} /></div>}
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button className="btn btn-ghost" disabled={!text.trim()} onClick={() => onParsed(parseOrderText(text))}>
          <Leaf size={18} /> Tanpa AI
        </button>
        <button
          className="btn btn-dark"
          disabled={!text.trim() || busy}
          onClick={async () => {
            setBusy(true);
            const r = await aiReadOrderChat(text);
            setSrc({ source: r.source, note: r.note });
            setBusy(false);
            onParsed(r.data);
            setText("");
          }}
        >
          {busy ? <YarnLoader /> : <><Sparkles size={18} /> Rapikan dengan AI</>}
        </button>
      </div>
    </Modal>
  );
}
