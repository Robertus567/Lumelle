"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Minus, ShoppingBag, Pencil, Trash2, PackageOpen } from "lucide-react";
import type { Material } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { saveMaterial, adjustMaterial, deleteMaterial } from "@/lib/actions/studio";
import { PageHeader, Empty, Modal, Field, Badge, Stat, useToast, YarnLoader, cx } from "@/components/ui";

const SWATCH: Record<string, string> = {
  merah: "#C4523A", biru: "#3D6FA8", "biru laut": "#2F5D8A", hijau: "#4C7A5C", kuning: "#E0B13E", putih: "#F4F1EA", hitam: "#2A2F3D",
  pink: "#E7A5B6", "merah muda": "#E7A5B6", ungu: "#8A6BB8", cokelat: "#8C6141", coklat: "#8C6141", krem: "#E9DCC3", abu: "#A2A5AD",
  oranye: "#E08A3C", tosca: "#3FA39A", mint: "#A8D8C4", salem: "#EFA18A", navy: "#25345A", perak: "#C9CDD3",
};
const swatch = (c: string) => SWATCH[c.toLowerCase().trim()] ?? "#D3C6B2";

export function StockView({ materials }: { materials: Material[] }) {
  const [edit, setEdit] = useState<Partial<Material> | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const low = materials.filter((m) => Number(m.qty) <= Number(m.min_qty));
  const value = materials.reduce((s, m) => s + Number(m.qty) * m.price_per_unit, 0);

  const adjust = (m: Material, delta: number, buy: boolean) =>
    start(async () => {
      await adjustMaterial(m.id, delta, buy);
      toast(buy ? `Kulakan ${m.name} tercatat sebagai pengeluaran` : `Stok ${m.name} diperbarui`);
      router.refresh();
    });

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Keranjang benang"
        title="Gudang Benang"
        desc="Catat sisa benang dan bahan. Lumelle memberi tanda saat stok hampir habis, dan kulakan otomatis masuk ke Keuangan."
        action={<button className="btn btn-primary" onClick={() => setEdit({ unit: "gulung", qty: 0, min_qty: 2, price_per_unit: 0 })}><Plus size={19} /> Tambah bahan</button>}
      />
      <div className="mb-8 grid gap-4 @xl:grid-cols-3">
        <Stat label="Jenis bahan" value={materials.length} />
        <Stat label="Hampir habis" value={low.length} tone={low.length ? "warn" : "plain"} hint={low.length ? "Segera kulakan" : "Aman semua"} />
        <Stat label="Nilai stok" value={rupiah(value)} tone="sea" />
      </div>
      {materials.length === 0 ? (
        <Empty title="Gudang masih kosong" desc="Tambahkan benang yang sering kamu pakai beserta batas minimalnya." art={<PackageOpen size={48} />} />
      ) : (
        <ul className="grid gap-3">
          {materials.map((m) => {
            const isLow = Number(m.qty) <= Number(m.min_qty);
            const pct = Math.min(100, (Number(m.qty) / Math.max(0.1, Number(m.min_qty) * 3)) * 100);
            return (
              <li key={m.id} className={cx("card flex flex-wrap items-center gap-x-5 gap-y-4 p-4 @2xl:flex-nowrap", isLow && "border-warn/40 bg-warn-soft/40")}>
                <span className="relative h-12 w-12 shrink-0 rounded-full border border-black/10 shadow-inner" style={{ background: swatch(m.color) }}>
                  <svg viewBox="0 0 48 48" className="absolute inset-0" aria-hidden><path d="M8 20q16-8 32 0M6 28q18-7 36 0M10 35q14-5 28 0" stroke="rgba(0,0,0,.18)" strokeWidth="2" fill="none" /></svg>
                </span>
                <div className="min-w-[160px] flex-1">
                  <p className="font-semibold">{m.name} <span className="font-medium text-ink-2">{m.color}</span></p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-2 w-40 overflow-hidden rounded-full bg-paper-2"><div className={cx("h-full rounded-full", isLow ? "bg-warn" : "bg-sea")} style={{ width: `${pct}%` }} /></div>
                    {isLow ? <Badge tone="warn">di bawah batas {Number(m.min_qty)} {m.unit}</Badge> : <span className="text-[0.9375rem] text-ink-3">batas {Number(m.min_qty)} {m.unit}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn btn-soft btn-icon" aria-label={`Pakai 1 ${m.unit} ${m.name}`} onClick={() => adjust(m, -1, false)}><Minus size={18} /></button>
                  <span className="min-w-[96px] text-center font-display text-[1.4rem] font-semibold tabular">{Number(m.qty)} <span className="font-sans text-[0.9375rem] font-medium text-ink-2">{m.unit}</span></span>
                  <button className="btn btn-soft btn-icon" aria-label={`Tambah 1 ${m.unit} ${m.name}`} onClick={() => adjust(m, 1, false)}><Plus size={18} /></button>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn btn-ghost btn-sm" onClick={() => {
                    const v = prompt(`Kulakan berapa ${m.unit} ${m.name} ${m.color}?`, "5");
                    const n = Number((v ?? "").replace(",", "."));
                    if (n > 0) adjust(m, n, true);
                  }}>
                    <ShoppingBag size={16} /> Kulakan
                  </button>
                  <button className="grid h-10 w-10 place-items-center rounded-xl text-ink-3 hover:bg-paper-2 hover:text-ink" aria-label="Ubah" onClick={() => setEdit(m)}><Pencil size={17} /></button>
                  <button className="grid h-10 w-10 place-items-center rounded-xl text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label="Hapus" onClick={() => {
                    if (confirm(`Hapus ${m.name} ${m.color}?`)) start(async () => { await deleteMaterial(m.id); router.refresh(); });
                  }}><Trash2 size={17} /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Ubah bahan" : "Bahan baru"}>
        {edit && (
          <form
            className="grid gap-5 sm:grid-cols-2"
            action={async (fd) => {
              setBusy(true);
              const r = await saveMaterial(fd);
              setBusy(false);
              if (!r.ok) return setErr(r.error);
              setErr("");
              setEdit(null);
              toast("Bahan tersimpan");
              router.refresh();
            }}
          >
            <input type="hidden" name="id" value={edit.id ?? ""} />
            <Field label="Nama bahan *"><input name="name" className="input" defaultValue={edit.name} placeholder="Milk cotton" required /></Field>
            <Field label="Warna"><input name="color" className="input" defaultValue={edit.color} placeholder="Krem" /></Field>
            <Field label="Satuan">
              <select name="unit" className="input" defaultValue={edit.unit}>
                {["gulung", "gram", "kg", "pcs", "pasang", "meter"].map((u) => <option key={u}>{u}</option>)}
              </select>
            </Field>
            <Field label="Jumlah sekarang"><input name="qty" className="input tabular" inputMode="decimal" defaultValue={edit.qty} /></Field>
            <Field label="Batas aman" hint="Beri tanda saat stok di bawah angka ini"><input name="min_qty" className="input tabular" inputMode="decimal" defaultValue={edit.min_qty} /></Field>
            <Field label="Harga per satuan (Rp)"><input name="price_per_unit" className="input tabular" inputMode="numeric" defaultValue={edit.price_per_unit} /></Field>
            {err && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad sm:col-span-2">{err}</p>}
            <div className="flex justify-end sm:col-span-2"><button className="btn btn-primary" disabled={busy}>{busy ? <YarnLoader /> : "Simpan"}</button></div>
          </form>
        )}
      </Modal>
    </div>
  );
}
