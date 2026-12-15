"use client";
/**
 * Bahan yang dipakai untuk SATU buah produk. Bahan yang belum ada di Persediaan bisa langsung dibuat:
 * isiannya muncul sebagai kartu kecil di bawah barisnya (bisa dilipat setelah lengkap) supaya form tidak penuh sesak.
 */
import { Plus, Trash2, PackagePlus, ChevronDown, Check, Info } from "lucide-react";
import { rupiah } from "@/lib/format";
import { titleCase } from "@/lib/options";
import { Field, NumInput, OptionSelect, cx } from "@/components/ui";
import type { useOptions } from "@/components/studio/hooks/useOptions";

export type Mat = { id: string; name: string; color: string; unit: string; qty: number; price_per_unit: number };
export type NewMat = { name: string; color: string; unit: string; price: number | null; stock: number | null; min: number | null };
export type Line = { key: string; material_id: string; qty: number | null; nw?: NewMat; open?: boolean };

export const NEW = "__baru";
let seq = 0;
export const newLine = (): Line => ({ key: `l${++seq}`, material_id: "", qty: null });
export const matLabel = (m: { name: string; color: string }) => (m.color ? `${m.name} ${m.color}` : m.name);

/** Isian bahan baru yang wajib: nama, satuan, stok sekarang. */
export function newMatMissing(n: NewMat) {
  const miss: string[] = [];
  if (n.name.trim().length < 2) miss.push("nama");
  if (!n.unit) miss.push("satuan");
  if (n.stock === null) miss.push("jumlah sekarang");
  return miss;
}
export function lineOk(l: Line) {
  if (!l.qty || l.qty <= 0) return false;
  if (l.material_id === NEW) return !!l.nw && newMatMissing(l.nw).length === 0;
  return !!l.material_id;
}
export function lineUnit(l: Line, mats: Mat[]) {
  return l.material_id === NEW ? l.nw?.unit || "" : mats.find((m) => m.id === l.material_id)?.unit ?? "";
}
/** Harga beli 1 satuan bahan (bukan harga produk). */
export const linePrice = (l: Line, mats: Mat[]) =>
  (l.material_id === NEW ? l.nw?.price ?? 0 : mats.find((m) => m.id === l.material_id)?.price_per_unit ?? 0) || 0;
export function recipeCost(lines: Line[], mats: Mat[]) {
  return lines.reduce((s, l) => s + (l.qty ?? 0) * linePrice(l, mats), 0);
}

