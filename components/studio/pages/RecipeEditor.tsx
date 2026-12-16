"use client";
import { useT } from "@/components/common/Lang";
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
  if (n.name.trim().length < 2) miss.push("name");
  if (!n.unit) miss.push("unit");
  if (n.stock === null) miss.push("stock");
  return miss;
}
const MISS: Record<string, [string, string]> = { name: ["nama", "name"], unit: ["satuan", "unit"], stock: ["jumlah sekarang", "current stock"] };

const UNIT_ALIAS: Record<string, string> = {
  m: "meter", mtr: "meter", meter: "meter", cm: "cm", yard: "yard", yd: "yard",
  g: "gram", gr: "gram", gram: "gram", kg: "kg", ons: "ons",
  pcs: "pcs", pc: "pcs", buah: "buah", bh: "buah", biji: "buah", helai: "helai", lembar: "lembar", lbr: "lembar",
  gulung: "gulung", glg: "gulung", roll: "gulung", set: "set", pasang: "pasang", psg: "pasang", botol: "botol", ml: "ml", liter: "liter", l: "liter",
};

/**
 * Orang sering menulis takaran di nama bahan, mis. "Kain Minky Putih 0,25 M".
 * Pisahkan jadi nama bersih + jumlah dipakai + satuan supaya isiannya rapi.
 */
