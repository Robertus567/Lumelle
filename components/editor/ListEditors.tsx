"use client";
/**
 * Editor daftar untuk widget website: menu atas, tautan kontak (dengan logo merek), dan kartu katalog (dengan foto).
 * Semua disimpan sebagai teks JSON di props blok, lewat onChange.
 */
import { useRef, useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus, ImagePlus, Link2, RefreshCw } from "lucide-react";
import { BLOCK_DEFS, SOCIAL_KEYS, newId, readJson, type Block, type CatalogCard, type ContactLink, type NavItem, type SocialKey } from "@/lib/blocks";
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

/* ---------- Menu atas ---------- */
const NAV_SKIP = new Set(["navbar", "announce", "stats"]);
export function NavEditor({ value, blocks, onChange }: { value: string; blocks: Block[]; onChange: (v: string) => void }) {
  const items = readJson<NavItem>(value);
  const set = (next: NavItem[]) => onChange(JSON.stringify(next));
  const targets = blocks.filter((b) => !NAV_SKIP.has(b.type));
  const labelOf = (b: Block) => `${BLOCK_DEFS[b.type].label}${b.props.title ? ` · ${b.props.title.slice(0, 24)}` : ""}`;
  return (
    <div className="grid gap-2.5">
      <p className="text-[0.84rem] text-ink-2">Menu yang tampil di bagian atas website. Pembeli yang menekan menu langsung dibawa ke bagian atau halaman tujuannya.</p>
      {items.map((it, i) => {
        const ext = /^https?:/i.test(it.t) || it.t === "url:";
        const sel = it.t === "produk" ? "produk" : it.t.startsWith("b:") ? it.t : "url";
        return (
          <div key={it.id} className="grid gap-2 rounded-[14px] border border-line bg-card p-2.5">
            <div className="flex items-center gap-1.5">
              <input
                className="input !min-h-[40px] flex-1"
                value={it.l}
                maxLength={30}
                placeholder="Nama menu"
                aria-label={`Nama menu ${i + 1}`}
                onChange={(e) => set(items.map((x) => (x.id === it.id ? { ...x, l: e.target.value } : x)))}
              />
              <RowTools i={i} n={items.length} label={it.l || "menu"} onMove={(d) => set(move(items, i, d))} onDelete={() => set(items.filter((x) => x.id !== it.id))} />
            </div>
            <select
              className="input !min-h-[40px] text-[0.9rem]"
              aria-label={`Tujuan menu ${i + 1}`}
              value={sel}
              onChange={(e) => {
                const v = e.target.value;
                set(items.map((x) => (x.id === it.id ? { ...x, t: v === "url" ? "https://" : v } : x)));
              }}
            >
              <option value="produk">Halaman: Semua produk</option>
              {targets.map((b) => (
                <option key={b.id} value={`b:${b.id}`}>
                  Bagian: {labelOf(b)}
                </option>
              ))}
              <option value="url">Tautan luar (https://…)</option>
            </select>
            {(ext || sel === "url") && (
              <input
                className="input !min-h-[40px] text-[0.9rem]"
                value={it.t}
                placeholder="https://"
                aria-label={`Tautan menu ${i + 1}`}
                onChange={(e) => set(items.map((x) => (x.id === it.id ? { ...x, t: e.target.value.trim() } : x)))}
              />
            )}
          </div>
        );
      })}
      <button
        type="button"
        className="btn btn-soft btn-sm justify-self-start"
        disabled={items.length >= 8}
        onClick={() => {
          const first = targets.find((b) => !items.some((x) => x.t === `b:${b.id}`));
          set([...items, { id: newId(), l: first ? BLOCK_DEFS[first.type].label : "Menu baru", t: first ? `b:${first.id}` : "produk" }]);
        }}
      >
        <Plus size={15} /> Tambah menu
      </button>
    </div>
  );
}

/* ---------- Tautan kontak ---------- */
export function LinksEditor({ value, shop, onChange }: { value: string; shop: SiteShop; onChange: (v: string) => void }) {
  // belum pernah diubah: mulai dari WhatsApp/Instagram/kota di Pengaturan
  const items = value ? readJson<ContactLink>(value) : linksFromShop(shop).map((l) => ({ ...l, id: newId() }));
  const set = (next: ContactLink[]) => onChange(JSON.stringify(next));
  const [adding, setAdding] = useState(false);
  return (
    <div className="grid gap-2.5">
      <p className="text-[0.84rem] text-ink-2">WhatsApp, media sosial, toko online, atau tautan lain. Logonya muncul otomatis.</p>
      {items.map((l, i) => {
        const p = PLATFORMS[l.k];
        return (
          <div key={l.id} className="grid gap-2 rounded-[14px] border border-line bg-card p-2.5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper-2">
                <SocialLogo k={l.k} size={19} />
              </span>
              <select
                className="input !min-h-[38px] min-w-0 flex-1 text-[0.9rem]"
                value={l.k}
                aria-label={`Jenis tautan ${i + 1}`}
                onChange={(e) => set(items.map((x) => (x.id === l.id ? { ...x, k: e.target.value as SocialKey } : x)))}
              >
                {SOCIAL_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {PLATFORMS[k].label}
                  </option>
                ))}
              </select>
              <RowTools i={i} n={items.length} label={p.label} onMove={(d) => set(move(items, i, d))} onDelete={() => set(items.filter((x) => x.id !== l.id))} />
            </div>
            <input
              className="input !min-h-[40px] text-[0.92rem]"
              value={l.v}
              maxLength={200}
              placeholder={p.placeholder}
              aria-label={`${p.hint} ${p.label}`}
              onChange={(e) => set(items.map((x) => (x.id === l.id ? { ...x, v: e.target.value } : x)))}
            />
            {(l.k === "lainnya" || l.k === "website") && (
              <input
                className="input !min-h-[40px] text-[0.92rem]"
                value={l.l ?? ""}
                maxLength={60}
                placeholder="Tulisan yang tampil (boleh kosong)"
                aria-label="Tulisan tautan"
                onChange={(e) => set(items.map((x) => (x.id === l.id ? { ...x, l: e.target.value } : x)))}
              />
            )}
          </div>
        );
      })}
      {adding ? (
        <div className="grid grid-cols-3 gap-1.5 rounded-[14px] border border-line bg-paper-2/60 p-2 sm:grid-cols-4">
          {SOCIAL_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              className="flex flex-col items-center gap-1 rounded-[10px] bg-card px-1 py-2 text-[0.72rem] font-semibold text-ink-2 hover:ring-2 hover:ring-iris/30"
              onClick={() => {
                set([...items, { id: newId(), k, v: "" }]);
                setAdding(false);
              }}
            >
              <SocialLogo k={k} size={22} />
              <span className="line-clamp-1">{PLATFORMS[k].label}</span>
            </button>
          ))}
        </div>
      ) : (
        <button type="button" className="btn btn-soft btn-sm justify-self-start" disabled={items.length >= 20} onClick={() => setAdding(true)}>
          <Plus size={15} /> Tambah kontak / sosmed
        </button>
      )}
    </div>
  );
}