export function RecipeEditor({
  lines,
  setLines,
  mats,
  units,
  canNew,
  showCost,
}: {
  lines: Line[];
  setLines: (f: (l: Line[]) => Line[]) => void;
  mats: Mat[];
  units: ReturnType<typeof useOptions>;
  canNew: boolean;
  showCost: boolean;
}) {
  const upd = (key: string, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const updNew = (l: Line, p: Partial<NewMat>) => upd(l.key, { nw: { ...(l.nw as NewMat), ...p } });
  const taken = new Set(lines.map((l) => l.material_id));

  return (
    <div className="grid gap-3">
      {lines.map((l, i) => {
        const isNew = l.material_id === NEW;
        const miss = isNew && l.nw ? newMatMissing(l.nw) : [];
        const unit = lineUnit(l, mats);
        const stockMat = mats.find((m) => m.id === l.material_id);
        return (
          <div key={l.key} className={cx("rounded-[16px] border p-3", isNew ? "border-iris/30 bg-iris-soft/40" : "border-line bg-card")}>
            <div className="grid grid-cols-[minmax(0,1fr)_118px_auto] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_150px_auto]">
              <label className="grid min-w-0 gap-1">
                <span className="text-[0.8rem] font-semibold text-ink-2">Bahan {i + 1}</span>
                <select
                  className="input !min-h-[46px] truncate"
                  aria-label={`Bahan ${i + 1}`}
                  value={l.material_id}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === NEW) upd(l.key, { material_id: NEW, open: true, nw: l.nw ?? { name: "", color: "", unit: "", price: null, stock: null, min: null } });
                    else upd(l.key, { material_id: v, open: false });
                  }}
                >
                  <option value="" disabled>Pilih bahan…</option>
                  {mats.map((m) => (
                    <option key={m.id} value={m.id} disabled={taken.has(m.id) && m.id !== l.material_id}>
                      {matLabel(m)} · stok {m.qty} {m.unit}
                    </option>
                  ))}
                  {canNew && <option value={NEW}>＋ Bahan baru (belum ada di Persediaan)</option>}
                </select>
              </label>
              <label className="grid gap-1">
                <span className="text-[0.8rem] font-semibold text-ink-2" title="Banyaknya bahan ini yang habis untuk membuat 1 produk">Dipakai / 1 produk</span>
                <span className="flex min-h-[46px] items-center rounded-[14px] border border-line-2 bg-card focus-within:border-iris focus-within:ring-2 focus-within:ring-iris/20">
                  <NumInput
                    decimal
                    aria-label={`Jumlah bahan ${i + 1} per buah`}
                    value={l.qty}
                    onChange={(n) => upd(l.key, { qty: n })}
                    placeholder="0"
                    className="!min-h-0 min-w-0 flex-1 !border-0 !bg-transparent !shadow-none !ring-0 !outline-none"
                  />
                  {unit && <span className="shrink-0 pr-3 text-[0.82rem] text-ink-3">{unit}</span>}
                </span>
              </label>
              <button
                type="button"
                className="btn btn-icon btn-sm mb-1 text-ink-3 hover:bg-bad-soft hover:text-bad"
                aria-label={`Hapus bahan ${i + 1}`}
                title="Hapus bahan"
                onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
              >
                <Trash2 size={17} />
              </button>
            </div>
            {l.qty ? (
              <p className="mt-1.5 text-[0.8rem] text-ink-3">
                1 produk memakai {l.qty} {unit || "satuan"}
                {showCost && linePrice(l, mats) > 0 && (
                  <>
                    {" "}× {rupiah(linePrice(l, mats))}/{unit || "satuan"} = <b className="text-ink-2">{rupiah(Math.round(l.qty * linePrice(l, mats)))}</b>
                  </>
                )}
                {stockMat ? ` · stok cukup untuk ±${Math.floor(stockMat.qty / l.qty)} produk` : ""}
              </p>
            ) : null}

            {isNew && l.nw && (
              <div className="mt-3">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 text-left text-[0.88rem] font-semibold text-iris"
                  onClick={() => upd(l.key, { open: !l.open })}
                  aria-expanded={!!l.open}
                >
                  <PackagePlus size={16} />
                  <span className="min-w-0 flex-1 truncate">
                    {l.nw.name.trim() ? `Bahan baru: ${titleCase(l.nw.name)}` : "Bahan baru: lengkapi info persediaannya"}
                  </span>
                  {miss.length ? (
                    <span className="rounded-full bg-marigold-soft px-2 py-0.5 text-[0.75rem] text-ink">{miss.length} isian lagi</span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-teal-soft px-2 py-0.5 text-[0.75rem] text-teal"><Check size={12} /> lengkap</span>
                  )}
                  <ChevronDown size={16} className={cx("transition-transform", l.open && "rotate-180")} />
                </button>
                {!l.open && !miss.length && (
                  <p className="mt-1 pl-6 text-[0.82rem] text-ink-2">
                    Stok {l.nw.stock} {l.nw.unit}
                    {l.nw.price ? ` · ${rupiah(l.nw.price)}/${l.nw.unit}` : ""} · batas aman {l.nw.min ?? 0} {l.nw.unit}
                  </p>
                )}
                {l.open && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Nama bahan" required>
                      <input className="input" value={l.nw.name} onChange={(e) => updNew(l, { name: e.target.value })} maxLength={60} placeholder="Kain yelvo" />
                    </Field>
                    <Field label="Warna" hint="Boleh kosong.">
                      <input className="input" value={l.nw.color} onChange={(e) => updNew(l, { color: e.target.value })} maxLength={40} placeholder="krem" />
                    </Field>
                    <Field label="Satuan" required>
                      <OptionSelect value={l.nw.unit} onChange={(v) => updNew(l, { unit: v })} options={units.options} onAdd={units.onAdd} onDelete={units.onDelete} addLabel="Tambah satuan baru" />
                    </Field>
                    <Field label={`Harga beli 1 ${l.nw.unit || "satuan"} bahan (Rp)`} hint="Harga saat kamu membeli bahan ini di toko, bukan harga jual produk. Boleh dikosongkan dulu.">
                      <NumInput value={l.nw.price} onChange={(n) => updNew(l, { price: n })} placeholder="7000" />
                    </Field>
                    <Field label="Stok bahan sekarang" required hint="Berapa banyak bahan ini yang kamu punya saat ini.">
                      <NumInput decimal value={l.nw.stock} onChange={(n) => updNew(l, { stock: n })} placeholder="0" />
                    </Field>
                    <Field label="Batas aman" hint={l.qty ? `Saran: ${Math.round(l.qty * 3 * 100) / 100} (cukup untuk 3 buah).` : "Diberi tanda kalau stok di bawah angka ini."}>
                      <NumInput decimal value={l.nw.min} onChange={(n) => updNew(l, { min: n })} placeholder={l.qty ? String(Math.round(l.qty * 3 * 100) / 100) : "1"} />
                    </Field>
                    <div className="flex justify-end sm:col-span-2">
                      <button type="button" className="btn btn-soft btn-sm" disabled={miss.length > 0} onClick={() => upd(l.key, { open: false })}>
                        <Check size={15} /> {miss.length ? `Isi ${miss.join(", ")}` : "Selesai, lipat"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-soft btn-sm" onClick={() => setLines((ls) => [...ls, newLine()])}>
          <Plus size={16} /> Tambah bahan
        </button>
        {showCost && lines.some(lineOk) && (
          <span className="text-[0.88rem] text-ink-2">
            Biaya bahan per buah ≈ <b className="text-ink tabular">{rupiah(Math.round(recipeCost(lines, mats)))}</b>
          </span>
        )}
      </div>
      {!canNew && (
        <p className="flex items-center gap-1.5 text-[0.82rem] text-ink-3">
          <Info size={14} /> Bahan baru hanya bisa ditambahkan oleh yang punya akses Persediaan.
        </p>
      )}
    </div>
  );
}