export function splitNameQty(name: string): { name: string; qty: number; unit: string } | null {
  const m = name.trim().match(/^(.*?\S)\s+(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)?\.?$/);
  if (!m) return null;
  // Hanya bila satuannya ikut ditulis, supaya "Benang No 3" tidak salah dipisah.
  const unit = m[3] ? UNIT_ALIAS[m[3].toLowerCase()] : "";
  if (!unit) return null;
  const qty = Number(m[2].replace(",", "."));
  if (!(qty > 0) || m[1].trim().length < 2) return null;
  return { name: m[1].trim(), qty, unit };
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
  const t = useT();
  const upd = (key: string, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));
  const updNew = (l: Line, p: Partial<NewMat>) => upd(l.key, { nw: { ...(l.nw as NewMat), ...p } });
  /** Pindahkan takaran yang tertulis di nama bahan ke kolom "Dipakai / 1 produk". */
  const tidyName = (l: Line, extra: Partial<Line> = {}) => {
    const sp = l.nw ? splitNameQty(l.nw.name) : null;
    if (!sp || !l.nw) return upd(l.key, extra);
    upd(l.key, {
      ...extra,
      qty: l.qty && l.qty > 0 ? l.qty : sp.qty,
      nw: { ...l.nw, name: sp.name, unit: l.nw.unit || sp.unit },
    });
    if (sp.unit && !l.nw.unit && !units.options.some((o) => o.name === sp.unit)) units.onAdd?.(sp.unit);
  };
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
                <span className="text-[0.8rem] font-semibold text-ink-2">{t("Bahan ", "Material ")}{i + 1}</span>
                <select
                  className="input !min-h-[46px] truncate"
                  aria-label={t(`Bahan ${i + 1}`, `Material ${i + 1}`)}
                  value={l.material_id}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === NEW) upd(l.key, { material_id: NEW, open: true, nw: l.nw ?? { name: "", color: "", unit: "", price: null, stock: null, min: null } });
                    else upd(l.key, { material_id: v, open: false });
                  }}
                >
                  <option value="" disabled>{t("Pilih bahan…", "Choose a material…")}</option>
                  {mats.map((m) => (
                    <option key={m.id} value={m.id} disabled={taken.has(m.id) && m.id !== l.material_id}>
                      {matLabel(m)}{t(" · stok ", " · stock ")}{m.qty} {m.unit}
                    </option>
                  ))}
                  {canNew && (
                    <option value={NEW}>
                      {isNew && l.nw && l.nw.name.trim().length >= 2
                        ? `${titleCase(matLabel({ name: l.nw.name.trim(), color: l.nw.color.trim() }))}${t(" · baru", " · new")}`
                        : t("＋ Bahan baru (belum ada di Persediaan)", "＋ New material (not in Inventory yet)")}
                    </option>
                  )}
                </select>
              </label>
              <label className="grid gap-1">
                <span className="text-[0.8rem] font-semibold text-ink-2" title={t("Banyaknya bahan ini yang habis untuk membuat 1 produk", "How much of this material is used up to make 1 product")}>{t("Dipakai / 1 produk", "Used / 1 product")}</span>
                <span className={cx("flex min-h-[46px] items-center rounded-[14px] border bg-card focus-within:border-iris focus-within:ring-2 focus-within:ring-iris/20", l.material_id && !(l.qty && l.qty > 0) ? "border-marigold" : "border-line-2")}>
                  <NumInput
                    decimal
                    aria-label={t(`Jumlah bahan ${i + 1} per buah`, `Quantity of material ${i + 1} per piece`)}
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
                aria-label={t(`Hapus bahan ${i + 1}`, `Delete material ${i + 1}`)}
                title={t("Hapus bahan", "Delete material")}
                onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
              >
                <Trash2 size={17} />
              </button>
            </div>
            {l.material_id && !(l.qty && l.qty > 0) && (
              <p className="mt-1.5 text-[0.8rem] font-medium text-ink-2">
                {t(`Isi "Dipakai / 1 produk": berapa ${unit || "banyak"} bahan ini habis untuk membuat 1 produk.`, `Fill in "Used / 1 product": how ${unit ? `many ${unit}` : "much"} of this material goes into 1 product.`)}
              </p>
            )}
            {l.qty ? (
              <p className="mt-1.5 text-[0.8rem] text-ink-3">
                {t("1 produk memakai ", "1 product uses ")}{l.qty} {unit || t("satuan", "unit")}
                {showCost && linePrice(l, mats) > 0 && (
                  <>
                    {" "}× {rupiah(linePrice(l, mats))}/{unit || t("satuan", "unit")} = <b className="text-ink-2">{rupiah(Math.round(l.qty * linePrice(l, mats)))}</b>
                  </>
                )}
                {stockMat ? t(` · stok cukup untuk ±${Math.floor(stockMat.qty / l.qty)} produk`, ` · stock is enough for ±${Math.floor(stockMat.qty / l.qty)} products`) : ""}
              </p>
            ) : null}

            {isNew && l.nw && (
              <div className="mt-3">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 text-left text-[0.88rem] font-semibold text-iris"
                  onClick={() => (l.open ? tidyName(l, { open: false }) : upd(l.key, { open: true }))}
                  aria-expanded={!!l.open}
                >
                  <PackagePlus size={16} />
                  <span className="min-w-0 flex-1 truncate">
                    {l.nw.name.trim() ? t(`Bahan baru: ${titleCase(l.nw.name)}`, `New material: ${titleCase(l.nw.name)}`) : t("Bahan baru: lengkapi info persediaannya", "New material: complete its inventory info")}
                  </span>
                  {miss.length ? (
                    <span className="rounded-full bg-marigold-soft px-2 py-0.5 text-[0.75rem] text-ink">{miss.length}{t(" isian lagi", " more to fill")}</span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-teal-soft px-2 py-0.5 text-[0.75rem] text-teal"><Check size={12} />{t(" lengkap", " complete")}</span>
                  )}
                  <ChevronDown size={16} className={cx("transition-transform", l.open && "rotate-180")} />
                </button>
                {!l.open && !miss.length && (
                  <p className="mt-1 pl-6 text-[0.82rem] text-ink-2">
                    {t("Stok ", "Stock ")}{l.nw.stock} {l.nw.unit}
                    {l.nw.price ? ` · ${rupiah(l.nw.price)}/${l.nw.unit}` : ""}{t(" · batas aman ", " · safe level ")}{l.nw.min ?? Math.round((l.qty ?? 0) * 3 * 100) / 100} {l.nw.unit}
                  </p>
                )}
                {l.open && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label={t("Nama bahan", "Material name")} required>
                      <input className="input" value={l.nw.name} onChange={(e) => updNew(l, { name: e.target.value })} onBlur={() => tidyName(l)} maxLength={60} placeholder={t("Kain yelvo", "Velboa fabric")} />
                    </Field>
                    <Field label={t("Warna", "Colour")} hint={t("Boleh kosong.", "Optional.")}>
                      <input className="input" value={l.nw.color} onChange={(e) => updNew(l, { color: e.target.value })} maxLength={40} placeholder="krem" />
                    </Field>
                    <Field label={t("Satuan", "Unit")} required>
                      <OptionSelect value={l.nw.unit} onChange={(v) => updNew(l, { unit: v })} options={units.options} onAdd={units.onAdd} onDelete={units.onDelete} addLabel={t("Tambah satuan baru", "Add a new unit")} />
                    </Field>
                    <Field label={t(`Harga beli 1 ${l.nw.unit || "satuan"} bahan (Rp)`, `Purchase price of 1 ${l.nw.unit || "unit"} of material (Rp)`)} hint={t("Harga saat kamu membeli bahan ini di toko, bukan harga jual produk. Boleh dikosongkan dulu.", "The price you pay when buying this material at the store, not the product's selling price. Can be left empty for now.")}>
                      <NumInput value={l.nw.price} onChange={(n) => updNew(l, { price: n })} placeholder="7000" />
                    </Field>
                    <Field label={t("Stok bahan sekarang", "Current material stock")} required hint={t("Berapa banyak bahan ini yang kamu punya saat ini.", "How much of this material you have right now.")}>
                      <NumInput decimal value={l.nw.stock} onChange={(n) => updNew(l, { stock: n })} placeholder="0" />
                    </Field>
                    <Field label={t("Batas aman", "Safe level")} hint={l.qty ? t(`Saran: ${Math.round(l.qty * 3 * 100) / 100} (cukup untuk 3 buah).`, `Suggestion: ${Math.round(l.qty * 3 * 100) / 100} (enough for 3 pieces).`) : t("Diberi tanda kalau stok di bawah angka ini.", "You'll get a warning when stock drops below this number.")}>
                      <NumInput decimal value={l.nw.min} onChange={(n) => updNew(l, { min: n })} placeholder={l.qty ? String(Math.round(l.qty * 3 * 100) / 100) : "1"} />
                    </Field>
                    <div className="flex justify-end sm:col-span-2">
                      <button type="button" className="btn btn-soft btn-sm" disabled={miss.length > 0} onClick={() => tidyName(l, { open: false })}>
                        <Check size={15} /> {miss.length ? t(`Isi ${miss.map((k) => MISS[k][0]).join(", ")}`, `Fill in ${miss.map((k) => MISS[k][1]).join(", ")}`) : t("Selesai, lipat", "Done, collapse")}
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
          <Plus size={16} />{t(" Tambah bahan", " Add material")}
        </button>
        {showCost && lines.some(lineOk) && (
          <span className="text-[0.88rem] text-ink-2">
            {t("Biaya bahan per buah ≈ ", "Material cost per piece ≈ ")}<b className="text-ink tabular">{rupiah(Math.round(recipeCost(lines, mats)))}</b>
          </span>
        )}
      </div>
      {!canNew && (
        <p className="flex items-center gap-1.5 text-[0.82rem] text-ink-3">
          <Info size={14} />{t(" Bahan baru hanya bisa ditambahkan oleh yang punya akses Persediaan.", " New materials can only be added by someone with Inventory access.")}
        </p>
      )}
    </div>
  );
}
