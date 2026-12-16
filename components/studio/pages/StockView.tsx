"use client";
import { optLabel } from "@/lib/options";
import { useT } from "@/components/common/Lang";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Minus, ShoppingBag, Pencil, Trash2, PackageOpen, Wrench, Search, AlertTriangle, Boxes, Wallet } from "lucide-react";
import type { Material } from "@/lib/types";
import { rupiah } from "@/lib/format";
import { saveMaterial, adjustMaterial, deleteMaterial } from "@/lib/actions/studio";
import { PageHeader, HowTo, Empty, Modal, Field, Badge, Stat, Segmented, OptionSelect, useToast, useConfirm, YarnLoader, cx } from "@/components/ui";
import { useAccess } from "@/components/studio/access";
import { useOptions, type Opt } from "@/components/studio/hooks/useOptions";

const SWATCH: Record<string, string> = {
  merah: "#C4523A", biru: "#3D6FA8", "biru laut": "#2F5D8A", hijau: "#4C7A5C", kuning: "#E0B13E", putih: "#F4F1EA", hitam: "#2A2F3D",
  pink: "#E7A5B6", "merah muda": "#E7A5B6", ungu: "#8A6BB8", cokelat: "#8C6141", coklat: "#8C6141", krem: "#E9DCC3", abu: "#A2A5AD",
  red: "#C4523A", blue: "#3D6FA8", green: "#4C7A5C", yellow: "#E0B13E", white: "#F4F1EA", black: "#2A2F3D", purple: "#8A6BB8", brown: "#8C6141", cream: "#E9DCC3", grey: "#A2A5AD", gray: "#A2A5AD", orange: "#E08A3C", silver: "#C9CDD3",
  oranye: "#E08A3C", tosca: "#3FA39A", mint: "#A8D8C4", salem: "#EFA18A", navy: "#25345A", perak: "#C9CDD3", lilac: "#C3B1E1", peach: "#F6C1A0",
};
const swatch = (c: string) => SWATCH[c.toLowerCase().trim()] ?? "#D9CBE0";
const fmtQty = (n: number) => (Math.round(Number(n) * 100) / 100).toLocaleString("id-ID");

type Adjust = { m: Material; mode: "pakai" | "tambah" | "beli" };

