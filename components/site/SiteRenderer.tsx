import { MessageCircle, ArrowRight, ArrowLeft, Megaphone, Heart, Sparkles, Gift } from "lucide-react";
import type { Block, CatalogCard, ContactLink, NavItem } from "@/lib/blocks";
import { themeOf, readJson } from "@/lib/blocks";
import { PLATFORMS, SocialLogo, linkText, linksFromShop } from "./social";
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

/** Batas kartu katalog di beranda; sisanya di halaman Produk. */
export const HOME_CARDS = 6;

/** Kartu katalog: daftar yang diatur pemilik, atau (bila belum diatur) diambil otomatis dari menu Produk. */
export function catalogCards(block: Block | undefined, products: SiteProduct[]): (CatalogCard & { product?: SiteProduct })[] {
  const own = readJson<CatalogCard>(block?.props.items);
  if (own.length) return own.map((c) => ({ ...c, product: c.pid ? products.find((p) => p.id === c.pid) : undefined }));
  return products.map((p) => ({ id: p.id, n: p.name, p: p.price, d: p.description, img: p.image_id ?? undefined, pid: p.id, cat: p.category, product: p }));
}

function navHref(t: string, shop: SiteShop, page: "home" | "produk", preview?: boolean) {
  if (t === "produk") return preview ? undefined : `/s/${shop.slug}/produk`;
  if (t.startsWith("b:")) return preview ? undefined : page === "home" ? `#b-${t.slice(2)}` : `/s/${shop.slug}#b-${t.slice(2)}`;
  return preview ? undefined : t;
}

