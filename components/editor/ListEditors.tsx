"use client";
/**
 * Editor daftar untuk widget website: menu atas, tujuan tombol, tautan kontak (dengan logo merek),
 * kartu katalog (dengan foto), ulasan pembeli, tanya jawab, dan pilihan produk untuk sampul.
 * Semua disimpan sebagai teks di props blok, lewat onChange.
 */
import { useRef, useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus, ImagePlus, Link2, RefreshCw, Check } from "lucide-react";
import {
  BLOCK_DEFS,
  SOCIAL_KEYS,
  MAX_LINKS,
  MAX_REVIEWS,
  MAX_FAQ,
  newId,
  readJson,
  type Block,
  type CatalogCard,
  type ContactLink,
  type FaqItem,
  type NavItem,
  type Review,
  type SitePage,
  type SocialKey,
} from "@/lib/blocks";
import { PLATFORMS, SocialLogo, linksFromShop } from "@/components/site/social";
import type { SiteProduct, SiteShop } from "@/components/site/SiteRenderer";
import { ProductImage } from "@/components/ProductArt";
import { uploadImage } from "@/lib/actions/studio";
import { compressImage } from "@/lib/client/image";
import { NumInput, YarnLoader, useToast, cx } from "@/components/ui";
import { rupiah } from "@/lib/format";

