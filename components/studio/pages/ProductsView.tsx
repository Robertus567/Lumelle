"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Camera, Sparkles, Pencil, Trash2, Scale, EyeOff, ImagePlus, Search, RefreshCw, PackageOpen, Lock } from "lucide-react";
import type { Product, RecipeRow } from "@/lib/types";
import { RecipeEditor, newLine, lineOk, recipeCost, NEW, type Line, type Mat } from "./RecipeEditor";
import { rupiah, hours } from "@/lib/format";
import { saveProduct, deleteProduct, uploadImage } from "@/lib/actions/studio";
import { aiProductFromPhoto, type PhotoSheet } from "@/lib/actions/ai";
import { compressImage } from "@/lib/client/image";
import { titleCase } from "@/lib/options";
import { ProductImage } from "@/components/ProductArt";
import { PageHeader, HowTo, Empty, Modal, Field, Badge, AiSource, YarnLoader, OptionSelect, useToast, useConfirm, cx } from "@/components/ui";
import { useAccess } from "@/components/studio/access";
import { useOptions, type Opt } from "@/components/studio/hooks/useOptions";

type Draft = {
  id?: string;
  name: string;
  category: string;
  description: string;
  colors: string;
  tags: string;
  price: string;
  hpp: string;
  hours: string;
  stock: string;
  made_to_order: boolean;
  visible: boolean;
  image_id: string | null;
};

const empty: Draft = {
  name: "",
  category: "boneka",
  description: "",
  colors: "",
  tags: "",
  price: "",
  hpp: "",
  hours: "2",
  stock: "0",
  made_to_order: true,
  visible: true,
  image_id: null,
};

const toDraft = (p: Product): Draft => ({
  id: p.id,
  name: p.name,
  category: p.category,
  description: p.description,
  colors: p.colors,
  tags: p.tags,
  price: String(p.price),
  hpp: p.hpp ? String(p.hpp) : "",
  hours: String(p.hours),
  stock: String(p.stock),
  made_to_order: p.made_to_order,
  visible: p.visible,
  image_id: p.image_id,
});

