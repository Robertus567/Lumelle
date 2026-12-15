"use client";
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
  oranye: "#E08A3C", tosca: "#3FA39A", mint: "#A8D8C4", salem: "#EFA18A", navy: "#25345A", perak: "#C9CDD3", lilac: "#C3B1E1", peach: "#F6C1A0",
};
const swatch = (c: string) => SWATCH[c.toLowerCase().trim()] ?? "#D9CBE0";
const fmtQty = (n: number) => (Math.round(Number(n) * 100) / 100).toLocaleString("id-ID");

type Adjust = { m: Material; mode: "pakai" | "tambah" | "beli" };

export function StockView({ materials, units }: { materials: Material[]; units: Opt[] }) {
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
    if (!(await ask(`Hapus "${m.name}${m.color ? " " + m.color : ""}" dari persediaan?`))) return;
    const r = await deleteMaterial(m.id);
    if (!r.ok) return toast(r.error, "bad");
    toast("Barang dihapus");
    router.refresh();
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Lemari bahan & alat"
        accent="#5B4BB5"
        title="Persediaan"
        desc="Catat bahan (kain, benang, lilin, kayu, kemasan) dan alat (gunting, jarum, kuas, cetakan). Kamu diberi tanda saat stok hampir habis."
        action={
          canManage && (
            <button className="btn btn-primary" onClick={() => setEdit({ kind: "bahan", unit: "gulung", qty: 0, min_qty: 2, price_per_unit: 0 })}>
              <Plus size={19} /> Tambah barang
            </button>
          )
        }
      />
      <HowTo
        id="persediaan"
        steps={[
          <>Tambahkan barang, pilih jenisnya <b>Bahan</b> (habis dipakai) atau <b>Alat</b> (dipakai berulang).</>,
          <>Isi <b>batas aman</b>. Kalau stok sama atau di bawah angka itu, barang ditandai &ldquo;hampir habis&rdquo;.</>,
          <>Pakai tombol <b>−</b> / <b>+</b> saat memakai bahan. Tekan <b>Beli</b> saat kulakan: pengeluarannya masuk Keuangan otomatis.</>,
        ]}
      />
      <div className="mb-6 grid gap-4 @3xl:grid-cols-3">
        <Stat label="Jumlah barang" value={materials.length} tone="iris" icon={<Boxes size={20} />} hint={`${materials.filter((m) => m.kind === "bahan").length} bahan · ${materials.filter((m) => m.kind === "alat").length} alat`} />
        <Stat label="Hampir habis" value={low.length} tone={low.length ? "warn" : "teal"} icon={<AlertTriangle size={20} />} hint={low.length ? "Segera beli lagi" : "Semua aman"} />
        {(canBuy || canManage) && <Stat label="Perkiraan nilai stok" value={rupiah(value)} tone="marigold" icon={<Wallet size={20} />} hint="Jumlah × harga per satuan" />}
      </div>

      {materials.length === 0 ? (
        <Empty
          title="Lemari masih kosong"
          desc="Tambahkan bahan baku, kemasan, atau alat yang kamu punya."
          action={canManage ? <button className="btn btn-primary" onClick={() => setEdit({ kind: "bahan", unit: "gulung", qty: 0, min_qty: 2, price_per_unit: 0 })}><Plus size={18} /> Tambah barang</button> : undefined}
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <Segmented
              label="Saring"
              value={tab}
              onChange={setTab}
              options={[
                { value: "semua", label: `Semua (${materials.length})` },
                { value: "bahan", label: "Bahan" },
                { value: "alat", label: "Alat" },
                { value: "habis", label: <>Hampir habis {low.length > 0 && <span className="rounded-full bg-warn px-1.5 text-[0.75rem] text-white">{low.length}</span>}</> },
              ]}
            />
            <label className="relative ml-auto w-full @xl:w-[260px]">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
              <input className="input !min-h-[42px] py-1.5 pl-9" placeholder="Cari barang…" value={term} onChange={(e) => setTerm(e.target.value)} aria-label="Cari barang" />
            </label>
          </div>
          {list.length === 0 ? (
            <p className="card p-8 text-center text-ink-2">Tidak ada barang yang cocok.</p>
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
                          {m.kind === "alat" ? "Alat" : "Bahan"}
                          {m.color && ` · ${m.color}`}
                          {m.price_per_unit > 0 && ` · ${rupiah(m.price_per_unit)}/${m.unit}`}
                        </p>
                      </div>
                      {isLow && <Badge tone="warn">Hampir habis</Badge>}
                    </div>
                    <div className="mt-4 flex items-end justify-between gap-3">
                      <p className="font-display text-[2rem] leading-none tabular">
                        {fmtQty(m.qty)} <span className="font-sans text-[0.95rem] text-ink-2">{m.unit}</span>
                      </p>
                      <p className="text-[0.82rem] text-ink-3">batas aman {fmtQty(m.min_qty)}</p>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-2">
                      <div className={cx("h-full rounded-full transition-all", isLow ? "bg-warn" : "bg-teal")} style={{ width: `${Math.max(3, pct)}%` }} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {canUse && (
                        <div className="flex items-center rounded-[12px] border border-line">
                          <button className="grid h-10 w-10 place-items-center rounded-l-[12px] hover:bg-paper-2 disabled:opacity-40" aria-label={`Kurangi 1 ${m.unit}`} disabled={busyId === m.id || Number(m.qty) <= 0} onClick={() => quick(m, -1)}>
                            <Minus size={16} />
                          </button>
                          <button className="h-10 border-x border-line px-3 text-[0.86rem] font-semibold hover:bg-paper-2" onClick={() => setAdj({ m, mode: "pakai" })} title="Ubah jumlah dengan angka">
                            {busyId === m.id ? <YarnLoader size={16} /> : "Ubah"}
                          </button>
                          <button className="grid h-10 w-10 place-items-center rounded-r-[12px] hover:bg-paper-2" aria-label={`Tambah 1 ${m.unit}`} disabled={busyId === m.id} onClick={() => quick(m, 1)}>
                            <Plus size={16} />
                          </button>
                        </div>
                      )}
                      {canBuy && (
                        <button className="btn btn-soft btn-sm" onClick={() => setAdj({ m, mode: "beli" })}>
                          <ShoppingBag size={15} /> Beli
                        </button>
                      )}
                      <div className="ml-auto flex gap-1">
                        {canManage && (
                          <button className="btn btn-xs btn-icon btn-ghost" aria-label="Ubah barang" title="Ubah data barang" onClick={() => setEdit(m)}>
                            <Pencil size={15} />
                          </button>
                        )}
                        {canManage && (
                          <button className="btn btn-xs btn-icon text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label="Hapus barang" title="Hapus" onClick={() => remove(m)}>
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

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Ubah barang" : "Barang baru"} desc="Kolom bertanda * wajib diisi.">
        {edit && (
          <MaterialForm
            key={edit.id ?? "new"}
            initial={edit}
            unitOpts={unitOpts}
            onDone={() => {
              setEdit(null);
              toast("Persediaan tersimpan");
              router.refresh();
            }}
          />
        )}
      </Modal>
      <Modal open={!!adj} onClose={() => setAdj(null)} title={adj ? `${adj.m.name}${adj.m.color ? " " + adj.m.color : ""}` : ""} desc={adj ? `Stok sekarang ${fmtQty(adj.m.qty)} ${adj.m.unit}` : ""}>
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
      <Field label="Jenis barang" hint={kind === "bahan" ? "Bahan habis dipakai saat membuat produk." : "Alat dipakai berulang kali, mis. gunting, jarum, atau cetakan."}>
        <Segmented
          label="Jenis barang"
          className="w-full [&>button]:flex-1"
          value={kind}
          onChange={setKind}
          options={[
            { value: "bahan", label: <><PackageOpen size={15} /> Bahan</> },
            { value: "alat", label: <><Wrench size={15} /> Alat</> },
          ]}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama barang" required className={kind === "alat" ? "sm:col-span-2" : ""}>
          <input name="name" className="input" defaultValue={initial.name} maxLength={60} required placeholder={kind === "bahan" ? "Kain katun" : "Gunting kain"} />
        </Field>
        {kind === "bahan" ? (
          <Field label="Warna" hint="Boleh kosong.">
            <input name="color" className="input" defaultValue={initial.color} maxLength={40} placeholder="krem" />
          </Field>
        ) : (
          <input type="hidden" name="color" value={initial.color ?? ""} />
        )}
        <Field label="Satuan" hint="Tidak ada di daftar? Tambah satuan sendiri.">
          <OptionSelect value={unit} onChange={setUnit} options={unitOpts.options} onAdd={unitOpts.onAdd} onDelete={unitOpts.onDelete} addLabel="Tambah satuan baru" />
        </Field>
        <Field label="Harga per satuan (Rp)" hint="Dipakai untuk menghitung biaya saat kulakan.">
          <input name="price_per_unit" className="input tabular" inputMode="numeric" defaultValue={initial.price_per_unit || ""} placeholder="15000" />
        </Field>
        <Field label="Jumlah sekarang" required>
          <input name="qty" className="input tabular" inputMode="decimal" defaultValue={initial.qty ?? 0} required />
        </Field>
        <Field label="Batas aman" hint="Diberi tanda kalau stok sama atau di bawah angka ini.">
          <input name="min_qty" className="input tabular" inputMode="decimal" defaultValue={initial.min_qty ?? 1} />
        </Field>
      </div>
      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy}>{busy ? <YarnLoader /> : "Simpan"}</button>
      </div>
    </form>
  );
}

function AdjustForm({ adj, canUse, canBuy, onDone }: { adj: Adjust; canUse: boolean; canBuy: boolean; onDone: (msg: string) => void }) {
  const { m } = adj;
  const modes = [
    ...(canUse ? [{ value: "pakai" as const, label: "Pakai" }, { value: "tambah" as const, label: "Tambah" }] : []),
    ...(canBuy ? [{ value: "beli" as const, label: "Beli / kulakan" }] : []),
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
    onDone(mode === "beli" ? "Kulakan tercatat, pengeluaran masuk ke Keuangan" : "Stok diperbarui");
  };

  return (
    <div className="grid gap-5">
      {modes.length > 1 && <Segmented label="Jenis perubahan" className="w-full [&>button]:flex-1" value={mode} onChange={setMode} options={modes} />}
      <p className="text-[0.92rem] text-ink-2">
        {mode === "pakai" && "Kurangi stok karena dipakai membuat produk."}
        {mode === "tambah" && "Tambah stok tanpa mencatat uang keluar (mis. dapat hadiah atau salah hitung)."}
        {mode === "beli" && "Tambah stok dan catat uang yang keluar untuk membelinya di Keuangan."}
      </p>
      <Field label={`Jumlah (${m.unit})`}>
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
        <Field label="Total uang yang dibayar (Rp)" hint="Terisi otomatis dari harga per satuan. Ubah kalau harganya berbeda.">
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
        Stok menjadi <b className="tabular">{fmtQty(after)} {m.unit}</b>
      </p>
      {err && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{err}</p>}
      <div className="flex justify-end">
        <button className="btn btn-primary" disabled={busy || n <= 0} onClick={submit}>
          {busy ? <YarnLoader /> : "Simpan"}
        </button>
      </div>
    </div>
  );
}
