"use client";
import { useT } from "@/components/common/Lang";
import { useMemo, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Plus, ArrowDownLeft, ArrowUpRight, Trash2, Pencil, Wallet, BarChart3, Table2, CalendarRange, Search, Link2, TrendingUp, TrendingDown } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { rupiah, shortRupiah, tanggal, tanggalPanjang } from "@/lib/format";
import { RANGE_LABELS, RANGE_LABELS_EN, buckets, type RangeKey } from "@/lib/range";
import { optLabel } from "@/lib/options";
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from "@/lib/options";
import { addTransaction, deleteTransaction } from "@/lib/actions/studio";
import { PageHeader, HowTo, Stat, Modal, Field, Segmented, YarnLoader, Empty, Badge, useToast, useConfirm, cx } from "@/components/ui";
import { useAccess } from "@/components/studio/access";

// Palet grafik (divalidasi untuk buta warna & kontras): biru = masuk, jingga = keluar
const IN = "#2A6FB0";
const OUT = "#D9783F";

type Range = { key: RangeKey; from: string; to: string; days: number; today: string };
type Totals = { income: number; expense: number; count: number };

export function FinanceView({ tx, range, totals, prev }: { tx: Transaction[]; range: Range; totals: Totals; prev: Totals & { from: string; to: string } }) {
  const t = useT();
  const access = useAccess();
  const canWrite = access.can("keuangan.catat");
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<Partial<Transaction> | null>(null);
  const [view, setView] = useState<"grafik" | "tabel">("grafik");
  const [kindFilter, setKindFilter] = useState<"semua" | "masuk" | "keluar">("semua");
  const [term, setTerm] = useState("");
  const [from, setFrom] = useState(range.from);
  const [to, setTo] = useState(range.to);
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();

  const go = (q: Record<string, string>) => start(() => router.push(`${path}?${new URLSearchParams(q).toString()}`, { scroll: false }));

  const series = useMemo(() => {
    const b = buckets(range.from, range.to, t.lang);
    const map = new Map(b.list.map((x) => [x.key, { ...x, masuk: 0, keluar: 0 }]));
    for (const x of tx) {
      const key = b.unit === "hari" ? x.tx_date : x.tx_date.slice(0, 7);
      const m = map.get(key);
      if (m) m[x.kind] += x.amount;
    }
    return { unit: b.unit, list: Array.from(map.values()) };
  }, [tx, range.from, range.to, t.lang]);

  const byCat = (kind: "masuk" | "keluar") => {
    const m = new Map<string, number>();
    for (const x of tx) if (x.kind === kind) m.set(x.category || "Lainnya", (m.get(x.category || "Lainnya") ?? 0) + x.amount);
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  };

  const net = totals.income - totals.expense;
  const prevNet = prev.income - prev.expense;
  const list = tx.filter((x) => (kindFilter === "semua" || x.kind === kindFilter) && (!term.trim() || `${x.note} ${x.category}`.toLowerCase().includes(term.trim().toLowerCase())));

  const remove = async (x: Transaction) => {
    const msg = x.order_id
      ? t(`Hapus catatan "${x.note}"? Catatan ini dari pesanan, jadi pesanannya akan ditandai belum lunas.`, `Delete the record "${x.note}"? This record comes from an order, so the order will be marked unpaid.`)
      : t(`Hapus catatan "${x.note}" sebesar ${rupiah(x.amount)}?`, `Delete the record "${x.note}" of ${rupiah(x.amount)}?`);
    if (!(await ask(msg))) return;
    const r = await deleteTransaction(x.id);
    if (!r.ok) return toast(r.error, "bad");
    toast(t("Catatan dihapus", "Record deleted"));
    router.refresh();
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow={t("Celengan", "Piggy bank")}
        accent="#1E7C74"
        title={t("Keuangan", "Finance")}
        desc={t("Uang masuk dan keluar tokomu. Pesanan yang lunas dan belanja bahan tercatat otomatis.", "Money in and out of your shop. Paid orders and material purchases are recorded automatically.")}
        action={
          canWrite && (
            <button className="btn btn-primary" onClick={() => setEditing({ kind: "masuk" })}>
              <Plus size={19} />{t(" Catat transaksi", " Record transaction")}
            </button>
          )
        }
      />
      <HowTo
        id="keuangan"
        steps={[
          <>{t("Pilih ", "Pick a ")}<b>{t("rentang waktu", "time range")}</b>{t(" di bawah: 3 hari, 1 minggu, 1 bulan, 1 tahun, atau tanggal sendiri.", " below: 3 days, 1 week, 1 month, 1 year, or your own dates.")}</>,
          <>{t("Lihat ", "See ")}<b>{t("uang masuk, keluar, dan sisa", "money in, money out, and the balance")}</b>{t(". Panah kecil membandingkan dengan periode sebelumnya.", ". The small arrow compares with the previous period.")}</>,
          canWrite && <>{t("Ada pemasukan/pengeluaran di luar aplikasi? Tekan ", "Income or spending outside the app? Press ")}<b>{t("Catat transaksi", "Record transaction")}</b>.</>,
        ]}
      />

      {/* Filter rentang */}
      <section className="card mb-6 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarRange size={18} className="text-teal" />
          {(["3h", "7h", "bulanini", "1b", "1t"] as RangeKey[]).map((k) => (
            <button
              key={k}
              onClick={() => go({ r: k })}
              className={cx(
                "min-h-[38px] rounded-full border px-3.5 text-[0.9rem] font-semibold transition-colors",
                range.key === k ? "border-transparent bg-teal text-white" : "border-line bg-card text-ink-2 hover:border-teal/40"
              )}
            >
              {(t.lang === "en" ? RANGE_LABELS_EN : RANGE_LABELS)[k]}
            </button>
          ))}
          {pending && <YarnLoader size={18} className="text-teal" />}
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-[0.84rem] font-semibold text-ink-2">
            {t("Dari tanggal", "From date")}
            <input type="date" className="input !min-h-[42px] !w-auto py-1.5" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="grid gap-1 text-[0.84rem] font-semibold text-ink-2">
            {t("Sampai tanggal", "To date")}
            <input type="date" className="input !min-h-[42px] !w-auto py-1.5" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
          </label>
          <button className={cx("btn btn-sm", range.key === "kustom" ? "btn-dark" : "btn-soft")} disabled={!from || !to} onClick={() => go({ r: "kustom", dari: from, sampai: to })}>
            {t("Terapkan", "Apply")}
          </button>
          <p className="ml-auto text-[0.9rem] text-ink-2">
            {t("Menampilkan ", "Showing ")}<b className="text-ink">{tanggalPanjang(range.from, t.lang)}</b> – <b className="text-ink">{tanggalPanjang(range.to, t.lang)}</b> · {range.days}{t(" hari", " days")}
          </p>
        </div>
      </section>

      <div className={cx("grid gap-4 transition-opacity @3xl:grid-cols-3", pending && "opacity-60")}>
        <Stat label={t("Uang masuk", "Money in")} value={shortRupiah(totals.income, t.lang)} tone="sky" icon={<ArrowDownLeft size={20} />} hint={<Delta now={totals.income} before={prev.income} />} />
        <Stat label={t("Uang keluar", "Money out")} value={shortRupiah(totals.expense, t.lang)} tone="marigold" icon={<ArrowUpRight size={20} />} hint={<Delta now={totals.expense} before={prev.expense} invert />} />
        <Stat
          label={t("Sisa bersih", "Net balance")}
          value={(net < 0 ? "−" : "") + shortRupiah(Math.abs(net), t.lang)}
          tone={net >= 0 ? "teal" : "warn"}
          icon={<Wallet size={20} />}
          hint={<Delta now={net} before={prevNet} />}
        />
      </div>

      <section className={cx("card mt-6 p-5 transition-opacity sm:p-6", pending && "opacity-60")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[1.15rem] font-semibold">{t("Uang masuk & keluar per ", "Money in & out per ")}{t(series.unit, series.unit === "hari" ? "day" : series.unit === "bulan" ? "month" : series.unit)}</h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[0.9rem] font-medium text-ink-2">
              <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px]" style={{ background: IN }} />{t("Uang masuk", "Money in")}</span>
              <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px]" style={{ background: OUT }} />{t("Uang keluar", "Money out")}</span>
            </div>
          </div>
          <Segmented
            label={t("Tampilan", "View")}
            size="sm"
            value={view}
            onChange={setView}
            options={[
              { value: "grafik", label: <><BarChart3 size={15} />{t(" Grafik", " Chart")}</> },
              { value: "tabel", label: <><Table2 size={15} />{t(" Tabel", " Table")}</> },
            ]}
          />
        </div>
        {view === "grafik" ? <Bars list={series.list} /> : <SeriesTable list={series.list} />}
      </section>

      <div className="mt-6 grid gap-6 @4xl:grid-cols-2">
        <CatCard title={t("Pengeluaran per kategori", "Spending by category")} color={OUT} rows={byCat("keluar")} total={totals.expense} />
        <CatCard title={t("Pemasukan per kategori", "Income by category")} color={IN} rows={byCat("masuk")} total={totals.income} />
      </div>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[1.2rem] font-semibold">
            {t("Riwayat ", "History ")}<span className="text-ink-3">({tx.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
              <input className="input !min-h-[40px] !w-[220px] py-1.5 pl-9" placeholder={t("Cari catatan…", "Search records…")} value={term} onChange={(e) => setTerm(e.target.value)} aria-label={t("Cari catatan", "Search records")} />
            </label>
            <Segmented
              label={t("Jenis", "Type")}
              size="sm"
              value={kindFilter}
              onChange={setKindFilter}
              options={[
                { value: "semua", label: t("Semua", "All") },
                { value: "masuk", label: t("Masuk", "In") },
                { value: "keluar", label: t("Keluar", "Out") },
              ]}
            />
          </div>
        </div>
        {tx.length === 0 ? (
          <Empty title={t("Belum ada catatan di rentang ini", "No records in this range")} desc={t("Coba pilih rentang waktu lain, atau catat transaksi baru.", "Try another time range, or record a new transaction.")} />
        ) : list.length === 0 ? (
          <p className="card p-6 text-center text-ink-2">{t("Tidak ada catatan yang cocok.", "No matching records.")}</p>
        ) : (
          <div className="card divide-y divide-line overflow-hidden">
            {list.map((x) => (
              <div key={x.id} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-paper-2/50 sm:px-5">
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-white"
                  style={{ background: x.kind === "masuk" ? IN : OUT }}
                  aria-label={x.kind === "masuk" ? t("Uang masuk", "Money in") : t("Uang keluar", "Money out")}
                >
                  {x.kind === "masuk" ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{x.note}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.86rem] text-ink-3">
                    {tanggal(x.tx_date, t.lang)}
                    <Badge tone={x.kind === "masuk" ? "sky" : "marigold"}>{optLabel(x.category || "Lainnya", t.lang)}</Badge>
                    {x.order_id && (
                      <span className="inline-flex items-center gap-1">
                        <Link2 size={13} />{t(" dari pesanan", " from an order")}
                      </span>
                    )}
                  </p>
                </div>
                <p className="shrink-0 text-right font-bold whitespace-nowrap tabular" style={{ color: x.kind === "masuk" ? "#1F5A92" : "#9A4C1E" }}>
                  {x.kind === "masuk" ? "+" : "−"}
                  {rupiah(x.amount)}
                </p>
                {canWrite && (
                  <div className="flex shrink-0 gap-1">
                    {!x.order_id && (
                      <button className="btn btn-xs btn-icon btn-ghost" aria-label={t("Ubah catatan", "Edit record")} title={t("Ubah", "Edit")} onClick={() => setEditing(x)}>
                        <Pencil size={15} />
                      </button>
                    )}
                    <button className="btn btn-xs btn-icon text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={t("Hapus catatan", "Delete record")} title={t("Hapus", "Delete")} onClick={() => remove(x)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? t("Ubah catatan", "Edit record") : t("Catat transaksi", "Record transaction")} desc={t("Untuk uang yang tidak tercatat otomatis.", "For money that is not recorded automatically.")}>
        {editing && (
          <TxForm
            key={editing.id ?? "new"}
            initial={editing}
            today={range.today}
            onDone={() => {
              setEditing(null);
              toast(editing.id ? t("Catatan diperbarui", "Record updated") : t("Transaksi tercatat", "Transaction recorded"));
              router.refresh();
            }}
          />
        )}
      </Modal>
      {confirmNode}
    </div>
  );
}

function Delta({ now, before, invert }: { now: number; before: number; invert?: boolean }) {
  const t = useT();
  if (!before && !now) return <span>{t("Belum ada catatan", "No records yet")}</span>;
  if (!before) return <span>{t("Periode sebelumnya kosong", "Previous period empty")}</span>;
  const pct = Math.round(((now - before) / Math.abs(before)) * 100);
  const up = pct >= 0;
  const good = invert ? !up : up;
  return (
    <span className={cx("inline-flex items-center gap-1 font-semibold", good ? "text-ok" : "text-bad")}>
      {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
      {up ? "+" : ""}
      {pct}% <span className="font-normal text-ink-3">{t("dari periode sebelumnya", "than the previous period")}</span>
    </span>
  );
}

type Pt = { key: string; label: string; long: string; masuk: number; keluar: number };

function niceMax(v: number) {
  if (v <= 0) return 100_000;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function Bars({ list }: { list: Pt[] }) {
  const t = useT();
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...list.flatMap((m) => [m.masuk, m.keluar])));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const every = list.length > 40 ? 7 : list.length > 16 ? 3 : 1;
  const h = hover !== null ? list[hover] : null;
  return (
    <div className="mt-5">
      <div className="grid grid-cols-[52px_1fr] gap-2">
        <div className="relative h-[240px] text-right text-[0.78rem] text-ink-3 tabular">
          {ticks.map((x) => (
            <span key={x} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - x) * 100}%` }}>
              {shortRupiah(max * x, t.lang).replace("Rp", "")}
            </span>
          ))}
        </div>
        <div className="relative h-[240px]" onMouseLeave={() => setHover(null)}>
          {ticks.map((x) => (
            <div key={x} className={cx("absolute inset-x-0 border-x", x === 0 ? "border-ink-3/50" : "border-line/80")} style={{ top: `${(1 - x) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {list.map((m, i) => (
              <button
                key={m.key}
                type="button"
                data-sfx="none"
                className={cx("relative flex h-full min-w-0 flex-1 items-end justify-center gap-[2px] rounded-x-[6px] outline-none", hover === i && "bg-paper-2/80")}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={t(`${m.long}: masuk ${rupiah(m.masuk)}, keluar ${rupiah(m.keluar)}`, `${m.long}: in ${rupiah(m.masuk)}, out ${rupiah(m.keluar)}`)}
              >
                <span className="block w-[34%] max-w-[26px] rounded-x-[4px]" style={{ height: `${(m.masuk / max) * 100}%`, minHeight: m.masuk ? 2 : 0, background: IN }} />
                <span className="block w-[34%] max-w-[26px] rounded-x-[4px]" style={{ height: `${(m.keluar / max) * 100}%`, minHeight: m.keluar ? 2 : 0, background: OUT }} />
              </button>
            ))}
          </div>
          {h && hover !== null && (
            <div
              className="pointer-events-none absolute top-2 z-10 w-max rounded-[14px] bg-ink px-3.5 py-2.5 text-[0.88rem] text-white shadow-[var(--shadow-3)]"
              style={hover / list.length > 0.55 ? { right: `${(1 - (hover + 0.5) / list.length) * 100}%`, marginRight: 14 } : { left: `${((hover + 0.5) / list.length) * 100}%`, marginLeft: 14 }}
            >
              <p className="mb-1 font-semibold">{h.long}</p>
              <p className="flex items-center gap-2 tabular"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: IN }} />{t("Masuk ", "In ")}{rupiah(h.masuk)}</p>
              <p className="flex items-center gap-2 tabular"><span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: OUT }} />{t("Keluar ", "Out ")}{rupiah(h.keluar)}</p>
              <p className="mt-1 border-x border-white/20 pt-1 tabular">{t("Sisa ", "Balance ")}{rupiah(h.masuk - h.keluar)}</p>
            </div>
          )}
        </div>
        <span />
        <div className="flex text-center text-[0.78rem] font-medium text-ink-3">
          {list.map((m, i) => (
            <span key={m.key} className="min-w-0 flex-1 truncate">
              {i % every === 0 ? m.label : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SeriesTable({ list }: { list: Pt[] }) {
  const t = useT();
  return (
    <div className="scroll-soft mt-5 max-h-[320px] overflow-auto rounded-[14px] border border-line">
      <table className="w-full text-left text-[0.92rem]">
        <thead className="sticky top-0 bg-paper-2 text-ink-2">
          <tr>
            <th className="px-4 py-2.5 font-semibold">{t("Waktu", "Period")}</th>
            <th className="px-4 py-2.5 text-right font-semibold">{t("Masuk", "In")}</th>
            <th className="px-4 py-2.5 text-right font-semibold">{t("Keluar", "Out")}</th>
            <th className="px-4 py-2.5 text-right font-semibold">{t("Sisa", "Balance")}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((m) => (
            <tr key={m.key} className="border-x border-line">
              <td className="px-4 py-2">{m.long}</td>
              <td className="px-4 py-2 text-right tabular">{rupiah(m.masuk)}</td>
              <td className="px-4 py-2 text-right tabular">{rupiah(m.keluar)}</td>
              <td className={cx("px-4 py-2 text-right font-semibold tabular", m.masuk - m.keluar < 0 && "text-bad")}>{rupiah(m.masuk - m.keluar)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CatCard({ title, color, rows, total }: { title: string; color: string; rows: [string, number][]; total: number }) {
  const t = useT();
  return (
    <section className="card p-5 sm:p-6">
      <h3 className="font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-[0.92rem] text-ink-3">{t("Belum ada catatan.", "No records yet.")}</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {rows.map(([name, v]) => (
            <li key={name}>
              <div className="flex items-baseline justify-between gap-3 text-[0.93rem]">
                <span className="font-medium">{optLabel(name, t.lang)}</span>
                <span className="tabular text-ink-2">
                  {rupiah(v)} <span className="text-ink-3">· {total ? Math.round((v / total) * 100) : 0}%</span>
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper-2">
                <div className="h-full rounded-full" style={{ width: `${total ? Math.max(2, (v / total) * 100) : 0}%`, background: color }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TxForm({ initial, today, onDone }: { initial: Partial<Transaction>; today: string; onDone: () => void }) {
  const t = useT();
  const [kind, setKind] = useState<"masuk" | "keluar">(initial.kind ?? "masuk");
  const cats = kind === "masuk" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [category, setCategory] = useState(initial.category && cats.includes(initial.category) ? initial.category : cats[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      className="grid gap-5"
      action={async (fd) => {
        fd.set("kind", kind);
        fd.set("category", category);
        if (initial.id) fd.set("id", initial.id);
        setBusy(true);
        const r = await addTransaction(fd);
        setBusy(false);
        if (!r.ok) return setErr(r.error);
        onDone();
      }}
    >
      <Segmented
        label={t("Jenis", "Type")}
        className="w-full [&>button]:flex-1"
        value={kind}
        onChange={(k) => {
          setKind(k);
          setCategory((k === "masuk" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0]);
        }}
        options={[
          { value: "masuk", label: <><ArrowDownLeft size={15} />{t(" Uang masuk", " Money in")}</> },
          { value: "keluar", label: <><ArrowUpRight size={15} />{t(" Uang keluar", " Money out")}</> },
        ]}
      />
      <Field label={t("Nominal (Rp)", "Amount (Rp)")} required>
        <input name="amount" className="input tabular" inputMode="numeric" required defaultValue={initial.amount ?? ""} placeholder="150000" onInput={(e) => (e.currentTarget.value = e.currentTarget.value.replace(/[^0-9]/g, ""))} />
      </Field>
      <Field label={t("Kategori", "Category")}>
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setCategory(c)}
              className={cx("min-h-[38px] rounded-full border px-3.5 text-[0.9rem] font-medium", category === c ? "border-transparent bg-ink text-white" : "border-line bg-card hover:border-ink-3")}
            >
              {optLabel(c, t.lang)}
            </button>
          ))}
        </div>
      </Field>
      <Field label={t("Keterangan", "Description")} hint={t("Singkat saja, mis. “Bazar kampus” atau “Beli kemasan”.", "Keep it short, e.g. “Campus bazaar” or “Buy packaging”.")}>
        <input name="note" className="input" maxLength={120} defaultValue={initial.note ?? ""} placeholder={kind === "masuk" ? t("Bazar kampus", "Campus bazaar") : t("Beli kemasan", "Buy packaging")} />
      </Field>
      <Field label={t("Tanggal", "Date")}>
        <input name="tx_date" type="date" className="input" defaultValue={initial.tx_date ?? today} max={today} />
      </Field>
      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy}>{busy ? <YarnLoader /> : t("Simpan", "Save")}</button>
      </div>
    </form>
  );
}