export function ProductsView({
  products,
  categories,
  hourlyWage,
  materials,
  recipes,
  units,
}: {
  products: Product[];
  categories: Opt[];
  hourlyWage: number;
  materials: Mat[];
  recipes: RecipeRow[];
  units: Opt[];
}) {
  const unitOpts = useOptions("satuan", units);
  const canStock = useAccess().can("persediaan.kelola");
  const access = useAccess();
  const canEdit = access.can("produk.kelola");
  const canDelete = access.can("produk.hapus");
  const canCost = access.can("produk.modal");
  const canPrice = access.can("harga.pakai");
  const opts = useOptions("kategori", categories);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [filter, setFilter] = useState("semua");
  const [term, setTerm] = useState("");
  const router = useRouter();
  const toast = useToast();
  const [ask, confirmNode] = useConfirm();

  const used = useMemo(() => Array.from(new Set(products.map((p) => p.category))), [products]);
  const list = products.filter(
    (p) =>
      (filter === "semua" || p.category === filter) &&
      (!term.trim() || `${p.name} ${p.tags} ${p.colors} ${p.category}`.toLowerCase().includes(term.trim().toLowerCase()))
  );

  const remove = async (p: Product) => {
    if (!(await ask(`Hapus produk "${p.name}"? Produk juga hilang dari website toko. Tindakan ini tidak bisa dibatalkan.`))) return;
    const r = await deleteProduct(p.id);
    if (!r.ok) return toast(r.error, "bad");
    toast("Produk dihapus");
    router.refresh();
  };

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Rak karya"
        accent="#3E7CC2"
        title="Produk"
        desc="Semua karya yang dijual tokomu. Produk yang ditampilkan otomatis muncul di website toko."
        action={
          canEdit && (
            <button className="btn btn-primary" onClick={() => setEditing({ ...empty })}>
              <Plus size={19} /> Tambah produk
            </button>
          )
        }
      />
      {canEdit && (
        <HowTo
          id="produk"
          steps={[
            <>Klik <b>Tambah produk</b>, lalu pilih foto karyamu.</>,
            <>Tekan <b>Isi otomatis</b>: AI melihat foto dan menuliskan nama, deskripsi, warna, dan kata kunci.</>,
            <>Periksa hasilnya, isi harga jual, lalu <b>Simpan</b>. Kategori bisa kamu tambah sendiri.</>,
          ]}
        />
      )}
      {products.length === 0 ? (
        <Empty
          title="Rak masih kosong"
          desc="Mulai dengan satu karya andalanmu. Cukup foto, nama, dan harga, sisanya bisa dilengkapi nanti."
          action={canEdit ? <button className="btn btn-primary" onClick={() => setEditing({ ...empty })}><Camera size={18} /> Tambah dari foto</button> : undefined}
        />
      ) : (
        <>
          <div className="mb-6 grid min-w-0 gap-3">
            <label className="relative block w-full @3xl:max-w-[380px]">
              <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
              <input className="input pl-10" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Cari nama, warna, kata kunci…" aria-label="Cari produk" />
            </label>
            <div className="flex min-w-0 flex-wrap gap-2" role="tablist" aria-label="Saring kategori">
              {["semua", ...used].map((c) => {
                const n = c === "semua" ? products.length : products.filter((p) => p.category === c).length;
                return (
                  <button
                    key={c}
                    role="tab"
                    aria-selected={filter === c}
                    onClick={() => setFilter(c)}
                    className={cx(
                      "flex min-h-[38px] max-w-full min-w-0 items-center gap-2 rounded-full border px-3.5 text-[0.88rem] font-semibold transition-all duration-200 @md:min-h-[40px] @md:px-4 @md:text-[0.92rem]",
                      filter === c ? "border-transparent bg-grad-cool text-white shadow-[var(--shadow-1)]" : "border-line bg-card text-ink-2 hover:border-sky/40"
                    )}
                  >
                    <span className="min-w-0 truncate">{titleCase(c)}</span>
                    <span className={cx("shrink-0 rounded-full px-1.5 text-[0.78rem] tabular", filter === c ? "bg-white/25" : "bg-paper-2")}>{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {list.length === 0 ? (
            <div className="card grid place-items-center gap-2 p-10 text-center text-ink-2">
              <PackageOpen size={30} className="text-ink-3" />
              Tidak ada produk yang cocok. Coba kata lain atau pilih kategori &ldquo;Semua&rdquo;.
            </div>
          ) : (
            <div className="grid gap-5 @xl:grid-cols-2 @4xl:grid-cols-3 @7xl:grid-cols-4">
              {list.map((p) => {
                const under = canCost && p.hpp > 0 && p.price < p.hpp;
                return (
                  <article key={p.id} className="card card-hover group flex flex-col overflow-hidden">
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper-2">
                      <ProductImage imageId={p.image_id} category={p.category} name={p.name} className="absolute inset-0 block h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                        <Badge tone="plain" className="bg-white/90 backdrop-blur">{titleCase(p.category)}</Badge>
                        {!p.visible && <Badge tone="warn"><EyeOff size={14} />Disembunyikan</Badge>}
                        {under && <Badge tone="bad">Di bawah modal</Badge>}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-[1.08rem] leading-snug font-semibold">{p.name}</h3>
                        <p className="shrink-0 text-[1.12rem] font-bold text-berry tabular">{rupiah(p.price)}</p>
                      </div>
                      <p className="mt-1.5 text-[0.92rem] text-ink-2">
                        {hours(p.hours)} per buah · {p.stock > 0 ? `stok ${p.stock}` : p.made_to_order ? "dibuat saat dipesan" : "stok habis"}
                      </p>
                      {canCost && p.hpp > 0 && (
                        <p className="mt-1 text-[0.86rem] text-ink-3">
                          Modal {rupiah(p.hpp)} · {p.price >= p.hpp ? `untung ${rupiah(p.price - p.hpp)}` : `rugi ${rupiah(p.hpp - p.price)}`}
                        </p>
                      )}
                      <div className="mt-auto flex flex-wrap gap-2 pt-4">
                        {canEdit && (
                          <button className="btn btn-soft btn-sm" onClick={() => setEditing(toDraft(p))}>
                            <Pencil size={16} /> Ubah
                          </button>
                        )}
                        {canPrice && (
                          <Link href={`/studio/harga?produk=${p.id}`} className="btn btn-ghost btn-sm">
                            <Scale size={16} /> Hitung harga
                          </Link>
                        )}
                        {canDelete && (
                          <button className="btn btn-sm btn-icon ml-auto text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={`Hapus ${p.name}`} title="Hapus produk" onClick={() => remove(p)}>
                            <Trash2 size={17} />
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
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Ubah produk" : "Produk baru"} desc="Kolom bertanda * wajib diisi." wide>
        {editing && (
          <ProductForm
            key={editing.id ?? "new"}
            initial={editing}
            hourlyWage={hourlyWage}
            canCost={canCost}
            opts={opts}
            mats={materials}
            recipe={editing.id ? recipes.filter((r) => r.product_id === editing.id) : []}
            units={unitOpts}
            canNew={canStock}
            onSaved={() => {
              setEditing(null);
              toast("Produk tersimpan");
              router.refresh();
            }}
          />
        )}
      </Modal>
      {confirmNode}
    </div>
  );
}

function ProductForm({
  initial,
  hourlyWage,
  canCost,
  opts,
  mats,
  recipe,
  units,
  canNew,
  onSaved,
}: {
  initial: Draft;
  hourlyWage: number;
  canCost: boolean;
  opts: ReturnType<typeof useOptions>;
  mats: Mat[];
  recipe: RecipeRow[];
  units: ReturnType<typeof useOptions>;
  canNew: boolean;
  onSaved: () => void;
}) {
  const [d, setD] = useState<Draft>(initial);
  const [lines, setLines] = useState<Line[]>(() =>
    recipe.length ? recipe.map((r) => ({ ...newLine(), material_id: r.material_id, qty: r.qty })) : [newLine()]
  );
  const recipeOk = lines.length > 0 && lines.every(lineOk);
  const matCost = Math.round(recipeCost(lines, mats));
  const [photo, setPhoto] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const [ai, setAi] = useState<{ source: "ai" | "cache" | "hemat"; note?: string; sheet?: PhotoSheet | null } | null>(null);
  const [busy, setBusy] = useState<"" | "photo" | "ai" | "save">("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const hasImage = !!photo || !!d.image_id;

  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy("photo");
    setError("");
    try {
      setPhoto(await compressImage(f));
      setAi(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Foto gagal dibaca.");
    }
    setBusy("");
  };

  /** Ambil foto yang dipakai: foto baru, atau foto lama yang sudah tersimpan. */
  const currentPhoto = async () => {
    if (photo) return photo;
    if (!d.image_id) return null;
    const res = await fetch(`/api/img/${d.image_id}`);
    if (!res.ok) return null;
    return compressImage(await res.blob());
  };

  const fillWithAi = async () => {
    setBusy("ai");
    setError("");
    try {
      const img = await currentPhoto();
      if (!img) {
        setError("Pilih foto dulu, baru tekan Isi otomatis.");
        setBusy("");
        return;
      }
      const r = await aiProductFromPhoto(img, hint, opts.options.map((o) => o.name));
      setAi({ source: r.source, note: r.note, sheet: r.data });
      if (r.data) {
        const s = r.data;
        setD((x) => ({
          ...x,
          name: s.name && !/^Bukan karya/i.test(s.name) ? s.name : x.name,
          category: s.category || x.category,
          description: (s.description + (s.care ? ` Perawatan: ${s.care}` : "")).slice(0, 600),
          colors: s.colors.slice(0, 120),
          tags: s.tags.slice(0, 160),
          hours: s.est_hours ? String(Math.round(s.est_hours * 10) / 10) : x.hours,
        }));
      }
    } catch {
      setAi({ source: "hemat", note: "AI sedang tidak bisa dihubungi. Isi manual dulu, ya." });
    }
    setBusy("");
  };

  const save = async () => {
    setBusy("save");
    setError("");
    let image_id = d.image_id;
    if (photo) {
      const up = await uploadImage(photo);
      if (!up.ok) {
        setError(up.error);
        setBusy("");
        return;
      }
      image_id = up.id;
    }
    const r = await saveProduct({
      id: d.id,
      name: d.name,
      category: d.category,
      description: d.description,
      colors: d.colors,
      tags: d.tags,
      price: Number(d.price || 0),
      hpp: canCost ? Number(d.hpp || 0) : undefined,
      hours: Number(d.hours || 0),
      stock: Number(d.stock || 0),
      made_to_order: d.made_to_order,
      visible: d.visible,
      image_id,
      materials: lines.map((l) =>
        l.material_id === NEW && l.nw
          ? {
              qty: l.qty ?? 0,
              new: { name: l.nw.name, color: l.nw.color, unit: l.nw.unit, price_per_unit: l.nw.price ?? 0, qty: l.nw.stock ?? 0, min_qty: l.nw.min ?? Math.round((l.qty ?? 0) * 3 * 100) / 100 },
            }
          : { material_id: l.material_id, qty: l.qty ?? 0 }
      ),
    });
    setBusy("");
    if (!r.ok) return setError(r.error);
    onSaved();
  };

  const labor = Number(d.hours || 0) * hourlyWage;
  const valid = d.name.trim().length >= 2 && d.price !== "" && recipeOk;

  return (
    <div className="grid gap-6">
      <section className="rounded-[22px] border border-sky/20 bg-grad-cool-soft p-4 sm:p-5">
        <div className="flex flex-col gap-5 sm:flex-row">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative grid aspect-square w-full shrink-0 place-items-center overflow-hidden rounded-[18px] border-2 border-dashed border-sky/30 bg-white transition-colors hover:border-sky sm:w-48"
            aria-label={hasImage ? "Ganti foto" : "Pilih foto"}
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Pratinjau foto" className="absolute inset-0 h-full w-full object-cover" />
            ) : d.image_id ? (
              <ProductImage imageId={d.image_id} category={d.category} name={d.name} className="absolute inset-0 h-full w-full" />
            ) : (
              <span className="flex flex-col items-center gap-2 px-4 text-center text-ink-2">
                {busy === "photo" ? <YarnLoader /> : <ImagePlus size={32} className="text-sky transition-transform group-hover:scale-110" />}
                <span className="text-[0.95rem] font-semibold">Pilih foto</span>
                <span className="text-[0.8rem] text-ink-3">dari galeri atau kamera</span>
              </span>
            )}
            {hasImage && (
              <span className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-1.5 rounded-full bg-ink/70 py-1.5 text-[0.8rem] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                <RefreshCw size={13} /> Ganti foto
              </span>
            )}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-[1.05rem] font-semibold">
              <Sparkles size={18} className="text-iris" /> Isi otomatis dari foto
            </p>
            <p className="mt-1 text-[0.93rem] leading-relaxed text-ink-2">
              AI melihat fotomu lalu menuliskan nama, kategori, deskripsi, warna, kata kunci, dan perkiraan lama pengerjaan. Kamu tinggal memeriksa.
            </p>
            <input className="input mt-3" value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Catatan (boleh kosong), mis. tinggi 25 cm, bahan katun" maxLength={200} />
            <button type="button" className="btn btn-cool btn-sm mt-3" disabled={!hasImage || busy === "ai"} onClick={fillWithAi}>
              {busy === "ai" ? <YarnLoader size={18} /> : <Sparkles size={16} />} {busy === "ai" ? "AI sedang melihat foto…" : "Isi otomatis"}
            </button>
            {!hasImage && <p className="mt-2 text-[0.84rem] text-ink-3">Tombol aktif setelah kamu memilih foto.</p>}
            {ai && (
              <div className="mt-3">
                <AiSource
                  source={ai.source}
                  note={ai.sheet ? (ai.sheet.difficulty ? `Tingkat kesulitan: ${ai.sheet.difficulty}. Periksa lagi sebelum disimpan.` : undefined) : ai.note || "Isi manual di bawah."}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama produk" required className="sm:col-span-2">
          <input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={80} placeholder="Boneka Beruang Madu" />
        </Field>
        <Field label="Kategori" hint="Belum ada? Pilih “Tambah kategori baru” di bagian bawah daftar.">
          <OptionSelect value={d.category} onChange={(v) => set("category", v)} options={opts.options} onAdd={opts.onAdd} onDelete={opts.onDelete} format={titleCase} addLabel="Tambah kategori baru" />
        </Field>
        <Field label="Harga jual (Rp)" required hint={canCost && Number(d.hpp) > 0 ? (Number(d.price || 0) >= Number(d.hpp) ? `Untung per buah: ${rupiah(Number(d.price || 0) - Number(d.hpp))}` : `Rugi ${rupiah(Number(d.hpp) - Number(d.price || 0))} per buah: harga jual di bawah modal`) : "Harga yang dilihat pembeli."}>
          <input className="input tabular" inputMode="numeric" value={d.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9]/g, ""))} placeholder="145000" />
        </Field>
        {canCost ? (
          <Field label="Modal per buah (Rp)" hint="Biaya bahan + upah. Bisa dihitung otomatis di Harga Adil.">
            <input className="input tabular" inputMode="numeric" value={d.hpp} onChange={(e) => set("hpp", e.target.value.replace(/[^0-9]/g, ""))} placeholder="90000" />
          </Field>
        ) : (
          <div className="flex items-center gap-2 self-end rounded-[14px] bg-paper-2 px-4 py-3 text-[0.9rem] text-ink-3">
            <Lock size={15} /> Modal produk hanya terlihat oleh yang diberi akses.
          </div>
        )}
        <Field label="Lama pengerjaan per buah (jam)" hint={labor ? `Setara upah ${rupiah(labor)}` : "Dipakai untuk memperkirakan tanggal selesai pesanan."}>
          <input className="input tabular" inputMode="decimal" value={d.hours} onChange={(e) => set("hours", e.target.value.replace(/[^0-9.,]/g, "").replace(",", "."))} />
        </Field>
        <Field label="Deskripsi" className="sm:col-span-2">
          <textarea className="input min-h-[110px]" value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={600} placeholder="Ceritakan bahan, ukuran, dan kegunaannya." />
        </Field>
        <Field label="Warna">
          <input className="input" value={d.colors} onChange={(e) => set("colors", e.target.value)} placeholder="cokelat, krem" maxLength={120} />
        </Field>
        <Field label="Kata kunci" hint="Membantu pembeli menemukan produkmu.">
          <input className="input" value={d.tags} onChange={(e) => set("tags", e.target.value)} placeholder="amigurumi, hadiah" maxLength={160} />
        </Field>
        <Field label="Stok siap kirim" hint="Isi 0 kalau dibuat setelah ada pesanan.">
          <input className="input tabular" inputMode="numeric" value={d.stock} onChange={(e) => set("stock", e.target.value.replace(/[^0-9]/g, ""))} />
        </Field>
      </div>
      <section className="rounded-[20px] border border-line bg-paper-2/60 p-4 sm:p-5">
        <p className="font-semibold">
          Bahan yang dipakai untuk 1 buah <span className="text-berry">*</span>
        </p>
        <p className="mt-1 mb-3 text-[0.88rem] text-ink-2">
          Setiap pesanan produk ini selesai, bahan di Persediaan otomatis berkurang sesuai jumlah di sini. Belum ada di Persediaan? Pilih <b>＋ Bahan baru</b>.
        </p>
        <RecipeEditor lines={lines} setLines={setLines} mats={mats} units={units} canNew={canNew} showCost={canCost} />
        {canCost && matCost > 0 && (
          <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => set("hpp", String(Math.round(matCost + labor)))}>
            Pakai sebagai modal: bahan + upah = {rupiah(Math.round(matCost + labor))}
          </button>
        )}
      </section>
      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle checked={d.made_to_order} onChange={(v) => set("made_to_order", v)} label="Bisa dibuat setelah dipesan" />
        <Toggle checked={d.visible} onChange={(v) => set("visible", v)} label="Tampilkan di website toko" />
      </div>
      {error && <p role="alert" className="rounded-[14px] bg-bad-soft px-4 py-3 font-medium text-bad">{error}</p>}
      <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-3 border-t border-line bg-card/95 px-5 py-3.5 backdrop-blur sm:-mx-7 sm:px-7">
        {!valid && (
          <p className="mr-auto self-center text-[0.86rem] text-ink-3">
            {d.name.trim().length < 2 || d.price === "" ? "Isi nama dan harga jual dulu." : "Lengkapi bahan yang dipakai dulu."}
          </p>
        )}
        <button className="btn btn-primary" disabled={busy === "save" || !valid} onClick={save}>
          {busy === "save" ? <YarnLoader /> : "Simpan produk"}
        </button>
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-sfx="toggle"
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] items-center justify-between gap-4 rounded-[16px] border border-line bg-card px-4 text-left transition-colors hover:border-line-2"
    >
      <span className="font-medium">{label}</span>
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300", checked ? "bg-teal" : "bg-line-2")}>
        <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300", checked ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}