function move<T>(arr: T[], i: number, d: number) {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const out = arr.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

function RowTools({ i, n, onMove, onDelete, label }: { i: number; n: number; onMove: (d: number) => void; onDelete: () => void; label: string }) {
  const b = "grid h-8 w-8 place-items-center rounded-lg text-ink-3 hover:bg-paper-2 disabled:opacity-30";
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" className={b} disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Naikkan ${label}`} title="Naikkan">
        <ArrowUp size={15} />
      </button>
      <button type="button" className={b} disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Turunkan ${label}`} title="Turunkan">
        <ArrowDown size={15} />
      </button>
      <button type="button" className={cx(b, "hover:!bg-bad-soft hover:!text-bad")} onClick={onDelete} aria-label={`Hapus ${label}`} title="Hapus">
        <Trash2 size={15} />
      </button>
    </div>
  );
}

/** Bingkai satu baris daftar: judul kecil di kiri, tombol urut & hapus di kanan, isi di bawahnya (lebar penuh). */
function ItemBox({ title, i, n, label, onMove, onDelete, dashed, children }: { title: React.ReactNode; i: number; n: number; label: string; onMove: (d: number) => void; onDelete: () => void; dashed?: boolean; children: React.ReactNode }) {
  return (
    <div className={cx("grid gap-2 rounded-[14px] border bg-card p-2.5", dashed ? "border-dashed border-line-2" : "border-line")}>
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1 truncate text-[0.8rem] font-semibold text-ink-3">{title}</div>
        <RowTools i={i} n={n} label={label} onMove={onMove} onDelete={onDelete} />
      </div>
      {children}
    </div>
  );
}

function Limit({ n, max, what }: { n: number; max: number; what: string }) {
  return (
    <p className="text-[0.78rem] text-ink-3">
      {n} dari maksimal {max} {what}
    </p>
  );
}

const inputSm = "input !min-h-[40px] w-full min-w-0 text-[0.92rem]";

/* ---------- Tujuan tautan (dipakai tombol & menu) ---------- */
const LEGACY: Record<string, Block["type"]> = {
  katalog: "catalog",
  pesan: "order",
  kontak: "contact",
  tentang: "about",
  galeri: "gallery",
  proses: "process",
  ulasan: "testimonials",
  tanya: "faq",
};
const NO_TARGET = new Set<Block["type"]>(["navbar"]);
const blockLabel = (b: Block) => `${BLOCK_DEFS[b.type].label}${b.props.title ? ` · ${b.props.title.slice(0, 22)}` : ""}`;

/** Pilih tujuan: halaman (beranda, halaman buatan sendiri, Semua produk), bagian di halaman mana pun, WhatsApp, atau tautan luar. */
function TargetSelect({ value, pages, self, label, onChange, wa = true }: { value: string; pages: SitePage[]; self?: string; label: string; onChange: (v: string) => void; wa?: boolean }) {
  const all = pages.flatMap((p) => p.blocks.filter((b) => !NO_TARGET.has(b.type) && b.id !== self).map((b) => ({ b, page: p })));
  const legacy = LEGACY[value] ? all.find((x) => x.b.type === LEGACY[value]) : undefined;
  const ext = /^https?:/i.test(value);
  const known = value === "wa" || value === "produk" || pages.some((p) => `p:${p.id}` === value) || all.some((x) => `b:${x.b.id}` === value);
  const sel = ext ? "url" : legacy ? `b:${legacy.b.id}` : known ? value : "";
  return (
    <div className="grid gap-2">
      <select className={inputSm} aria-label={label} value={sel} onChange={(e) => onChange(e.target.value === "url" ? "https://" : e.target.value)}>
        {sel === "" && <option value="">Pilih tujuan…</option>}
        <optgroup label="Halaman">
          {pages.map((p) => (
            <option key={p.id} value={`p:${p.id}`}>
              {p.name}
              {p.path ? ` (/${p.path})` : " (beranda)"}
            </option>
          ))}
          <option value="produk">Semua produk (/produk)</option>
        </optgroup>
        {pages.map((p) => {
          const list = all.filter((x) => x.page.id === p.id);
          if (!list.length) return null;
          return (
            <optgroup key={p.id} label={`Bagian di ${p.name}`}>
              {list.map(({ b }) => (
                <option key={b.id} value={`b:${b.id}`}>
                  {blockLabel(b)}
                </option>
              ))}
            </optgroup>
          );
        })}
        <optgroup label="Lainnya">
          {wa && <option value="wa">Chat WhatsApp toko</option>}
          <option value="url">Tautan luar (https://…)</option>
        </optgroup>
      </select>
      {sel === "url" && <input className={inputSm} value={value} placeholder="https://" aria-label={`${label} (alamat)`} maxLength={300} onChange={(e) => onChange(e.target.value.trim())} />}
    </div>
  );
}

export function LinkPicker({ value, pages, self, label, onChange }: { value: string; pages: SitePage[]; self?: string; label: string; onChange: (v: string) => void }) {
  return <TargetSelect value={value} pages={pages} self={self} label={label} onChange={onChange} />;
}

/* ---------- Menu atas ---------- */
export function NavEditor({ value, pages, onChange }: { value: string; pages: SitePage[]; onChange: (v: string) => void }) {
  const items = readJson<NavItem>(value);
  const set = (next: NavItem[]) => onChange(JSON.stringify(next));
  const suggest = () => {
    const page = pages.find((p, i) => i > 0 && !items.some((x) => x.t === `p:${p.id}`));
    if (page) return { l: page.name, t: `p:${page.id}` };
    const b = pages[0]?.blocks.find((x) => !NO_TARGET.has(x.type) && x.type !== "hero" && !items.some((y) => y.t === `b:${x.id}`));
    return b ? { l: BLOCK_DEFS[b.type].label, t: `b:${b.id}` } : { l: "Produk", t: "produk" };
  };
  return (
    <div className="grid gap-2.5">
      <p className="text-[0.84rem] text-ink-2">Menu di bagian atas website. Di HP dan tablet, menu ini tampil sebagai tombol ☰.</p>
      {items.map((it, i) => (
        <ItemBox key={it.id} title={`Menu ${i + 1}`} i={i} n={items.length} label={it.l || "menu"} onMove={(d) => set(move(items, i, d))} onDelete={() => set(items.filter((x) => x.id !== it.id))}>
          <input className={inputSm} value={it.l} maxLength={30} placeholder="Nama menu" aria-label={`Nama menu ${i + 1}`} onChange={(e) => set(items.map((x) => (x.id === it.id ? { ...x, l: e.target.value } : x)))} />
          <TargetSelect value={it.t} pages={pages} label={`Tujuan menu ${i + 1}`} onChange={(t) => set(items.map((x) => (x.id === it.id ? { ...x, t } : x)))} />
        </ItemBox>
      ))}
      <button type="button" className="btn btn-soft btn-sm justify-self-start" disabled={items.length >= 8} onClick={() => set([...items, { id: newId(), ...suggest() }])}>
        <Plus size={15} /> Tambah menu
      </button>
      <Limit n={items.length} max={8} what="menu" />
    </div>
  );
}

/* ---------- Tautan kontak ---------- */
export function LinksEditor({ value, shop, onChange }: { value: string; shop: SiteShop; onChange: (v: string) => void }) {
  // belum pernah diubah: mulai dari WhatsApp/Instagram/kota di Pengaturan
  const items = (value ? readJson<ContactLink>(value) : linksFromShop(shop).map((l) => ({ ...l, id: newId() }))).slice(0, MAX_LINKS);
  const set = (next: ContactLink[]) => onChange(JSON.stringify(next));
  const upd = (id: string, p: Partial<ContactLink>) => set(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const [adding, setAdding] = useState(false);
  return (
    <div className="grid gap-2.5">
      <p className="text-[0.84rem] text-ink-2">WhatsApp, media sosial, toko online, atau tautan lain. Logonya muncul otomatis. Pembeli yang menekan kartunya dibawa ke tautan tujuan.</p>
      {items.map((l, i) => {
        const p = PLATFORMS[l.k];
        const auto = l.v ? p.url(l.v) : "";
        return (
          <ItemBox
            key={l.id}
            title={
              <span className="flex items-center gap-1.5">
                <SocialLogo k={l.k} size={15} /> {p.label}
              </span>
            }
            i={i}
            n={items.length}
            label={p.label}
            onMove={(d) => set(move(items, i, d))}
            onDelete={() => set(items.filter((x) => x.id !== l.id))}
          >
            <select className={inputSm} value={l.k} aria-label={`Jenis kontak ${i + 1}`} onChange={(e) => upd(l.id, { k: e.target.value as SocialKey })}>
              {SOCIAL_KEYS.map((k) => (
                <option key={k} value={k}>
                  {PLATFORMS[k].label}
                </option>
              ))}
            </select>
            <label className="grid gap-1">
              <span className="text-[0.78rem] font-semibold text-ink-2">{p.hint} (tampil di kartu)</span>
              <input className={inputSm} value={l.v} maxLength={200} placeholder={p.placeholder} aria-label={`${p.hint} ${p.label}`} onChange={(e) => upd(l.id, { v: e.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="text-[0.78rem] font-semibold text-ink-2">Link tujuan saat diklik</span>
              <input
                className={inputSm}
                value={l.u ?? ""}
                maxLength={300}
                placeholder={auto || "https://"}
                aria-label={`Link tujuan ${p.label}`}
                onChange={(e) => {
                  const u = e.target.value.trim();
                  upd(l.id, { u: u || undefined });
                }}
              />
              <span className="text-[0.74rem] leading-snug text-ink-3 [overflow-wrap:anywhere]">{l.u ? "Memakai link yang kamu isi." : auto ? `Kosongkan untuk memakai ${auto.replace(/^https?:\/\//, "").slice(0, 46)}` : "Isi link lengkap, mis. https://…"}</span>
            </label>
            {(l.k === "lainnya" || l.k === "website") && (
              <input className={inputSm} value={l.l ?? ""} maxLength={60} placeholder="Tulisan yang tampil (boleh kosong)" aria-label="Tulisan tautan" onChange={(e) => upd(l.id, { l: e.target.value })} />
            )}
          </ItemBox>
        );
      })}
      {adding && items.length < MAX_LINKS ? (
        <div className="grid grid-cols-3 gap-1.5 rounded-[14px] border border-line bg-paper-2/60 p-2">
          {SOCIAL_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              className="flex min-w-0 flex-col items-center gap-1 rounded-[10px] bg-card px-1 py-2 text-[0.72rem] font-semibold text-ink-2 hover:ring-2 hover:ring-iris/30"
              onClick={() => {
                set([...items, { id: newId(), k, v: "" }]);
                setAdding(false);
              }}
            >
              <SocialLogo k={k} size={22} />
              <span className="w-full truncate text-center">{PLATFORMS[k].label}</span>
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="btn btn-soft btn-sm justify-self-start" disabled={items.length >= MAX_LINKS} onClick={() => setAdding(true)}>
          <Plus size={15} /> Tambah kontak / sosmed
        </button>
      )}
      <Limit n={items.length} max={MAX_LINKS} what="kontak" />
    </div>
  );
}