function NavBar({ block, shop, page, preview }: { block: Block; shop: SiteShop; page: "home" | "produk"; preview?: boolean }) {
  const items = readJson<NavItem>(block.props.items);
  return (
    <nav className="sticky top-0 z-20 border-b backdrop-blur-md" style={{ borderColor: "var(--s-line)", background: "color-mix(in srgb, var(--s-bg) 86%, transparent)" }}>
      <div className="mx-auto flex min-h-[68px] max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2 @3xl:flex-nowrap @3xl:px-8">
        <a href={preview ? undefined : page === "home" ? "#top" : `/s/${shop.slug}`} className="s-display min-w-0 truncate text-[1.45rem]">
          <T k="brand" v={block.props.brand || shop.name} placeholder="Nama toko" />
        </a>
        {items.length > 0 && (
          <div className="no-scrollbar order-3 -mx-1 flex w-full gap-5 overflow-x-auto px-1 pb-1 text-[0.95rem] font-medium @3xl:order-2 @3xl:w-auto @3xl:gap-7 @3xl:pb-0 @3xl:text-[0.98rem]">
            {items.map((it) => {
              const ext = /^https?:/i.test(it.t);
              const active = page === "produk" && it.t === "produk";
              return (
                <a
                  key={it.id}
                  href={navHref(it.t, shop, page, preview)}
                  data-nav-target={it.t}
                  target={ext && !preview ? "_blank" : undefined}
                  rel={ext ? "noopener noreferrer" : undefined}
                  className="shrink-0 whitespace-nowrap opacity-80 transition-opacity hover:opacity-100"
                  style={active ? { opacity: 1, color: "var(--s-accent)" } : undefined}
                >
                  {it.l || "Menu"}
                </a>
              );
            })}
          </div>
        )}
        {shop.whatsapp && block.props.chat && (
          <a
            href={preview ? undefined : waLink(shop.whatsapp, `Halo ${shop.name}, saya tertarik dengan karya buatan tangannya.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="s-btn order-2 !min-h-[42px] shrink-0 !px-4 text-[0.95rem] @3xl:order-3"
          >
            <MessageCircle size={18} /> <T k="chat" v={block.props.chat} placeholder="Chat" />
          </a>
        )}
      </div>
    </nav>
  );
}

export function SiteRenderer({
  shop,
  blocks,
  products,
  preview,
  renderBlock,
  page = "home",
}: {
  shop: SiteShop;
  blocks: Block[];
  products: SiteProduct[];
  preview?: boolean;
  renderBlock?: (b: Block, node: React.ReactNode) => React.ReactNode;
  /** "produk": halaman semua kartu katalog */
  page?: "home" | "produk";
}) {
  const theme = themeOf(shop.theme);
  const nav = blocks.find((b) => b.type === "navbar");
  const body = blocks.filter((b) => b.type !== "navbar");
  const navNode = nav ? <NavBar block={nav} shop={shop} page={page} preview={preview} /> : null;
  const catalog = body.find((b) => b.type === "catalog");
  return (
    <div className="site @container min-h-full" style={theme.vars as React.CSSProperties}>
      {nav && (renderBlock ? <div className="sticky top-0 z-20">{renderBlock(nav, navNode)}</div> : navNode)}
      {page === "produk" ? (
        <Section>
          <a href={`/s/${shop.slug}`} className="mb-6 inline-flex items-center gap-1.5 text-[0.98rem] font-semibold" style={{ color: "var(--s-accent)" }}>
            <ArrowLeft size={17} /> Beranda
          </a>
          <h1 className="s-display mb-3 block text-[2.4rem] @3xl:text-[3.2rem]">{catalog?.props.title || "Semua produk"}</h1>
          {catalog?.props.subtitle && (
            <p className="mb-10 max-w-2xl text-[1.08rem] leading-relaxed" style={muted}>
              {catalog.props.subtitle}
            </p>
          )}
          <CardGrid cards={catalogCards(catalog, products)} />
        </Section>
      ) : (
        <div id="top">
          {body.map((b) => {
            const node = <BlockView key={b.id} block={b} shop={shop} products={products} preview={preview} page={page} />;
            return (
              <div key={b.id} id={`b-${b.id}`} className="scroll-mt-24">
                {renderBlock ? renderBlock(b, node) : node}
              </div>
            );
          })}
        </div>
      )}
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

function CardGrid({ cards }: { cards: ReturnType<typeof catalogCards> }) {
  if (!cards.length) return <p style={muted}>Produk akan tampil di sini setelah ditambahkan.</p>;
  return (
    <div className="grid gap-5 @lg:grid-cols-2 @4xl:grid-cols-3">
      {cards.map((c) => (
        <article key={c.id} className="s-card group overflow-hidden">
          <div className="relative aspect-[4/3] overflow-hidden">
            <ProductImage
              imageId={c.img ?? null}
              category={c.cat ?? c.product?.category ?? "lainnya"}
              name={c.n}
              className="absolute inset-0 block h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
            />
          </div>
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[1.15rem] leading-snug font-semibold">{c.n || "Produk"}</h3>
              <p className="shrink-0 text-[1.05rem] font-bold tabular">{c.p ? rupiah(c.p) : "Tanya"}</p>
            </div>
            {c.d && (
              <p className="mt-2 line-clamp-2 text-[0.98rem] leading-relaxed" style={muted}>
                {c.d}
              </p>
            )}
            {c.product && (
              <p className="mt-4 text-[0.92rem] font-semibold" style={{ color: "var(--s-accent)" }}>
                {c.product.stock > 0 ? `Tersedia ${c.product.stock}` : c.product.made_to_order ? "Dibuat setelah dipesan" : "Sedang habis"}
              </p>
            )}
          </div>
        </article>
      ))}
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

type Ctx = { shop: SiteShop; preview?: boolean; page: "home" | "produk" };

/** Alamat tujuan tombol. target: wa | produk | b:<idBlok> | nama bagian | https://… */
function linkFor(target: string, { shop, preview, page }: Ctx) {
  if (preview) return undefined;
  if (target === "wa") return shop.whatsapp ? waLink(shop.whatsapp, `Halo ${shop.name}!`) : undefined;
  if (target === "produk") return `/s/${shop.slug}/produk`;
  if (/^https?:/i.test(target)) return target;
  const hash = target.startsWith("b:") ? `#b-${target.slice(2)}` : `#${target}`;
  return page === "home" ? hash : `/s/${shop.slug}${hash}`;
}
function LinkBtn({ target, ctx, className, style, children }: { target: string; ctx: Ctx; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const out = target === "wa" || /^https?:/i.test(target);
  return (
    <a href={linkFor(target, ctx)} data-link-target={target} target={out ? "_blank" : undefined} rel={out ? "noopener noreferrer" : undefined} className={className} style={style}>
      {children}
    </a>
  );
}

function BlockView({ block, shop, products, preview, page = "home" }: { block: Block; shop: SiteShop; products: SiteProduct[]; preview?: boolean; page?: "home" | "produk" }) {
  const p = block.props;
  const ctx: Ctx = { shop, preview, page };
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
                <LinkBtn target={p.target || "katalog"} ctx={ctx} className="s-btn">
                  <T k="cta" v={p.cta} placeholder="Tulisan tombol" /> <ArrowRight size={18} />
                </LinkBtn>
                {p.cta2 && (
                  <LinkBtn target={p.target2 || "wa"} ctx={ctx} className="s-btn s-btn-ghost">
                    <T k="cta2" v={p.cta2} placeholder="Tombol kedua" />
                  </LinkBtn>
                )}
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
              <LinkBtn target={p.target} ctx={ctx} className="inline-flex items-center gap-1 underline underline-offset-4">
                <T k="button" v={p.button} placeholder="Tulisan tautan" /> <ArrowRight size={16} />
              </LinkBtn>
            )}
          </div>
        </div>
      );
    case "about":
      return (
        <Section id="tentang" soft>
          <div className="grid gap-10 @3xl:grid-cols-[1fr_2fr] @3xl:items-start">
            <div>
              <T k="label" v={p.label ?? "Tentang kami"} as="p" className="block text-[0.95rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--s-accent)" }} placeholder="Label kecil" />
              <p className="s-display mt-4 text-[4.5rem] leading-none">
                <T k="since" v={p.since} placeholder="Tahun" />
                <T k="sinceLabel" v={p.sinceLabel ?? "mulai berkarya"} as="span" className="mt-2 block text-[1rem] font-medium" style={{ fontFamily: "var(--s-body)", color: "var(--s-muted)" }} placeholder="Teks di bawah tahun" />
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
    case "catalog": {
      const cards = catalogCards(block, products);
      return (
        <Section id="katalog">
          <Heading title={p.title} subtitle={p.subtitle} />
          <CardGrid cards={cards.slice(0, HOME_CARDS)} />
          {cards.length > HOME_CARDS && (
            <div className="mt-8 text-center">
              <a href={preview ? undefined : `/s/${shop.slug}/produk`} className="s-btn">
                Lihat semua produk ({cards.length}) <ArrowRight size={18} />
              </a>
            </div>
          )}
        </Section>
      );
    }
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
            <LinkBtn
              target={p.target}
              ctx={ctx}
              className="mt-8 inline-flex min-h-[52px] items-center gap-2 px-7 text-[1.05rem] font-semibold"
              style={{ background: "var(--s-accent-ink)", color: "var(--s-accent)", borderRadius: "999px" }}
            >
              <T k="button" v={p.button} placeholder="Tulisan tombol" /> <ArrowRight size={18} />
            </LinkBtn>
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
              {(() => {
                const links = p.links ? readJson<ContactLink>(p.links) : linksFromShop(shop);
                if (!links.length) return <p style={muted}>Tambahkan WhatsApp, media sosial, atau toko online lewat panel Ubah di editor.</p>;
                return links.map((l) => {
                  const href = l.v ? PLATFORMS[l.k].url(l.v) : undefined;
                  const inner = (
                    <>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-sm">
                        <SocialLogo k={l.k} size={22} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[1.06rem] font-semibold">{linkText(l) || PLATFORMS[l.k].label}</span>
                        <span className="block text-[0.85rem]" style={muted}>
                          {PLATFORMS[l.k].label}
                        </span>
                      </span>
                      {href && <ArrowRight size={18} className="ml-auto shrink-0" />}
                    </>
                  );
                  return href ? (
                    <a key={l.id} className="s-card flex items-center gap-4 p-4" href={preview ? undefined : href} target="_blank" rel="noopener noreferrer">
                      {inner}
                    </a>
                  ) : (
                    <div key={l.id} className="s-card flex items-center gap-4 p-4">
                      {inner}
                    </div>
                  );
                });
              })()}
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
