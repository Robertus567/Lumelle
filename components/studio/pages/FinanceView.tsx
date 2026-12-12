"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, ArrowDownLeft, ArrowUpRight, Trash2 } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { rupiah, shortRupiah, tanggal, isoDate } from "@/lib/format";
import { addTransaction, deleteTransaction } from "@/lib/actions/studio";
import { PageHeader, Stat, Modal, Field, Segmented, YarnLoader, Empty, useToast, cx } from "@/components/ui";

// Palet grafik divalidasi (CVD & kontras) dengan validator dataviz
const IN = "#2A6FB0";
const OUT = "#D9783F";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function FinanceView({ tx }: { tx: Transaction[] }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"masuk" | "keluar">("masuk");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [hover, setHover] = useState<number | null>(null);
  const [, start] = useTransition();
  const router = useRouter();
  const toast = useToast();

  const now = new Date();
  const monthKey = isoDate(now).slice(0, 7);
  const thisMonth = tx.filter((t) => t.tx_date.startsWith(monthKey));
  const inc = thisMonth.filter((t) => t.kind === "masuk").reduce((s, t) => s + t.amount, 0);
  const exp = thisMonth.filter((t) => t.kind === "keluar").reduce((s, t) => s + t.amount, 0);

  const months = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const key = isoDate(d).slice(0, 7);
      const list = tx.filter((t) => t.tx_date.startsWith(key));
      return {
        label: MONTHS[d.getMonth()],
        masuk: list.filter((t) => t.kind === "masuk").reduce((s, t) => s + t.amount, 0),
        keluar: list.filter((t) => t.kind === "keluar").reduce((s, t) => s + t.amount, 0),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tx]);
  const max = Math.max(1, ...months.flatMap((m) => [m.masuk, m.keluar]));
  const nice = (() => {
    const p = Math.pow(10, Math.floor(Math.log10(max)));
    return Math.ceil(max / p) * p;
  })();

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Celengan"
        title="Keuangan"
        desc="Uang masuk dari pesanan lunas tercatat otomatis, begitu juga kulakan dari Gudang. Catatan lain bisa ditambah manual."
        action={<button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={19} /> Catat transaksi</button>}
      />
      <div className="grid gap-4 @xl:grid-cols-3">
        <Stat label="Masuk bulan ini" value={shortRupiah(inc)} tone="sea" icon={<ArrowDownLeft size={20} />} />
        <Stat label="Keluar bulan ini" value={shortRupiah(exp)} icon={<ArrowUpRight size={20} />} />
        <Stat label="Sisa bersih" value={shortRupiah(inc - exp)} tone={inc - exp >= 0 ? "coral" : "warn"} hint={inc - exp >= 0 ? "Untung bulan ini" : "Pengeluaran lebih besar"} />
      </div>

      <section className="card mt-8 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[1.2rem] font-semibold">Enam bulan terakhir</h2>
          <div className="flex items-center gap-5 text-[0.9375rem] font-medium text-ink-2">
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px]" style={{ background: IN }} />Uang masuk</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-[3px]" style={{ background: OUT }} />Uang keluar</span>
          </div>
        </div>
        <div className="relative mt-6 grid grid-cols-[auto_1fr] gap-3">
          <div className="flex h-[220px] flex-col justify-between text-right text-[0.875rem] text-ink-3 tabular">
            <span>{shortRupiah(nice)}</span>
            <span>{shortRupiah(nice / 2)}</span>
            <span>0</span>
          </div>
          <div className="relative h-[220px]">
            {[0, 0.5, 1].map((f) => (
              <div key={f} className="absolute right-0 left-0 border-t border-line/80" style={{ top: `${f * 100}%` }} />
            ))}
            <div className="absolute inset-0 grid grid-cols-6">
              {months.map((m, i) => (
                <div
                  key={i}
                  className={cx("relative flex items-end justify-center gap-[2px] rounded-t-xl transition-colors", hover === i && "bg-paper-2/70")}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  tabIndex={0}
                  aria-label={`${m.label}: masuk ${rupiah(m.masuk)}, keluar ${rupiah(m.keluar)}`}
                >
                  <div className="w-[26%] max-w-[22px] rounded-t-[4px]" style={{ height: `${(m.masuk / nice) * 100}%`, background: IN }} />
                  <div className="w-[26%] max-w-[22px] rounded-t-[4px]" style={{ height: `${(m.keluar / nice) * 100}%`, background: OUT }} />
                  {hover === i && (
                    <div className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-10 w-max -translate-x-1/2 rounded-xl bg-ink px-3.5 py-2.5 text-[0.9rem] text-paper shadow-[var(--shadow-3)]">
                      <p className="font-semibold">{m.label}</p>
                      <p className="tabular">Masuk {rupiah(m.masuk)}</p>
                      <p className="tabular">Keluar {rupiah(m.keluar)}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <span />
          <div className="grid grid-cols-6 text-center text-[0.9375rem] font-medium text-ink-2">
            {months.map((m, i) => <span key={i}>{m.label}</span>)}
          </div>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-4 text-[1.2rem] font-semibold">Riwayat</h2>
        {tx.length === 0 ? (
          <Empty title="Belum ada catatan" desc="Tandai pesanan sebagai lunas, atau catat kulakan di Gudang Benang." />
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-left">
              <thead className="bg-paper-2/70 text-[0.9375rem] text-ink-2">
                <tr>
                  <th className="px-5 py-3 font-semibold">Tanggal</th>
                  <th className="px-5 py-3 font-semibold">Keterangan</th>
                  <th className="px-5 py-3 text-right font-semibold">Nominal</th>
                  <th className="w-14" />
                </tr>
              </thead>
              <tbody>
                {tx.map((t) => (
                  <tr key={t.id} className="border-t border-line transition-colors hover:bg-paper-2/40">
                    <td className="px-5 py-3.5 whitespace-nowrap text-ink-2">{tanggal(t.tx_date)}</td>
                    <td className="px-5 py-3.5 font-medium">{t.note}{t.order_id && <span className="ml-2 text-[0.875rem] text-ink-3">otomatis</span>}</td>
                    <td className={cx("px-5 py-3.5 text-right font-semibold whitespace-nowrap tabular", t.kind === "masuk" ? "text-ok" : "text-ink")}>
                      {t.kind === "masuk" ? "+" : "−"}{rupiah(t.amount)}
                    </td>
                    <td className="pr-3">
                      {!t.order_id && (
                        <button className="grid h-9 w-9 place-items-center rounded-xl text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label="Hapus catatan" onClick={() => {
                          if (confirm("Hapus catatan ini?")) start(async () => { await deleteTransaction(t.id); router.refresh(); });
                        }}>
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title="Catat transaksi">
        <form
          className="grid gap-5"
          action={async (fd) => {
            fd.set("kind", kind);
            setBusy(true);
            const r = await addTransaction(fd);
            setBusy(false);
            if (!r.ok) return setErr(r.error);
            setErr("");
            setOpen(false);
            toast("Transaksi tercatat");
            router.refresh();
          }}
        >
          <Segmented label="Jenis" value={kind} onChange={setKind} options={[{ value: "masuk", label: "Uang masuk" }, { value: "keluar", label: "Uang keluar" }]} />
          <Field label="Nominal (Rp) *"><input name="amount" className="input tabular" inputMode="numeric" required placeholder="150000" /></Field>
          <Field label="Keterangan"><input name="note" className="input" maxLength={120} placeholder={kind === "masuk" ? "Bazar kampus" : "Beli kemasan"} /></Field>
          <Field label="Tanggal"><input name="tx_date" type="date" className="input" defaultValue={isoDate(new Date())} /></Field>
          {err && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
          <div className="flex justify-end"><button className="btn btn-primary" disabled={busy}>{busy ? <YarnLoader /> : "Simpan"}</button></div>
        </form>
      </Modal>
    </div>
  );
}
