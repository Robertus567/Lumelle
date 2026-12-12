"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Camera, Sparkles, Pencil, Trash2, Scale, EyeOff, ImagePlus } from "lucide-react";
import type { Product } from "@/lib/types";
import { rupiah, hours } from "@/lib/format";
import { saveProduct, deleteProduct, uploadImage } from "@/lib/actions/studio";
import { aiProductFromPhoto, type PhotoSheet } from "@/lib/actions/ai";
import { compressImage } from "@/lib/client/image";
import { ProductImage } from "@/components/ProductArt";
import { PageHeader, Empty, Modal, Field, Badge, AiSource, YarnLoader, useToast, cx } from "@/components/ui";

export const CATEGORIES = ["boneka", "tas", "dompet", "gantungan", "topi", "syal", "tatakan", "bunga", "aksesori", "lainnya"];

type Draft = {
  id?: string;
  name: string;
  category: string;
  description: string;
  colors: string;
  tags: string;
  price: string;
  hours: string;
  stock: string;
  made_to_order: boolean;
  visible: boolean;
  image_id: string | null;
  hpp: number;
};

const empty: Draft = {
  name: "",
  category: "boneka",
  description: "",
  colors: "",
  tags: "",
  price: "",
  hours: "2",
  stock: "0",
  made_to_order: true,
  visible: true,
  image_id: null,
  hpp: 0,
};