/* ---------- Kartu katalog ---------- */
export function CardsEditor({ value, products, onChange }: { value: string; products: SiteProduct[]; onChange: (v: string) => void }) {
  const toast = useToast();
  const fromProduct = (p: SiteProduct): CatalogCard => ({ id: newId(), n: p.name, p: p.price, d: p.description.slice(0, 300), ...(p.image_id ? { img: p.image_id } : {}), pid: p.id, cat: p.category });
  // belum diatur: mulai dari produk yang ditampilkan
  const items = value ? readJson<CatalogCard>(value) : products.map(fromProduct);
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
        Beranda menampilkan <b>6 kartu pertama</b>. Kalau lebih, muncul tombol <b>Lihat semua produk</b> ke halaman Produk.
      </p>
      <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => (void onFile(e.target.files?.[0]), (e.target.value = ""))} />
      {items.map((c, i) => (
        <div key={c.id} className={cx("grid gap-2 rounded-[14px] border bg-card p-2.5", i < 6 ? "border-line" : "border-dashed border-line-2")}>
          <div className="flex items-start gap-2.5">
            <button
              type="button"
              className="group relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[12px] bg-paper-2"
              onClick={() => {
                target.current = c.id;
                file.current?.click();
              }}
              aria-label={`Ganti foto ${c.n || "kartu"}`}
              title="Ganti foto"
            >
              <ProductImage imageId={c.img ?? null} category={c.cat ?? "lainnya"} name={c.n} className="absolute inset-0 h-full w-full" />
              <span className="absolute inset-0 grid place-items-center bg-ink/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
                {busy === c.id ? <YarnLoader size={18} /> : c.img ? <RefreshCw size={17} /> : <ImagePlus size={18} />}
              </span>
            </button>
            <div className="grid min-w-0 flex-1 gap-1.5">
              <input className="input !min-h-[38px] text-[0.92rem]" value={c.n} maxLength={80} placeholder="Nama produk" aria-label={`Nama kartu ${i + 1}`} onChange={(e) => upd(c.id, { n: e.target.value })} />
              <NumInput value={c.p || null} onChange={(n) => upd(c.id, { p: n ?? 0 })} placeholder="Harga (kosong = Tanya)" aria-label={`Harga kartu ${i + 1}`} className="!min-h-[38px] text-[0.92rem]" />
            </div>
            <RowTools i={i} n={items.length} label={c.n || "kartu"} onMove={(d) => set(move(items, i, d))} onDelete={() => set(items.filter((x) => x.id !== c.id))} />
          </div>
          <textarea className="input min-h-[60px] text-[0.9rem]" value={c.d} maxLength={300} placeholder="Deskripsi singkat" aria-label={`Deskripsi kartu ${i + 1}`} onChange={(e) => upd(c.id, { d: e.target.value })} />
          <p className="flex items-center gap-1.5 text-[0.76rem] text-ink-3">
            {i >= 6 ? "Tampil di halaman Produk" : "Tampil di beranda"}
            {c.pid && (
              <>
                {" · "}
                <Link2 size={12} /> terhubung ke menu Produk
              </>
            )}
            {c.p ? ` · ${rupiah(c.p)}` : ""}
          </p>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-soft btn-sm" disabled={items.length >= 60} onClick={() => set([...items, { id: newId(), n: "", p: 0, d: "" }])}>
          <Plus size={15} /> Tambah kartu
        </button>
        {unused.length > 0 && (
          <select
            className="input !min-h-[38px] w-auto max-w-full text-[0.88rem]"
            value=""
            aria-label="Ambil dari menu Produk"
            onChange={(e) => {
              const p = products.find((x) => x.id === e.target.value);
              if (p) set([...items, fromProduct(p)]);
            }}
          >
            <option value="">＋ Ambil dari menu Produk…</option>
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

/* ---------- Tujuan tombol ---------- */
const LEGACY: Record<string, Block["type"]> = {
  katalog: "catalog", pesan: "order", kontak: "contact", tentang: "about", galeri: "gallery", proses: "process", ulasan: "testimonials", tanya: "faq",
};
/** Pilih ke mana tombol mengarah: WhatsApp, halaman semua produk, bagian mana pun di beranda, atau tautan luar. */
export function LinkPicker({ value, blocks, self, label, onChange }: { value: string; blocks: Block[]; self?: string; label: string; onChange: (v: string) => void }) {
  const targets = blocks.filter((b) => b.type !== "navbar" && b.id !== self);
  const labelOf = (b: Block) => `${BLOCK_DEFS[b.type].label}${b.props.title ? ` · ${b.props.title.slice(0, 24)}` : ""}`;
  const legacy = LEGACY[value] ? targets.find((b) => b.type === LEGACY[value]) : undefined;
  const ext = /^https?:/i.test(value);
  const sel = ext ? "url" : legacy ? `b:${legacy.id}` : value === "wa" || value === "produk" || targets.some((b) => `b:${b.id}` === value) ? value : "";
  return (
    <div className="grid gap-2">
      <select className="input" aria-label={label} value={sel} onChange={(e) => onChange(e.target.value === "url" ? "https://" : e.target.value)}>
        {sel === "" && <option value="">Pilih tujuan…</option>}
        <option value="wa">Chat WhatsApp toko</option>
        <option value="produk">Halaman: Semua produk</option>
        {targets.map((b) => (
          <option key={b.id} value={`b:${b.id}`}>
            Bagian: {labelOf(b)}
          </option>
        ))}
        <option value="url">Tautan luar (https://…)</option>
      </select>
      {sel === "url" && (
        <input className="input" value={value} placeholder="https://" aria-label={`${label} (alamat)`} maxLength={300} onChange={(e) => onChange(e.target.value.trim())} />
      )}
    </div>
  );
}
