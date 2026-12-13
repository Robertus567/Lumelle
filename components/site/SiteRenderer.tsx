import { MessageCircle, AtSign as Instagram, MapPin, ArrowRight, Megaphone, Heart, Sparkles, Gift } from "lucide-react";
import type { Block } from "@/lib/blocks";
import { themeOf } from "@/lib/blocks";
import { rupiah, waLink } from "@/lib/format";
import { ProductImage } from "@/components/ProductArt";
import { OrderForm } from "./OrderForm";
import { T } from "./Editable";

export type SiteShop = {
  name: string;
  slug: string;
  tagline: string;
  city: string;
  whatsapp: string;
  instagram: string;
  theme: string;
};

export type SiteProduct = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  made_to_order: boolean;
  image_id: string | null;
};

const anchor: Partial<Record<Block["type"], string>> = {
  about: "tentang",
  catalog: "katalog",
  gallery: "galeri",
  process: "proses",
  testimonials: "ulasan",
  faq: "tanya",
  order: "pesan",
  contact: "kontak",
};

const NAV_LABEL: Partial<Record<Block["type"], string>> = { about: "Tentang", catalog: "Katalog", gallery: "Galeri", order: "Pesan", contact: "Kontak" };

export function SiteRenderer({
  shop,
  blocks,
  products,
  preview,
  renderBlock,
}: {
  shop: SiteShop;
  blocks: Block[];
  products: SiteProduct[];
  preview?: boolean;
  renderBlock?: (b: Block, node: React.ReactNode) => React.ReactNode;
}) {
  const theme = themeOf(shop.theme);
  const navItems = blocks.filter((b, i, arr) => NAV_LABEL[b.type] && arr.findIndex((x) => x.type === b.type) === i);
  return (
    <div className="site @container min-h-full" style={theme.vars as React.CSSProperties}>
      <nav className="sticky top-0 z-20 border-b backdrop-blur-md" style={{ borderColor: "var(--s-line)", background: "color-mix(in srgb, var(--s-bg) 86%, transparent)" }}>
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5 @3xl:px-8">
          <a href="#top" className="s-display truncate text-[1.45rem]">
            {shop.name}
          </a>
          <div className="hidden items-center gap-7 text-[0.98rem] font-medium @3xl:flex">
            {navItems.map((b) => (
              <a key={b.id} href={`#${anchor[b.type]}`} className="opacity-80 transition-opacity hover:opacity-100">
                {NAV_LABEL[b.type]}
              </a>
            ))}
          </div>
          {shop.whatsapp && (
            <a
              href={preview ? undefined : waLink(shop.whatsapp, `Halo ${shop.name}, saya tertarik dengan karya buatan tangannya.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="s-btn !min-h-[42px] !px-4 text-[0.95rem]"
            >
              <MessageCircle size={18} /> Chat
            </a>
          )}
        </div>
      </nav>
      <div id="top">
        {blocks.map((b) => {
          const node = <BlockView key={b.id} block={b} shop={shop} products={products} preview={preview} />;
          return renderBlock ? <div key={b.id}>{renderBlock(b, node)}</div> : node;
        })}
      </div>
      <footer className="border-t" style={{ borderColor: "var(--s-line)" }}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-[0.95rem] @3xl:px-8" style={{ color: "var(--s-muted)" }}>
          <span>
            © {new Date().getFullYear()} {shop.name}
            {shop.city ? ` · ${shop.city}` : ""}
          </span>
          <span>Dibuat dengan Lumelle</span>
        </div>
      </footer>
    </div>
  );
}

function Section({ id, children, soft }: { id?: string; children: React.ReactNode; soft?: boolean }) {
  return (
    <section id={id} className="scroll-mt-20" style={soft ? { background: "var(--s-soft)" } : undefined}>
      <div className="mx-auto max-w-6xl px-5 py-16 @3xl:px-8 @3xl:py-24">{children}</div>
    </section>
  );
}

const muted = { color: "var(--s-muted)" };

function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-10 max-w-2xl">
      <T k="title" v={title} as="h2" className="s-display block text-[2.2rem] @3xl:text-[3rem]" placeholder="Judul bagian" />
      {subtitle !== undefined && <T k="subtitle" v={subtitle} as="p" className="mt-3 block text-[1.08rem] leading-relaxed" style={muted} multiline placeholder="Keterangan singkat" />}
    </div>
  );
}

function linkFor(target: string, shop: SiteShop, preview?: boolean) {
  if (target === "wa") return preview || !shop.whatsapp ? undefined : waLink(shop.whatsapp, `Halo ${shop.name}!`);
  return `#${target}`;
}

function BlockView({ block, shop, products, preview }: { block: Block; shop: SiteShop; products: SiteProduct[]; preview?: boolean }) {
  const p = block.props;
  switch (block.type) {
    case "hero":
      return (
        <section className="relative overflow-hidden">
          <svg className="pointer-events-none absolute -top-16 -right-20 h-[420px] w-[420px] opacity-[.18]" viewBox="0 0 200 200" aria-hidden>
            <circle cx="100" cy="100" r="90" fill="var(--s-accent)" />
            {[30, 55, 80, 105, 130, 155].map((y) => (
              <path key={y} d={`M10 ${y}q45 -22 90 0t90 0`} stroke="var(--s-bg)" strokeWidth="5" fill="none" />
            ))}
          </svg>
          <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-20 @3xl:grid-cols-[1.3fr_1fr] @3xl:items-center @3xl:px-8 @3xl:py-28">
            <div>
              <T k="eyebrow" v={p.eyebrow} as="p" className="mb-5 inline-flex rounded-full px-3.5 py-1.5 text-[0.92rem] font-semibold" style={{ background: "var(--s-soft)" }} placeholder="Teks kecil" />
              <T k="title" v={p.title} as="h1" className="s-display block text-[2.7rem] @xl:text-[3.4rem] @4xl:text-[4.4rem]" multiline placeholder="Judul utama" />
              <T k="subtitle" v={p.subtitle} as="p" className="mt-6 block max-w-xl text-[1.15rem] leading-relaxed" style={muted} multiline placeholder="Kalimat pendukung" />
              <div className="mt-9 flex flex-wrap gap-3">
                <a href="#katalog" className="s-btn">
                  <T k="cta" v={p.cta} placeholder="Tulisan tombol" /> <ArrowRight size={18} />
                </a>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(products.length ? products.slice(0, 4) : PLACEHOLDER).map((pr, i) => (
                <div key={pr.id} className="aspect-square overflow-hidden" style={{ borderRadius: "var(--s-radius)", transform: i % 2 ? "translateY(22px)" : undefined }}>
                  <ProductImage imageId={pr.image_id} category={pr.category} name={pr.name} className="block h-full w-full" />
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    case "announce":
      return (
        <div style={{ background: "var(--s-accent)", color: "var(--s-accent-ink)" }}>
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-5 py-3 text-center text-[1rem] font-semibold">
            <Megaphone size={18} className="shrink-0" />
            <T k="text" v={p.text} placeholder="Isi pengumuman" />
            {(p.button || !p.text) && (
              <a href={linkFor(p.target, shop, preview)} target={p.target === "wa" ? "_blank" : undefined} rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
                <T k="button" v={p.button} placeholder="Tulisan tautan" /> <ArrowRight size={16} />
              </a>
            )}
          </div>
        </div>
      );
    case "about":
      return (
        <Section id="tentang" soft>
          <div className="grid gap-10 @3xl:grid-cols-[1fr_2fr] @3xl:items-start">
            <div>
              <p className="text-[0.95rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--s-accent)" }}>
                Tentang kami
              </p>
              <p className="s-display mt-4 text-[4.5rem] leading-none">
                <T k="since" v={p.since} placeholder="Tahun" />
                <span className="mt-2 block text-[1rem] font-medium" style={{ fontFamily: "var(--s-body)", color: "var(--s-muted)" }}>
                  mulai berkarya
                </span>
              </p>
            </div>
            <div>
              <T k="title" v={p.title} as="h2" className="s-display block text-[2.2rem] @3xl:text-[2.8rem]" placeholder="Judul" />
              <T k="body" v={p.body} as="p" className="mt-5 block text-[1.15rem] leading-[1.75]" style={muted} multiline placeholder="Ceritakan tokomu" />
            </div>
          </div>
        </Section>
      );
    case "text":
      return (
        <Section>
          <div className="mx-auto max-w-3xl">
            <T k="title" v={p.title} as="h2" className="s-display block text-[2.1rem] @3xl:text-[2.6rem]" placeholder="Judul" />
            <T k="body" v={p.body} as="p" className="mt-5 block text-[1.12rem] leading-[1.8]" style={muted} multiline placeholder="Tulis isi di sini" />
          </div>
        </Section>
      );
    case "features": {
      const icons = [Heart, Sparkles, Gift];
      return (
        <Section>
          <T k="title" v={p.title} as="h2" className="s-display mb-10 block text-[2.2rem] @3xl:text-[3rem]" placeholder="Judul" />
          <div className="grid gap-5 @3xl:grid-cols-3">
            {[1, 2, 3].map((n, i) => {
              const Icon = icons[i];
              return (
                <div key={n} className="s-card p-6">
                  <span className="grid h-12 w-12 place-items-center" style={{ background: "var(--s-soft)", color: "var(--s-accent)", borderRadius: "calc(var(--s-radius) * 0.6)" }}>
                    <Icon size={22} />
                  </span>
                  <T k={`t${n}`} v={p[`t${n}`]} as="h3" className="mt-5 block text-[1.2rem] font-semibold" placeholder="Keunggulan" />
                  <T k={`d${n}`} v={p[`d${n}`]} as="p" className="mt-2 block leading-relaxed" style={muted} multiline placeholder="Penjelasan" />
                </div>
              );
            })}
          </div>
        </Section>
      );
    }
    case "stats":
      return (
        <div style={{ background: "var(--s-ink)", color: "var(--s-bg)" }}>
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 text-center @2xl:grid-cols-3 @3xl:px-8">
            {[1, 2, 3].map((n) => (
              <div key={n}>
                <T k={`n${n}`} v={p[`n${n}`]} as="p" className="s-display block text-[3.4rem] leading-none" placeholder="Angka" />
                <T k={`l${n}`} v={p[`l${n}`]} as="p" className="mt-2 block text-[1.02rem] opacity-80" placeholder="Keterangan" />
              </div>
            ))}
          </div>
        </div>
      );
    case "catalog":
      return (
        <Section id="katalog">
          <Heading title={p.title} subtitle={p.subtitle} />
          {products.length === 0 ? (
            <p style={muted}>Produk akan tampil di sini setelah ditambahkan di menu Produk.</p>
          ) : (
            <div className="grid gap-5 @lg:grid-cols-2 @4xl:grid-cols-3">
              {products.map((pr) => (
                <article key={pr.id} className="s-card group overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ProductImage imageId={pr.image_id} category={pr.category} name={pr.name} className="absolute inset-0 block h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" />
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[1.15rem] leading-snug font-semibold">{pr.name}</h3>
                      <p className="shrink-0 text-[1.05rem] font-bold tabular">{pr.price ? rupiah(pr.price) : "Tanya"}</p>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[0.98rem] leading-relaxed" style={muted}>
                      {pr.description}
                    </p>
                    <p className="mt-4 text-[0.92rem] font-semibold" style={{ color: "var(--s-accent)" }}>
                      {pr.stock > 0 ? `Tersedia ${pr.stock}` : pr.made_to_order ? "Dibuat setelah dipesan" : "Sedang habis"}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Section>
      );
    case "gallery": {
      const pics = products.length ? products.slice(0, 7) : PLACEHOLDER;
      return (
        <Section id="galeri" soft>
          <Heading title={p.title} subtitle={p.subtitle} />
          <div className="grid auto-rows-[150px] grid-cols-2 gap-3 @3xl:auto-rows-[190px] @3xl:grid-cols-4">
            {pics.map((pr, i) => (
              <div
                key={pr.id}
                className={`relative overflow-hidden ${i === 0 ? "col-span-2 row-span-2" : i === 3 ? "@3xl:row-span-2" : ""}`}
                style={{ borderRadius: "var(--s-radius)" }}
              >
                <ProductImage imageId={pr.image_id} category={pr.category} name={pr.name} className="absolute inset-0 block h-full w-full" />
              </div>
            ))}
          </div>
        </Section>
      );
    }
    case "process":
      return (
        <Section id="proses" soft>
          <T k="title" v={p.title} as="h2" className="s-display mb-10 block text-[2.2rem] @3xl:text-[3rem]" placeholder="Judul" />
          <ol className="grid gap-5 @2xl:grid-cols-2 @4xl:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="s-card p-6">
                <span className="s-display text-[2.6rem] leading-none" style={{ color: "var(--s-accent)" }}>
                  {String(n).padStart(2, "0")}
                </span>
                <T k={`s${n}`} v={p[`s${n}`]} as="p" className="mt-4 block text-[1.08rem] leading-relaxed" multiline placeholder="Langkah" />
              </li>
            ))}
          </ol>
        </Section>
      );
    case "testimonials":
      return (
        <Section id="ulasan">
          <T k="title" v={p.title} as="h2" className="s-display mb-10 block text-[2.2rem] @3xl:text-[3rem]" placeholder="Judul" />
          <div className="grid gap-5 @3xl:grid-cols-2">
            {[1, 2].map((n) => (
              <figure key={n} className="s-card p-7">
                <T k={`q${n}`} v={p[`q${n}`]} as="blockquote" className="s-display block text-[1.6rem] leading-snug" multiline placeholder="Isi ulasan" />
                <figcaption className="mt-5 flex gap-1 text-[1rem] font-semibold" style={muted}>
                  — <T k={`n${n}`} v={p[`n${n}`]} placeholder="Nama pembeli" />
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>
      );
    case "faq":
      return (
        <Section id="tanya" soft>
          <T k="title" v={p.title} as="h2" className="s-display mb-10 block text-[2.2rem] @3xl:text-[3rem]" placeholder="Judul" />
          <div className="grid max-w-3xl gap-3">
            {[1, 2, 3].map((n) => (
              <details key={n} className="s-card group p-5 [&_summary::-webkit-details-marker]:hidden" open={preview ? true : undefined}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[1.1rem] font-semibold">
                  <T k={`q${n}`} v={p[`q${n}`]} placeholder="Pertanyaan" />
                  <span className="text-[1.5rem] leading-none transition-transform duration-300 group-open:rotate-45" style={{ color: "var(--s-accent)" }}>
                    +
                  </span>
                </summary>
                <T k={`a${n}`} v={p[`a${n}`]} as="p" className="mt-3 block leading-relaxed" style={muted} multiline placeholder="Jawaban" />
              </details>
            ))}
          </div>
        </Section>
      );
    case "cta":
      return (
        <Section>
          <div className="relative overflow-hidden p-8 text-center @3xl:p-14" style={{ background: "var(--s-accent)", color: "var(--s-accent-ink)", borderRadius: "var(--s-radius)" }}>
            <T k="title" v={p.title} as="h2" className="s-display block text-[2.2rem] @3xl:text-[3rem]" placeholder="Judul" />
            <T k="subtitle" v={p.subtitle} as="p" className="mx-auto mt-4 block max-w-xl text-[1.1rem] leading-relaxed opacity-90" multiline placeholder="Kalimat pendukung" />
            <a
              href={linkFor(p.target, shop, preview)}
              target={p.target === "wa" ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="mt-8 inline-flex min-h-[52px] items-center gap-2 px-7 text-[1.05rem] font-semibold"
              style={{ background: "var(--s-accent-ink)", color: "var(--s-accent)", borderRadius: "999px" }}
            >
              <T k="button" v={p.button} placeholder="Tulisan tombol" /> <ArrowRight size={18} />
            </a>
          </div>
        </Section>
      );
    case "order":
      return (
        <Section id="pesan">
          <Heading title={p.title} subtitle={p.subtitle} />
          <OrderForm slug={shop.slug} products={products.map((x) => x.name)} preview={preview} />
        </Section>
      );
    case "contact":
      return (
        <Section id="kontak" soft>
          <div className="grid gap-8 @3xl:grid-cols-2 @3xl:items-center">
            <div>
              <T k="title" v={p.title} as="h2" className="s-display block text-[2.4rem] @3xl:text-[3rem]" placeholder="Judul" />
              <T k="note" v={p.note} as="p" className="mt-4 block text-[1.1rem] leading-relaxed" style={muted} multiline placeholder="Catatan" />
            </div>
            <div className="grid gap-3">
              {shop.whatsapp && (
                <a className="s-card flex items-center gap-4 p-5" href={preview ? undefined : waLink(shop.whatsapp, `Halo ${shop.name}!`)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle style={{ color: "var(--s-accent)" }} />
                  <span className="text-[1.08rem] font-semibold">WhatsApp</span>
                  <ArrowRight size={18} className="ml-auto" />
                </a>
              )}
              {shop.instagram && (
                <a className="s-card flex items-center gap-4 p-5" href={preview ? undefined : `https://instagram.com/${shop.instagram}`} target="_blank" rel="noopener noreferrer">
                  <Instagram style={{ color: "var(--s-accent)" }} />
                  <span className="text-[1.08rem] font-semibold">@{shop.instagram}</span>
                  <ArrowRight size={18} className="ml-auto" />
                </a>
              )}
              {shop.city && (
                <div className="s-card flex items-center gap-4 p-5">
                  <MapPin style={{ color: "var(--s-accent)" }} />
                  <span className="text-[1.08rem] font-semibold">{shop.city}</span>
                </div>
              )}
              {!shop.whatsapp && !shop.instagram && !shop.city && <p style={muted}>Isi WhatsApp, Instagram, dan kota di menu Pengaturan supaya muncul di sini.</p>}
            </div>
          </div>
        </Section>
      );
  }
}

const PLACEHOLDER: SiteProduct[] = ["boneka", "tas", "bunga", "topi", "gantungan", "dompet", "syal"].map((c, i) => ({
  id: `ph-${i}`,
  name: c,
  category: c,
  description: "",
  price: 0,
  stock: 0,
  made_to_order: true,
  image_id: null,
}));