export function StockView({ materials, units }: { materials: Material[]; units: Opt[] }) {
  const t = useT();
  const access = useAccess();
  const canManage = access.can("persediaan.kelola");
  const canUse = access.can("persediaan.pakai");
  const canBuy = access.can("persediaan.kulakan");
  const unitOpts = useOptions("satuan", units);
  const [edit, setEdit] = useState<Partial<Material> | null>(null);
  const [adj, setAdj] = useState<Adjust | null>(null);
  const [tab, setTab] = useState<"semua" | "bahan" | "alat" | "habis">("semua");
  const [term, setTerm] = useState("");
  const [busyId, setBusyId] = useState("");
  const router = useRouter();
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();

  const low = materials.filter((m) => Number(m.qty) <= Number(m.min_qty));
  const value = materials.reduce((s, m) => s + Number(m.qty) * m.price_per_unit, 0);
  const list = materials.filter(
    (m) =>
      (tab === "semua" || (tab === "habis" ? Number(m.qty) <= Number(m.min_qty) : m.kind === tab)) &&
      (!term.trim() || `${m.name} ${m.color}`.toLowerCase().includes(term.trim().toLowerCase()))
  );

  const quick = async (m: Material, delta: number) => {
    setBusyId(m.id);
    const r = await adjustMaterial(m.id, delta, false);
    setBusyId("");
    if (!r.ok) return toast(r.error, "bad");
    router.refresh();
  };
  const remove = async (m: Material) => {
    if (!(await ask(t(`Hapus "${m.name}${m.color ? " " + m.color : ""}" dari persediaan?`, `Remove "${m.name}${m.color ? " " + m.color : ""}" from inventory?`)))) return;
    const r = await deleteMaterial(m.id);
    if (!r.ok) return toast(r.error, "bad");
    toast(t("Barang dihapus", "Item removed"));
    router.refresh();
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow={t("Lemari bahan & alat", "Materials & tools cupboard")}
        accent="#5B4BB5"
        title={t("Persediaan", "Inventory")}
        desc={t("Catat bahan (kain, benang, lilin, kayu, kemasan) dan alat (gunting, jarum, kuas, cetakan). Kamu diberi tanda saat stok hampir habis.", "Record materials (fabric, yarn, wax, wood, packaging) and tools (scissors, needles, brushes, moulds). You'll get a warning when stock runs low.")}
        action={
          canManage && (
            <button className="btn btn-primary" onClick={() => setEdit({ kind: "bahan", unit: "gulung", qty: 0, min_qty: 2, price_per_unit: 0 })}>
              <Plus size={19} />{t(" Tambah barang", " Add item")}
            </button>
          )
        }
      />
      <HowTo
        id="persediaan"
        steps={[
          canManage && <>{t("Tambahkan barang, pilih jenisnya ", "Add an item and choose its type: ")}<b>{t("Bahan", "Material")}</b>{t(" (habis dipakai) atau ", " (used up) or ")}<b>{t("Alat", "Tool")}</b>{t(" (dipakai berulang).", " (used again and again).")}</>,
          canManage ? <>{t("Isi ", "Set a ")}<b>{t("batas aman", "safe level")}</b>{t(". Kalau stok sama atau di bawah angka itu, barang ditandai “hampir habis”.", ". When stock is at or below that number, the item is marked “running low”.")}</> : <>{t("Kalau stok sama atau di bawah batas aman, barang ditandai ", "When stock is at or below its safe level, the item is marked ")}<b>{t("hampir habis", "running low")}</b>.</>,
          canUse && <>{t("Pakai tombol ", "Use the ")}<b>−</b> / <b>+</b>{t(" saat memakai bahan.", " buttons when you use materials.")}</>,
          canBuy && <>{t("Tekan ", "Press ")}<b>{t("Beli", "Buy")}</b>{t(" saat kulakan: pengeluarannya masuk Keuangan otomatis.", " when restocking: the expense goes into Finance automatically.")}</>,
        ]}
      />
      <div className="mb-6 grid gap-4 @3xl:grid-cols-3">
        <Stat label={t("Jumlah barang", "Number of items")} value={materials.length} tone="iris" icon={<Boxes size={20} />} hint={t(`${materials.filter((m) => m.kind === "bahan").length} bahan · ${materials.filter((m) => m.kind === "alat").length} alat`, `${materials.filter((m) => m.kind === "bahan").length} materials · ${materials.filter((m) => m.kind === "alat").length} tools`)} />
        <Stat label={t("Hampir habis", "Running low")} value={low.length} tone={low.length ? "warn" : "teal"} icon={<AlertTriangle size={20} />} hint={low.length ? t("Segera beli lagi", "Buy more soon") : t("Semua aman", "All good")} />
        {(canBuy || canManage) && <Stat label={t("Perkiraan nilai stok", "Estimated stock value")} value={rupiah(value)} tone="marigold" icon={<Wallet size={20} />} hint={t("Jumlah × harga per satuan", "Quantity × price per unit")} />}
      </div>

      {materials.length === 0 ? (
        <Empty
          title={t("Lemari masih kosong", "The cupboard is still empty")}
          desc={t("Tambahkan bahan baku, kemasan, atau alat yang kamu punya.", "Add the raw materials, packaging, or tools you have.")}
          action={canManage ? <button className="btn btn-primary" onClick={() => setEdit({ kind: "bahan", unit: "gulung", qty: 0, min_qty: 2, price_per_unit: 0 })}><Plus size={18} />{t(" Tambah barang", " Add item")}</button> : undefined}
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Segmented
              label={t("Saring", "Filter")}
              value={tab}
              onChange={setTab}
              options={[
                { value: "semua", label: t(`Semua (${materials.length})`, `All (${materials.length})`) },
                { value: "bahan", label: t("Bahan", "Materials") },
                { value: "alat", label: t("Alat", "Tools") },
                { value: "habis", label: <>{t("Hampir habis ", "Running low ")}{low.length > 0 && <span className="rounded-full bg-warn px-1.5 text-[0.75rem] text-white">{low.length}</span>}</> },
              ]}
            />
            <label className="relative ml-auto w-full @xl:w-[260px]">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
              <input className="input !min-h-[42px] py-1.5 pl-9" placeholder={t("Cari barang…", "Search items…")} value={term} onChange={(e) => setTerm(e.target.value)} aria-label={t("Cari barang", "Search items")} />
            </label>
          </div>
          {list.length === 0 ? (
            <p className="card p-8 text-center text-ink-2">{t("Tidak ada barang yang cocok.", "No items match.")}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
              {list.map((m) => {
                const isLow = Number(m.qty) <= Number(m.min_qty);
                const pct = Math.min(100, (Number(m.qty) / Math.max(Number(m.min_qty) * 3, 1)) * 100);
                return (
                  <article key={m.id} className={cx("card flex min-w-0 flex-col p-5 [overflow-wrap:anywhere] max-[360px]:p-4", isLow && "border-warn/40")}>
                    <div className="flex items-start gap-3.5">
                      {m.kind === "alat" ? (
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-iris-soft text-iris"><Wrench size={22} /></span>
                      ) : (
                        <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full shadow-inner" style={{ background: swatch(m.color) }}>
                          <span className="absolute inset-[7px] rounded-full border-2 border-dashed border-white/50" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="leading-snug font-semibold">{m.name}</h3>
                        <p className="text-[0.88rem] text-ink-3">
                          {m.kind === "alat" ? t("Alat", "Tool") : t("Bahan", "Material")}
                          {m.color && ` · ${m.color}`}
                          {m.price_per_unit > 0 && ` · ${rupiah(m.price_per_unit)}/${optLabel(m.unit, t.lang)}`}
                        </p>
                      </div>
                      {isLow && <Badge tone="warn">{t("Hampir habis", "Running low")}</Badge>}
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-3">
                      <p className="font-display text-[2rem] leading-none tabular">
                        {fmtQty(m.qty)} <span className="font-sans text-[0.95rem] text-ink-2">{optLabel(m.unit, t.lang)}</span>
                      </p>
                      <p className="text-[0.82rem] text-ink-3">{t("batas aman ", "safe level ")}{fmtQty(m.min_qty)}</p>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-2">
                      <div className={cx("h-full rounded-full transition-all", isLow ? "bg-warn" : "bg-teal")} style={{ width: `${Math.max(3, pct)}%` }} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {canUse && (
                        <div className="flex items-center rounded-[12px] border border-line">
                          <button className="grid h-10 w-10 place-items-center rounded-l-[12px] hover:bg-paper-2 disabled:opacity-40" aria-label={t(`Kurangi 1 ${optLabel(m.unit, t.lang)}`, `Decrease by 1 ${optLabel(m.unit, t.lang)}`)} disabled={busyId === m.id || Number(m.qty) <= 0} onClick={() => quick(m, -1)}>
                            <Minus size={16} />
                          </button>
                          <button className="h-10 border-x border-line px-3 text-[0.86rem] font-semibold hover:bg-paper-2" onClick={() => setAdj({ m, mode: "pakai" })} title={t("Ubah jumlah dengan angka", "Change quantity with a number")}>
                            {busyId === m.id ? <YarnLoader size={16} /> : t("Ubah", "Edit")}
                          </button>
                          <button className="grid h-10 w-10 place-items-center rounded-r-[12px] hover:bg-paper-2" aria-label={t(`Tambah 1 ${optLabel(m.unit, t.lang)}`, `Increase by 1 ${optLabel(m.unit, t.lang)}`)} disabled={busyId === m.id} onClick={() => quick(m, 1)}>
                            <Plus size={16} />
                          </button>
                        </div>
                      )}
                      {canBuy && (
                        <button className="btn btn-soft btn-sm" onClick={() => setAdj({ m, mode: "beli" })}>
                          <ShoppingBag size={15} />{t(" Beli", " Buy")}
                        </button>
                      )}
                      <div className="ml-auto flex gap-1">
                        {canManage && (
                          <button className="btn btn-xs btn-icon btn-ghost" aria-label={t("Ubah barang", "Edit item")} title={t("Ubah data barang", "Edit item details")} onClick={() => setEdit(m)}>
                            <Pencil size={15} />
                          </button>
                        )}
                        {canManage && (
                          <button className="btn btn-xs btn-icon text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={t("Hapus barang", "Delete item")} title={t("Hapus", "Delete")} onClick={() => remove(m)}>
                            <Trash2 size={15} />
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
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? t("Ubah barang", "Edit item") : t("Barang baru", "New item")} desc={t("Kolom bertanda * wajib diisi.", "Fields marked * are required.")}>
        {edit && (
          <MaterialForm
            key={edit.id ?? "new"}
            initial={edit}
            unitOpts={unitOpts}
            onDone={() => {
              setEdit(null);
              toast(t("Persediaan tersimpan", "Inventory saved"));
              router.refresh();
            }}
          />
        )}
      </Modal>
      <Modal open={!!adj} onClose={() => setAdj(null)} title={adj ? `${adj.m.name}${adj.m.color ? " " + adj.m.color : ""}` : ""} desc={adj ? t(`Stok sekarang ${fmtQty(adj.m.qty)} ${optLabel(adj.m.unit, t.lang)}`, `Current stock ${fmtQty(adj.m.qty)} ${optLabel(adj.m.unit, t.lang)}`) : ""}>
        {adj && (
          <AdjustForm
            key={adj.m.id + adj.mode}
            adj={adj}
            canUse={canUse}
            canBuy={canBuy}
            onDone={(msg) => {
              setAdj(null);
              toast(msg);
              router.refresh();
            }}
          />
        )}
      </Modal>
      {confirmNode}
    </div>
  );
}

function MaterialForm({ initial, unitOpts, onDone }: { initial: Partial<Material>; unitOpts: ReturnType<typeof useOptions>; onDone: () => void }) {
  const t = useT();
  const [kind, setKind] = useState<"bahan" | "alat">(initial.kind ?? "bahan");
  const [unit, setUnit] = useState(initial.unit ?? (kind === "alat" ? "buah" : "gulung"));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <form
      className="grid gap-5"
      action={async (fd) => {
        fd.set("kind", kind);
        fd.set("unit", unit);
        if (initial.id) fd.set("id", initial.id);
        setBusy(true);
        const r = await saveMaterial(fd);
        setBusy(false);
        if (!r.ok) return setErr(r.error);
        onDone();
      }}
    >
      <Field label={t("Jenis barang", "Item type")} hint={kind === "bahan" ? t("Bahan habis dipakai saat membuat produk.", "Materials get used up when making products.") : t("Alat dipakai berulang kali, mis. gunting, jarum, atau cetakan.", "Tools are used again and again, e.g. scissors, needles, or moulds.")}>
        <Segmented
          label={t("Jenis barang", "Item type")}
          className="w-full [&>button]:flex-1"
          value={kind}
          onChange={setKind}
          options={[
            { value: "bahan", label: <><PackageOpen size={15} />{t(" Bahan", " Material")}</> },
            { value: "alat", label: <><Wrench size={15} />{t(" Alat", " Tool")}</> },
          ]}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("Nama barang", "Item name")} required className={kind === "alat" ? "sm:col-span-2" : ""}>
          <input name="name" className="input" defaultValue={initial.name} maxLength={60} required placeholder={kind === "bahan" ? t("Kain katun", "Cotton fabric") : t("Gunting kain", "Fabric scissors")} />
        </Field>
        {kind === "bahan" ? (
          <Field label={t("Warna", "Colour")} hint={t("Boleh kosong.", "Optional.")}>
            <input name="color" className="input" defaultValue={initial.color} maxLength={40} placeholder="krem" />
          </Field>
        ) : (
          <input type="hidden" name="color" value={initial.color ?? ""} />
        )}
        <Field label={t("Satuan", "Unit")} hint={t("Tidak ada di daftar? Tambah satuan sendiri.", "Not in the list? Add your own unit.")}>
          <OptionSelect value={unit} onChange={setUnit} options={unitOpts.options} onAdd={unitOpts.onAdd} onDelete={unitOpts.onDelete} addLabel={t("Tambah satuan baru", "Add a new unit")} />
        </Field>
        <Field label={t("Harga per satuan (Rp)", "Price per unit (Rp)")} hint={t("Dipakai untuk menghitung biaya saat kulakan.", "Used to calculate the cost when restocking.")}>
          <input name="price_per_unit" className="input tabular" inputMode="numeric" defaultValue={initial.price_per_unit || ""} placeholder="15000" />
        </Field>
        <Field label={t("Jumlah sekarang", "Current quantity")} required>
          <input name="qty" className="input tabular" inputMode="decimal" defaultValue={initial.qty ?? 0} required />
        </Field>
        <Field label={t("Batas aman", "Safe level")} hint={t("Diberi tanda kalau stok sama atau di bawah angka ini.", "You'll get a warning when stock is at or below this number.")}>
          <input name="min_qty" className="input tabular" inputMode="decimal" defaultValue={initial.min_qty ?? 1} />
        </Field>
      </div>
      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy}>{busy ? <YarnLoader /> : t("Simpan", "Save")}</button>
      </div>
    </form>
  );
}

function AdjustForm({ adj, canUse, canBuy, onDone }: { adj: Adjust; canUse: boolean; canBuy: boolean; onDone: (msg: string) => void }) {
  const t = useT();
  const { m } = adj;
  const modes = [
    ...(canUse ? [{ value: "pakai" as const, label: t("Pakai", "Use") }, { value: "tambah" as const, label: t("Tambah", "Add") }] : []),
    ...(canBuy ? [{ value: "beli" as const, label: t("Beli / kulakan", "Buy / restock") }] : []),
  ];
  const [mode, setMode] = useState<Adjust["mode"]>(modes.some((x) => x.value === adj.mode) ? adj.mode : modes[0]?.value ?? "pakai");
  const [amount, setAmount] = useState("1");
  const [cost, setCost] = useState(String(m.price_per_unit || ""));
  const [costTouched, setCostTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const n = Number(amount.replace(",", ".")) || 0;
  const after = mode === "pakai" ? Math.max(0, Number(m.qty) - n) : Number(m.qty) + n;

  const submit = async () => {
    setBusy(true);
    const r = await adjustMaterial(m.id, mode === "pakai" ? -n : n, mode === "beli", mode === "beli" ? Number(cost) || 0 : undefined);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(mode === "beli" ? t("Kulakan tercatat, pengeluaran masuk ke Keuangan", "Restock recorded, expense added to Finance") : t("Stok diperbarui", "Stock updated"));
  };

  return (
    <div className="grid gap-5">
      {modes.length > 1 && <Segmented label={t("Jenis perubahan", "Type of change")} className="w-full [&>button]:flex-1" value={mode} onChange={setMode} options={modes} />}
      <p className="text-[0.92rem] text-ink-2">
        {mode === "pakai" && t("Kurangi stok karena dipakai membuat produk.", "Reduce stock because it was used to make products.")}
        {mode === "tambah" && t("Tambah stok tanpa mencatat uang keluar (mis. dapat hadiah atau salah hitung).", "Add stock without recording money spent (e.g. a gift or a miscount).")}
        {mode === "beli" && t("Tambah stok dan catat uang yang keluar untuk membelinya di Keuangan.", "Add stock and record the money spent on it in Finance.")}
      </p>
      <Field label={t(`Jumlah (${optLabel(m.unit, t.lang)})`, `Quantity (${optLabel(m.unit, t.lang)})`)}>
        <input
          className="input tabular"
          inputMode="decimal"
          value={amount}
          autoFocus
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9.,]/g, "");
            setAmount(v);
            if (!costTouched) setCost(String(Math.round((Number(v.replace(",", ".")) || 0) * m.price_per_unit) || ""));
          }}
        />
      </Field>
      {mode === "beli" && (
        <Field label={t("Total uang yang dibayar (Rp)", "Total amount paid (Rp)")} hint={t("Terisi otomatis dari harga per satuan. Ubah kalau harganya berbeda.", "Filled in automatically from the price per unit. Change it if the price was different.")}>
          <input
            className="input tabular"
            inputMode="numeric"
            value={cost}
            onChange={(e) => {
              setCostTouched(true);
              setCost(e.target.value.replace(/[^0-9]/g, ""));
            }}
          />
        </Field>
      )}
      <p className="rounded-[14px] bg-paper-2 px-4 py-3 text-[0.95rem]">
        {t("Stok menjadi ", "Stock becomes ")}<b className="tabular">{fmtQty(after)} {optLabel(m.unit, t.lang)}</b>
      </p>
      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy || n <= 0} onClick={submit}>
          {busy ? <YarnLoader /> : t("Simpan", "Save")}
        </button>
      </div>
    </div>
  );
}