export function ProductsView({ products, hourlyWage }: { products: Product[]; hourlyWage: number }) {
  const [editing, setEditing] = useState<Draft | null>(null);
  const [filter, setFilter] = useState("semua");
  const router = useRouter();
  const toast = useToast();
  const [, start] = useTransition();
  const cats = ["semua", ...Array.from(new Set(products.map((p) => p.category)))];
  const list = filter === "semua" ? products : products.filter((p) => p.category === filter);

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Rak karya"
        title="Produk"
        desc="Semua karya yang tampil di website tokomu. Unggah satu foto, AI bantu mengisi detailnya."
        action={
          <button className="btn btn-primary" onClick={() => setEditing({ ...empty })}>
            <Plus size={19} /> Tambah produk
          </button>
        }
      />
      {products.length === 0 ? (
        <Empty
          title="Rak masih kosong"
          desc="Mulai dengan satu karya andalanmu. Cukup foto, nama, dan harga, sisanya bisa dilengkapi nanti."
          action={<button className="btn btn-primary" onClick={() => setEditing({ ...empty })}><Camera size={18} /> Tambah dari foto</button>}
        />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Saring kategori">
            {cats.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={filter === c}
                onClick={() => setFilter(c)}
                className={cx(
                  "min-h-[40px] rounded-full border px-4 text-[0.9375rem] font-semibold capitalize transition-all duration-300",
                  filter === c ? "border-ink bg-ink text-paper" : "border-line bg-card text-ink-2 hover:border-ink-3"
                )}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="grid gap-5 @xl:grid-cols-2 @5xl:grid-cols-3">
            {list.map((p) => {
              const under = p.hpp > 0 && p.price < p.hpp;
              return (
                <article key={p.id} className="card card-hover group overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ProductImage imageId={p.image_id} category={p.category} name={p.name} className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" />
                    <div className="absolute top-3 left-3 flex gap-2">
                      {!p.visible && <Badge><EyeOff size={14} />Disembunyikan</Badge>}
                      {under && <Badge tone="bad">Di bawah modal</Badge>}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[1.12rem] leading-snug font-semibold">{p.name}</h3>
                      <p className="shrink-0 font-display text-[1.25rem] font-semibold tabular">{rupiah(p.price)}</p>
                    </div>
                    <p className="mt-1.5 text-[0.9375rem] text-ink-2 capitalize">
                      {p.category} · {hours(p.hours)} · {p.stock > 0 ? `stok ${p.stock}` : p.made_to_order ? "dibuat saat dipesan" : "habis"}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        className="btn btn-soft btn-sm"
                        onClick={() =>
                          setEditing({
                            id: p.id,
                            name: p.name,
                            category: p.category,
                            description: p.description,
                            colors: p.colors,
                            tags: p.tags,
                            price: String(p.price),
                            hours: String(p.hours),
                            stock: String(p.stock),
                            made_to_order: p.made_to_order,
                            visible: p.visible,
                            image_id: p.image_id,
                            hpp: p.hpp,
                          })
                        }
                      >
                        <Pencil size={16} /> Ubah
                      </button>
                      <Link href={`/studio/harga?produk=${p.id}`} className="btn btn-soft btn-sm">
                        <Scale size={16} /> Harga adil
                      </Link>
                      <button
                        className="btn btn-sm btn-icon ml-auto text-ink-3 hover:bg-bad-soft hover:text-bad"
                        aria-label={`Hapus ${p.name}`}
                        onClick={() => {
                          if (!confirm(`Hapus “${p.name}”? Tindakan ini tidak bisa dibatalkan.`)) return;
                          start(async () => {
                            await deleteProduct(p.id);
                            toast("Produk dihapus");
                            router.refresh();
                          });
                        }}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
      <ProductModal
        draft={editing}
        hourlyWage={hourlyWage}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          toast("Produk tersimpan");
          router.refresh();
        }}
      />
    </div>
  );
}

function ProductModal({
  draft,
  hourlyWage,
  onClose,
  onSaved,
}: {
  draft: Draft | null;
  hourlyWage: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <Modal open={!!draft} onClose={onClose} title={draft?.id ? "Ubah produk" : "Produk baru"} desc="Kolom bertanda * wajib diisi." wide>
      {draft && <ProductForm key={draft.id ?? "new"} initial={draft} hourlyWage={hourlyWage} onSaved={onSaved} />}
    </Modal>
  );
}

function ProductForm({ initial, hourlyWage, onSaved }: { initial: Draft; hourlyWage: number; onSaved: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [photo, setPhoto] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const [ai, setAi] = useState<{ source: "ai" | "cache" | "hemat"; note?: string; sheet?: PhotoSheet | null } | null>(null);
  const [busy, setBusy] = useState<"" | "photo" | "ai" | "save">("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy("photo");
    setError("");
    try {
      setPhoto(await compressImage(f));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Foto gagal dibaca.");
    }
    setBusy("");
  };

  const fillWithAi = async () => {
    if (!photo) return;
    setBusy("ai");
    const r = await aiProductFromPhoto(photo, hint);
    setAi({ source: r.source, note: r.note, sheet: r.data });
    if (r.data) {
      const s = r.data;
      setD((x) => ({
        ...x,
        name: x.name || s.name,
        category: CATEGORIES.includes(s.category) ? s.category : x.category,
        description: s.description + (s.care ? ` Perawatan: ${s.care}` : ""),
        colors: s.colors,
        tags: s.tags,
        hours: s.est_hours ? String(Math.round(s.est_hours * 10) / 10) : x.hours,
      }));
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
      hpp: d.hpp,
      hours: Number(d.hours || 0),
      stock: Number(d.stock || 0),
      made_to_order: d.made_to_order,
      visible: d.visible,
      image_id,
    });
    setBusy("");
    if (!r.ok) return setError(r.error);
    onSaved();
  };

  const labor = Number(d.hours || 0) * hourlyWage;

  return (
    <div className="grid gap-7">
      {/* Foto + AI */}
      <section className="rounded-3xl border border-dashed border-line-2 bg-paper-2/50 p-5">
        <div className="flex flex-col gap-5 sm:flex-row">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="group relative grid aspect-square w-full shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-card transition-colors hover:border-coral sm:w-44"
          >
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Pratinjau foto" className="h-full w-full object-cover" />
            ) : d.image_id ? (
              <ProductImage imageId={d.image_id} category={d.category} name={d.name} className="h-full w-full" />
            ) : (
              <span className="flex flex-col items-center gap-2 px-4 text-center text-ink-2">
                {busy === "photo" ? <YarnLoader /> : <ImagePlus size={30} className="text-coral transition-transform group-hover:scale-110" />}
                <span className="text-[0.9375rem] font-semibold">Pilih foto</span>
              </span>
            )}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="flex-1">
            <p className="flex items-center gap-2 font-semibold"><Sparkles size={18} className="text-sea" /> Lembar Produk dari Foto</p>
            <p className="mt-1 text-[0.9375rem] text-ink-2">
              Foto dikecilkan dulu di perangkatmu (maks. 768 px), lalu dikirim sekali ke AI untuk mengisi nama, deskripsi, warna, tag, dan perkiraan waktu rajut.
            </p>
            <input className="input mt-3" value={hint} onChange={(e) => setHint(e.target.value)} placeholder="Catatan opsional, mis. “tinggi 25 cm, benang milk cotton”" maxLength={200} />
            <button type="button" className="btn btn-dark btn-sm mt-3" disabled={!photo || busy === "ai"} onClick={fillWithAi}>
              {busy === "ai" ? <YarnLoader size={18} /> : <Sparkles size={16} />} Isi otomatis
            </button>
            {ai && (
              <div className="mt-3">
                <AiSource source={ai.source} note={ai.sheet ? (ai.sheet.difficulty ? `Tingkat kesulitan: ${ai.sheet.difficulty}` : undefined) : ai.note || "Isi manual di bawah."} />
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama produk *" className="sm:col-span-2">
          <input className="input" value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={80} placeholder="Boneka Beruang Madu" />
        </Field>
        <Field label="Kategori">
          <select className="input capitalize" value={d.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Harga jual (Rp) *" hint={d.hpp ? `Harga pokok adil: ${rupiah(d.hpp)}` : undefined}>
          <input className="input tabular" inputMode="numeric" value={d.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9]/g, ""))} placeholder="145000" />
        </Field>
        <Field label="Deskripsi" className="sm:col-span-2">
          <textarea className="input" value={d.description} onChange={(e) => set("description", e.target.value)} maxLength={600} />
        </Field>
        <Field label="Warna">
          <input className="input" value={d.colors} onChange={(e) => set("colors", e.target.value)} placeholder="cokelat, krem" />
        </Field>
        <Field label="Kata kunci" hint="Membantu pembeli menemukan di Jelajah">
          <input className="input" value={d.tags} onChange={(e) => set("tags", e.target.value)} placeholder="amigurumi, hadiah" />
        </Field>
        <Field label="Waktu rajut per buah (jam)" hint={labor ? `Setara gaji ${rupiah(labor)} untukmu` : undefined}>
          <input className="input tabular" inputMode="decimal" value={d.hours} onChange={(e) => set("hours", e.target.value.replace(/[^0-9.,]/g, "").replace(",", "."))} />
        </Field>
        <Field label="Stok siap kirim">
          <input className="input tabular" inputMode="numeric" value={d.stock} onChange={(e) => set("stock", e.target.value.replace(/[^0-9]/g, ""))} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle checked={d.made_to_order} onChange={(v) => set("made_to_order", v)} label="Bisa dibuat setelah dipesan" />
        <Toggle checked={d.visible} onChange={(v) => set("visible", v)} label="Tampilkan di website toko" />
      </div>
      {error && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 font-medium text-bad">{error}</p>}
      <div className="flex justify-end gap-3">
        <button className="btn btn-primary" disabled={busy === "save" || d.name.trim().length < 2} onClick={save}>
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
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] items-center justify-between gap-4 rounded-2xl border border-line bg-card px-4 text-left transition-colors hover:border-line-2"
    >
      <span className="font-medium">{label}</span>
      <span className={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300", checked ? "bg-sea" : "bg-line-2")}>
        <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-300", checked ? "left-6" : "left-1")} />
      </span>
    </button>
  );
}