/* ---------- Kartu katalog ---------- */
export const cardFromProduct = (p: SiteProduct): CatalogCard => ({ id: newId(), n: p.name, p: p.price, d: p.description.slice(0, 300), ...(p.image_id ? { img: p.image_id } : {}), pid: p.id, cat: p.category });

export function CardsEditor({ value, products, onChange }: { value: string; products: SiteProduct[]; onChange: (v: string) => void }) {
  const toast = useToast();
  // belum diatur: mulai dari produk yang ditampilkan
  const items = value ? readJson<CatalogCard>(value) : products.map(cardFromProduct);
  const set = (next: CatalogCard[]) => onChange(JSON.stringify(next));
  const upd = (id: string, p: Partial<CatalogCard>) => set(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const [busy, setBusy] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const target = useRef<string | null>(null);
  const unused = products.filter((p) => !items.some((c) => c.pid === p.id));

  const onFile = async (f?: File) => {
    const id = target.current;
    if (!f || !id) return;
    setBusy(id);
    try {
      const up = await uploadImage(await compressImage(f));
      if (!up.ok) toast(up.error, "bad");
      else upd(id, { img: up.id });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Foto gagal dibaca.", "bad");
    }
    setBusy(null);
  };

  return (
    <div className="grid gap-2.5">
      <p className="text-[0.84rem] text-ink-2">
        Beranda menampilkan <b>6 kartu pertama</b>. Sisanya tampil di halaman <b>Semua produk</b>.
      </p>
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => (void onFile(e.target.files?.[0]), (e.target.value = ""))} />
      {items.map((c, i) => (
        <ItemBox
          key={c.id}
          title={
            <span className="flex items-center gap-1">
              Kartu {i + 1} · {i >= 6 ? "halaman Produk" : "beranda"}
              {c.pid && <Link2 size={12} aria-label="terhubung ke menu Produk" />}
            </span>
          }
          dashed={i >= 6}
          i={i}
          n={items.length}
          label={c.n || "kartu"}
          onMove={(d) => set(move(items, i, d))}
          onDelete={() => set(items.filter((x) => x.id !== c.id))}
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <button
              type="button"
              className="group relative h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[12px] bg-paper-2"
              onClick={() => {
                target.current = c.id;
                file.current?.click();
              }}
              aria-label={`Ganti foto ${c.n || "kartu"}`}
              title="Ganti foto"
            >
              <ProductImage imageId={c.img ?? null} category={c.cat ?? "lainnya"} name={c.n} className="absolute inset-0 h-full w-full" />
              <span className={cx("absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-ink/60 py-0.5 text-[0.68rem] font-semibold text-white", busy === c.id && "inset-y-0")}>
                {busy === c.id ? <YarnLoader size={16} /> : c.img ? <RefreshCw size={11} /> : <ImagePlus size={11} />}
                {busy === c.id ? "" : c.img ? "Ganti" : "Foto"}
              </span>
            </button>
            <div className="grid min-w-0 flex-1 gap-1.5">
              <input className={inputSm} value={c.n} maxLength={80} placeholder="Nama produk" aria-label={`Nama kartu ${i + 1}`} onChange={(e) => upd(c.id, { n: e.target.value })} />
              <div className="relative min-w-0">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[0.85rem] text-ink-3">Rp</span>
                <NumInput value={c.p || null} onChange={(n) => upd(c.id, { p: n ?? 0 })} placeholder="Harga" aria-label={`Harga kartu ${i + 1}`} className="!min-h-[40px] w-full min-w-0 !pl-9 text-[0.92rem]" />
              </div>
            </div>
          </div>
          <textarea className="input min-h-[64px] w-full text-[0.9rem]" value={c.d} maxLength={300} placeholder="Deskripsi singkat" aria-label={`Deskripsi kartu ${i + 1}`} onChange={(e) => upd(c.id, { d: e.target.value })} />
          <p className="text-[0.76rem] text-ink-3">{c.p ? `Tampil sebagai ${rupiah(c.p)}` : "Harga kosong tampil sebagai “Tanya”"}</p>
        </ItemBox>
      ))}
      <div className="grid gap-2">
        <button type="button" className="btn btn-soft btn-sm justify-self-start" disabled={items.length >= 60} onClick={() => set([...items, { id: newId(), n: "", p: 0, d: "" }])}>
          <Plus size={15} /> Tambah kartu kosong
        </button>
        {unused.length > 0 && (
          <select
            className={inputSm}
            value=""
            aria-label="Ambil dari menu Produk"
            onChange={(e) => {
              const p = products.find((x) => x.id === e.target.value);
              if (p) set([...items, cardFromProduct(p)]);
            }}
          >
            <option value="">＋ Tambah dari menu Produk…</option>
            {unused.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

/* ---------- Ulasan pembeli ---------- */
export function ReviewsEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const items = readJson<Review>(value);
  const set = (next: Review[]) => onChange(JSON.stringify(next));
  const upd = (id: string, p: Partial<Review>) => set(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div className="grid gap-2.5">
      {items.map((r, i) => (
        <ItemBox key={r.id} title={`Ulasan ${i + 1}`} i={i} n={items.length} label={`ulasan ${i + 1}`} onMove={(d) => set(move(items, i, d))} onDelete={() => set(items.filter((x) => x.id !== r.id))}>
          <textarea className="input min-h-[72px] w-full text-[0.92rem]" value={r.q} maxLength={400} placeholder="Isi ulasan" aria-label={`Isi ulasan ${i + 1}`} onChange={(e) => upd(r.id, { q: e.target.value })} />
          <input className={inputSm} value={r.n} maxLength={60} placeholder="Nama, kota (mis. Dewi, Semarang)" aria-label={`Nama pembeli ${i + 1}`} onChange={(e) => upd(r.id, { n: e.target.value })} />
        </ItemBox>
      ))}
      <button type="button" className="btn btn-soft btn-sm justify-self-start" disabled={items.length >= MAX_REVIEWS} onClick={() => set([...items, { id: newId(), q: "", n: "" }])}>
        <Plus size={15} /> Tambah ulasan
      </button>
      <Limit n={items.length} max={MAX_REVIEWS} what="ulasan" />
    </div>
  );
}

/* ---------- Tanya jawab ---------- */
export function FaqEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const items = readJson<FaqItem>(value);
  const set = (next: FaqItem[]) => onChange(JSON.stringify(next));
  const upd = (id: string, p: Partial<FaqItem>) => set(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  return (
    <div className="grid gap-2.5">
      {items.map((f, i) => (
        <ItemBox key={f.id} title={`Pertanyaan ${i + 1}`} i={i} n={items.length} label={`pertanyaan ${i + 1}`} onMove={(d) => set(move(items, i, d))} onDelete={() => set(items.filter((x) => x.id !== f.id))}>
          <input className={inputSm} value={f.q} maxLength={160} placeholder="Pertanyaan" aria-label={`Pertanyaan ${i + 1}`} onChange={(e) => upd(f.id, { q: e.target.value })} />
          <textarea className="input min-h-[72px] w-full text-[0.92rem]" value={f.a} maxLength={600} placeholder="Jawaban" aria-label={`Jawaban ${i + 1}`} onChange={(e) => upd(f.id, { a: e.target.value })} />
        </ItemBox>
      ))}
      <button type="button" className="btn btn-soft btn-sm justify-self-start" disabled={items.length >= MAX_FAQ} onClick={() => set([...items, { id: newId(), q: "", a: "" }])}>
        <Plus size={15} /> Tambah pertanyaan
      </button>
      <Limit n={items.length} max={MAX_FAQ} what="pertanyaan" />
    </div>
  );
}

/* ---------- Pilih produk untuk gambar sampul ---------- */
export function ProductPicks({ value, products, onChange, max = 4 }: { value: string; products: SiteProduct[]; onChange: (v: string) => void; max?: number }) {
  const ids = value.split(",").filter(Boolean);
  if (!products.length) return <p className="rounded-[12px] bg-paper-2 px-3 py-2 text-[0.84rem] text-ink-2">Belum ada produk. Sampul memakai gambar contoh sampai kamu menambah produk di menu Produk.</p>;
  const toggle = (id: string) => onChange((ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-max)).join(","));
  return (
    <div className="grid grid-cols-2 gap-2">
      {products.map((p) => {
        const on = ids.includes(p.id);
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(p.id)}
            className={cx("flex min-w-0 items-center gap-2 rounded-[12px] border p-1.5 text-left text-[0.8rem] font-semibold transition-colors", on ? "border-iris bg-iris-soft/50 text-ink" : "border-line bg-card text-ink-2 hover:border-line-2")}
          >
            <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[8px]">
              <ProductImage imageId={p.image_id} category={p.category} name={p.name} className="absolute inset-0 h-full w-full" />
              {on && (
                <span className="absolute inset-0 grid place-items-center bg-iris/60 text-white">
                  <Check size={16} />
                </span>
              )}
            </span>
            <span className="line-clamp-2 min-w-0 leading-tight">{p.name}</span>
          </button>
        );
      })}
    </div>
  );
}
