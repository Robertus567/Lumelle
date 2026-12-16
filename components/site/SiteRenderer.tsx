import { MessageCircle, ArrowRight, ArrowLeft, Megaphone, Heart, Sparkles, Gift } from "lucide-react";
import type { Block, BlockType, CatalogCard, ContactLink, FaqItem, NavItem, Review, SiteMap } from "@/lib/blocks";
import { themeOf, readJson, MAX_LINKS } from "@/lib/blocks";
import { LangToggle } from "@/components/common/Lang";
import { PLATFORMS, SocialLogo, linkText, linksFromShop } from "./social";
import { rupiah, waLink } from "@/lib/format";
import { ProductImage } from "@/components/ProductArt";
import { OrderForm } from "./OrderForm";
import { NavMenu, type NavLink } from "./NavMenu";
import { T } from "./Editable";
import { makeT, type Lang, type T as TFn } from "@/lib/i18n";
import { pl } from "./social";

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

/** Batas kartu katalog di beranda; sisanya di halaman Produk. */
export const HOME_CARDS = 6;

/** Kartu katalog: otomatis dari menu Produk, atau daftar yang diatur sendiri oleh pemilik. */
export function catalogCards(block: Block | undefined, products: SiteProduct[]): (CatalogCard & { product?: SiteProduct })[] {
  const own = readJson<CatalogCard>(block?.props.items);
  if (block?.props.mode === "manual" && own.length) return own.map((c) => ({ ...c, product: c.pid ? products.find((p) => p.id === c.pid) : undefined }));
  return products.map((p) => ({ id: p.id, n: p.name, p: p.price, d: p.description, img: p.image_id ?? undefined, pid: p.id, cat: p.category, product: p }));
}

/** Produk untuk gambar: yang dipilih pemilik, atau produk yang punya foto lebih dulu. */
function pictureProducts(products: SiteProduct[], pick: string | undefined, max: number) {
  const ids = (pick ?? "").split(",").filter(Boolean);
  if (ids.length) {
    const chosen = ids.map((id) => products.find((p) => p.id === id)).filter((p): p is SiteProduct => !!p);
    if (chosen.length) return chosen.slice(0, max);
  }
  return [...products].sort((a, b) => Number(!!b.image_id) - Number(!!a.image_id)).slice(0, max);
}

/* ---------- Tautan ---------- */
type Ctx = { shop: SiteShop; preview?: boolean; map?: SiteMap; /** null = halaman Semua produk */ pagePath: string | null; t: TFn };

const LEGACY_ANCHOR: Record<string, BlockType> = {
  katalog: "catalog",
  pesan: "order",
  kontak: "contact",
  tentang: "about",
  galeri: "gallery",
  proses: "process",
  ulasan: "testimonials",
  tanya: "faq",
};
const pageUrl = (shop: SiteShop, path: string) => `/s/${shop.slug}${path ? `/${path}` : ""}`;

/** Alamat tujuan. target: wa | produk | p:<idHalaman> | b:<idBlok> | nama bagian lama | https://… */
export function linkFor(target: string, { shop, preview, map, pagePath }: Ctx): string | undefined {
  if (preview) return undefined;
  if (target === "wa") return shop.whatsapp ? waLink(shop.whatsapp, `Halo ${shop.name}!`) : undefined;
  if (target === "produk") return `/s/${shop.slug}/produk`;
  if (/^https?:/i.test(target)) return target;
  if (target.startsWith("p:")) {
    const pg = map?.pages.find((p) => p.id === target.slice(2));
    return pg ? pageUrl(shop, pg.path) : undefined;
  }
  let blockId = target.startsWith("b:") ? target.slice(2) : null;
  if (!blockId && LEGACY_ANCHOR[target]) blockId = map?.firstOfType[LEGACY_ANCHOR[target]] ?? null;
  if (!blockId) return pagePath === "" ? `#${target}` : `${pageUrl(shop, "")}#${target}`;
  const path = map?.blockPage[blockId] ?? "";
  return path === pagePath ? `#b-${blockId}` : `${pageUrl(shop, path)}#b-${blockId}`;
}
const isOut = (t: string) => t === "wa" || /^https?:/i.test(t);

function LinkBtn({ target, ctx, className, style, children }: { target: string; ctx: Ctx; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  const out = isOut(target);
  return (
    <a href={linkFor(target, ctx)} data-link-target={target} target={out ? "_blank" : undefined} rel={out ? "noopener noreferrer" : undefined} className={className} style={style}>
      {children}
    </a>
  );
}

/* ---------- Menu atas ---------- */
function NavBar({ block, ctx }: { block: Block; ctx: Ctx }) {
  const t = ctx.t;
  const { shop, preview, pagePath } = ctx;
  const items = readJson<NavItem>(block.props.items);
  const pageOf = (t: string) => (t === "produk" ? null : t.startsWith("p:") ? ctx.map?.pages.find((p) => p.id === t.slice(2))?.path : undefined);
  const links: NavLink[] = items.map((it) => {
    const pg = pageOf(it.t);
    return { id: it.id, label: it.l || "Menu", href: linkFor(it.t, ctx), external: isOut(it.t), active: pg !== undefined && pg === pagePath };
  });
  const chatHref = preview ? undefined : waLink(shop.whatsapp, `Halo ${shop.name}, saya tertarik dengan karya buatan tangannya.`);
  const showChat = !!(shop.whatsapp && block.props.chat);
  return (
    <nav className="sticky top-0 z-20 border-b backdrop-blur-md" style={{ borderColor: "var(--s-line)", background: "color-mix(in srgb, var(--s-bg) 90%, transparent)" }}>
      <div className="relative mx-auto flex min-h-[64px] max-w-6xl items-center gap-3 px-4 @md:px-5 @3xl:px-8">
        <a href={preview ? undefined : pageUrl(shop, "")} className="s-display min-w-0 flex-1 truncate text-[1.3rem] @md:text-[1.45rem] @5xl:flex-none">
          <T k="brand" v={block.props.brand || shop.name} placeholder={t("Nama toko", "Shop name")} />
        </a>
        {links.length > 0 && (
          <div className="hidden flex-1 items-center justify-center gap-7 text-[0.98rem] font-medium @5xl:flex">
            {links.map((l) => (
              <a
                key={l.id}
                href={l.href}
                target={l.external ? "_blank" : undefined}
                rel={l.external ? "noopener noreferrer" : undefined}
                className="max-w-[180px] truncate whitespace-nowrap opacity-80 transition-opacity hover:opacity-100"
                style={l.active ? { opacity: 1, color: "var(--s-accent)" } : undefined}
              >
                {l.label}
              </a>
            ))}
          </div>
        )}
        {showChat && (
          <a href={chatHref} target="_blank" rel="noopener noreferrer" className="s-btn !min-h-[42px] shrink-0 !px-3.5 text-[0.95rem] @md:!px-4" aria-label={t("Chat WhatsApp", "Chat on WhatsApp")}>
            <MessageCircle size={18} />
            <span className="hidden @sm:inline">
              <T k="chat" v={block.props.chat} placeholder="Chat" />
            </span>
          </a>
        )}
        <NavMenu links={links} />
      </div>
    </nav>
  );
}

/* ---------- Halaman ---------- */
export function SiteRenderer({
  shop,
  blocks,
  products,
  preview,
  renderBlock,
  map,
  pagePath = "",
  lang = "id",
}: {
  shop: SiteShop;
  /** Menu Atas (bila ada) lalu widget halaman ini */
  blocks: Block[];
  products: SiteProduct[];
  preview?: boolean;
  renderBlock?: (b: Block, node: React.ReactNode) => React.ReactNode;
  map?: SiteMap;
  /** alamat halaman ini ("" beranda); null untuk halaman Semua produk */
  pagePath?: string | null;
  lang?: Lang;
}) {
  const t = makeT(lang);
  const theme = themeOf(shop.theme);
  const ctx: Ctx = { shop, preview, map, pagePath, t };
  const nav = blocks.find((b) => b.type === "navbar");
  const body = blocks.filter((b) => b.type !== "navbar");
  const navNode = nav ? <NavBar block={nav} ctx={ctx} /> : null;
  const catalog = body.find((b) => b.type === "catalog");
  return (
    <div className="site @container min-h-full overflow-x-clip" style={theme.vars as React.CSSProperties}>
      {nav && (renderBlock ? <div className="sticky top-0 z-20">{renderBlock(nav, navNode)}</div> : navNode)}
      {pagePath === null ? (
        <Section>
          <a href={pageUrl(shop, "")} className="mb-6 inline-flex items-center gap-1.5 text-[0.98rem] font-semibold" style={{ color: "var(--s-accent)" }}>
            <ArrowLeft size={17} />{t(" Beranda", " Home")}
          </a>
          <h1 className="s-display mb-3 block text-[2.2rem] @3xl:text-[3.2rem]">{catalog?.props.title || t("Semua produk", "All products")}</h1>
          {catalog?.props.subtitle && (
            <p className="mb-10 max-w-2xl text-[1.08rem] leading-relaxed" style={muted}>
              {catalog.props.subtitle}
            </p>
          )}
          <CardGrid t={t} cards={catalogCards(catalog, products)} />
        </Section>
      ) : (
        <div id="top">
          {body.map((b) => {
            const node = <BlockView key={b.id} block={b} ctx={ctx} products={products} />;
            return (
              <div key={b.id} id={`b-${b.id}`} className="scroll-mt-20">
                {renderBlock ? renderBlock(b, node) : node}
              </div>
            );
          })}
        </div>
      )}
      <footer className="border-t" style={{ borderColor: "var(--s-line)" }}>
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-[0.95rem] @xl:flex-row @xl:items-center @xl:justify-between @3xl:px-8" style={{ color: "var(--s-muted)" }}>
          <span>
            © {new Date().getFullYear()} {shop.name}
            {shop.city ? ` · ${shop.city}` : ""}
          </span>
          <span className="flex items-center gap-3">
            {!preview && <LangToggle compact className="!min-h-[34px] !w-[34px]" />}
            {t("Dibuat dengan Lumelle", "Made with Lumelle")}
          </span>
        </div>
      </footer>
    </div>
  );
}

function CardGrid({ cards, t }: { cards: ReturnType<typeof catalogCards>; t: TFn }) {
  if (!cards.length) return <p style={muted}>{t("Produk akan tampil di sini setelah ditambahkan.", "Products will appear here once added.")}</p>;
  return (
    <div className={`grid gap-5 @lg:grid-cols-2 ${cards.length >= 3 ? "@4xl:grid-cols-3" : "@4xl:max-w-4xl"}`}>
      {cards.map((c) => (
        <article key={c.id} className="s-card group flex min-w-0 flex-col overflow-hidden">
          <div className="relative aspect-[4/3] overflow-hidden">
            <ProductImage
              imageId={c.img ?? null}
              category={c.cat ?? c.product?.category ?? "lainnya"}
              name={c.n}
              className="absolute inset-0 block h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
            />
          </div>
          <div className="flex flex-1 flex-col p-5">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <h3 className="min-w-0 text-[1.15rem] leading-snug font-semibold [overflow-wrap:anywhere]">{c.n || t("Produk", "Product")}</h3>
              <p className="shrink-0 text-[1.05rem] font-bold tabular">{c.p ? rupiah(c.p) : t("Tanya", "Ask")}</p>
            </div>
            {c.d && (
              <p className="mt-2 line-clamp-2 text-[0.98rem] leading-relaxed" style={muted}>
                {c.d}
              </p>
            )}
            {c.product && (
              <p className="mt-auto pt-4 text-[0.92rem] font-semibold" style={{ color: "var(--s-accent)" }}>
                {c.product.stock > 0 ? t(`Tersedia ${c.product.stock}`, `Available ${c.product.stock}`) : c.product.made_to_order ? t("Dibuat setelah dipesan", "Made to order") : t("Sedang habis", "Out of stock")}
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
      <div className="mx-auto max-w-6xl px-5 py-14 @3xl:px-8 @3xl:py-24">{children}</div>
    </section>
  );
}

const muted = { color: "var(--s-muted)" };
const H2 = "s-display block text-[2rem] leading-[1.1] [overflow-wrap:anywhere] @md:text-[2.3rem] @3xl:text-[3rem]";

function Heading({ title, subtitle, t }: { title: string; subtitle?: string; t: TFn }) {
  return (
    <div className="mb-10 max-w-2xl">
      <T k="title" v={title} as="h2" className={H2} placeholder={t("Judul bagian", "Section title")} />
      {subtitle !== undefined && <T k="subtitle" v={subtitle} as="p" className="mt-3 block text-[1.08rem] leading-relaxed" style={muted} multiline placeholder={t("Keterangan singkat", "Short description")} />}
    </div>
  );
}

/** Susunan foto sampul untuk 1–4 gambar. */
function HeroPictures({ pics }: { pics: SiteProduct[] }) {
  const img = (pr: SiteProduct, cls: string, style?: React.CSSProperties) => (
    <div key={pr.id} className={`relative overflow-hidden ${cls}`} style={{ borderRadius: "var(--s-radius)", ...style }}>
      <ProductImage imageId={pr.image_id} category={pr.category} name={pr.name} className="absolute inset-0 block h-full w-full" />
    </div>
  );
  const n = pics.length;
  if (n === 1) return <div className="mx-auto w-full max-w-[420px]">{img(pics[0], "aspect-[4/5] w-full")}</div>;
  if (n === 2)
    return (
      <div className="mx-auto grid w-full max-w-[460px] grid-cols-2 gap-3 pb-6">
        {img(pics[0], "aspect-[3/4]")}
        {img(pics[1], "aspect-[3/4]", { transform: "translateY(24px)" })}
      </div>
    );
  if (n === 3)
    return (
      <div className="mx-auto grid w-full max-w-[460px] grid-cols-2 grid-rows-2 gap-3">
        {img(pics[0], "row-span-2 min-h-[220px]")}
        {img(pics[1], "aspect-square")}
        {img(pics[2], "aspect-square")}
      </div>
    );
  return (
    <div className="mx-auto grid w-full max-w-[460px] grid-cols-2 gap-3 pb-6">
      {pics.map((pr, i) => img(pr, "aspect-square", i % 2 ? { transform: "translateY(22px)" } : undefined))}
    </div>
  );
}

/** Susunan galeri rapi untuk 1–7 foto (HP: 2 kolom, layar lebar: 4 kolom). */
const BIG = "@3xl:col-span-2 @3xl:row-span-2";
const GALLERY_WIDE: Record<number, string[]> = {
  1: ["@3xl:col-span-2 @3xl:col-start-2 @3xl:row-span-2"],
  2: [BIG, BIG],
  3: [BIG, "@3xl:row-span-2", "@3xl:row-span-2"],
  4: [BIG, "@3xl:col-span-2", "", ""],
  5: [BIG, "", "", "", ""],
  6: [BIG, "", "", "", "", "@3xl:col-span-4"],
  7: [BIG, "", "", "", "", "@3xl:col-span-2", "@3xl:col-span-2"],
};
function galleryNarrow(i: number, n: number) {
  if (i === 0) return "col-span-2 row-span-2";
  const rest = n - 1;
  return rest % 2 === 1 && i === n - 1 ? "col-span-2" : "";
}

function BlockView({ block, ctx, products }: { block: Block; ctx: Ctx; products: SiteProduct[] }) {
  const t = ctx.t;
  const p = block.props;
  const { shop, preview } = ctx;
  switch (block.type) {
    case "navbar":
      return null;
    case "hero": {
      const withPics = p.media !== "none";
      const pics = withPics ? pictureProducts(products, p.pick, 4) : [];
      const buttons = (
        <div className={`mt-8 flex flex-wrap gap-3 @3xl:mt-9 ${withPics ? "" : "justify-center"}`}>
          <LinkBtn target={p.target || "katalog"} ctx={ctx} className="s-btn">
            <T k="cta" v={p.cta} placeholder={t("Tulisan tombol", "Button text")} /> <ArrowRight size={18} />
          </LinkBtn>
          {p.cta2 && (
            <LinkBtn target={p.target2 || "wa"} ctx={ctx} className="s-btn s-btn-ghost">
              <T k="cta2" v={p.cta2} placeholder={t("Tombol kedua", "Second button")} />
            </LinkBtn>
          )}
        </div>
      );
      if (!withPics)
        return (
          <section className="relative overflow-hidden">
            <svg className="pointer-events-none absolute -top-28 -left-28 h-[220px] w-[220px] opacity-[.09] @xl:h-[300px] @xl:w-[300px] @3xl:-top-24 @3xl:-left-24 @3xl:opacity-[.16] @3xl:h-[460px] @3xl:w-[460px]" viewBox="0 0 200 200" aria-hidden>
              <circle cx="100" cy="100" r="90" fill="var(--s-accent)" />
              {[30, 55, 80, 105, 130, 155].map((y) => (
                <path key={y} d={`M10 ${y}q45 -22 90 0t90 0`} stroke="var(--s-bg)" strokeWidth="5" fill="none" />
              ))}
            </svg>
            <svg className="pointer-events-none absolute -right-24 -bottom-32 h-[220px] w-[220px] opacity-[.12] @xl:h-[300px] @xl:w-[300px] @3xl:-right-20 @3xl:-bottom-28 @3xl:opacity-[.22] @3xl:h-[420px] @3xl:w-[420px]" viewBox="0 0 200 200" aria-hidden>
              <circle cx="100" cy="100" r="88" fill="none" stroke="var(--s-accent)" strokeWidth="10" strokeDasharray="2 16" strokeLinecap="round" />
              <circle cx="100" cy="100" r="58" fill="var(--s-soft)" />
            </svg>
            <div className="relative mx-auto max-w-4xl px-5 py-20 text-center @3xl:px-8 @3xl:py-32">
              <T k="eyebrow" v={p.eyebrow} as="p" className="mx-auto mb-6 inline-flex max-w-full rounded-full px-4 py-1.5 text-[0.92rem] font-semibold" style={{ background: "var(--s-soft)" }} placeholder={t("Teks kecil", "Small text")} />
              <T k="title" v={p.title} as="h1" className="s-display block text-[2.5rem] leading-[1.05] [overflow-wrap:anywhere] @md:text-[3rem] @xl:text-[3.6rem] @4xl:text-[4.8rem]" multiline placeholder={t("Judul utama", "Main heading")} />
              <T k="subtitle" v={p.subtitle} as="p" className="mx-auto mt-6 block max-w-2xl text-[1.1rem] leading-relaxed @3xl:text-[1.2rem]" style={muted} multiline placeholder={t("Kalimat pendukung", "Supporting line")} />
              {buttons}
            </div>
          </section>
        );
      return (
        <section className="relative overflow-hidden">
          <svg className="pointer-events-none absolute -top-16 -right-20 h-[320px] w-[320px] opacity-[.18] @3xl:h-[420px] @3xl:w-[420px]" viewBox="0 0 200 200" aria-hidden>
            <circle cx="100" cy="100" r="90" fill="var(--s-accent)" />
            {[30, 55, 80, 105, 130, 155].map((y) => (
              <path key={y} d={`M10 ${y}q45 -22 90 0t90 0`} stroke="var(--s-bg)" strokeWidth="5" fill="none" />
            ))}
          </svg>
          <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-16 @3xl:grid-cols-[1.25fr_1fr] @3xl:items-center @3xl:px-8 @3xl:py-28">
            <div className="min-w-0">
              <T k="eyebrow" v={p.eyebrow} as="p" className="mb-5 inline-flex max-w-full rounded-full px-3.5 py-1.5 text-[0.92rem] font-semibold" style={{ background: "var(--s-soft)" }} placeholder={t("Teks kecil", "Small text")} />
              <T k="title" v={p.title} as="h1" className="s-display block text-[2.4rem] leading-[1.06] [overflow-wrap:anywhere] @md:text-[2.8rem] @xl:text-[3.4rem] @5xl:text-[4.4rem]" multiline placeholder={t("Judul utama", "Main heading")} />
              <T k="subtitle" v={p.subtitle} as="p" className="mt-6 block max-w-xl text-[1.1rem] leading-relaxed @3xl:text-[1.15rem]" style={muted} multiline placeholder={t("Kalimat pendukung", "Supporting line")} />
              {buttons}
            </div>
            <HeroPictures pics={pics.length ? pics : PLACEHOLDER.slice(0, 4)} />
          </div>
        </section>
      );
    }
    case "announce":
      return (
        <div style={{ background: "var(--s-accent)", color: "var(--s-accent-ink)" }}>
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-5 py-3 text-center text-[1rem] font-semibold">
            <Megaphone size={18} className="shrink-0" />
            <T k="text" v={p.text} placeholder={t("Isi pengumuman", "Announcement text")} />
            {(p.button || !p.text) && (
              <LinkBtn target={p.target} ctx={ctx} className="inline-flex items-center gap-1 underline underline-offset-4">
                <T k="button" v={p.button} placeholder={t("Tulisan tautan", "Link text")} /> <ArrowRight size={16} />
              </LinkBtn>
            )}
          </div>
        </div>
      );
    case "about":
      return (
        <Section id="tentang" soft>
          <div className="grid gap-8 @3xl:grid-cols-[1fr_2fr] @3xl:items-start @3xl:gap-10">
            <div>
              <T k="label" v={p.label ?? t("Tentang kami", "About us")} as="p" className="block text-[0.95rem] font-semibold tracking-[0.14em] uppercase" style={{ color: "var(--s-accent)" }} placeholder={t("Label kecil", "Small label")} />
              <p className="s-display mt-4 text-[3.6rem] leading-none @3xl:text-[4.5rem]">
                <T k="since" v={p.since} placeholder={t("Tahun", "Year")} />
                <T k="sinceLabel" v={p.sinceLabel ?? t("mulai berkarya", "crafting since")} as="span" className="mt-2 block text-[1rem] font-medium" style={{ fontFamily: "var(--s-body)", color: "var(--s-muted)" }} placeholder={t("Teks di bawah tahun", "Text below the year")} />
              </p>
            </div>
            <div className="min-w-0">
              <T k="title" v={p.title} as="h2" className="s-display block text-[2rem] leading-[1.1] [overflow-wrap:anywhere] @3xl:text-[2.8rem]" placeholder={t("Judul", "Title")} />
              <T k="body" v={p.body} as="p" className="mt-5 block text-[1.1rem] leading-[1.75] @3xl:text-[1.15rem]" style={muted} multiline placeholder={t("Ceritakan tokomu", "Tell your shop's story")} />
            </div>
          </div>
        </Section>
      );
    case "text":
      return (
        <Section>
          <div className="mx-auto max-w-3xl">
            <T k="title" v={p.title} as="h2" className="s-display block text-[2rem] leading-[1.1] [overflow-wrap:anywhere] @3xl:text-[2.6rem]" placeholder={t("Judul", "Title")} />
            <T k="body" v={p.body} as="p" className="mt-5 block text-[1.1rem] leading-[1.8] whitespace-pre-line" style={muted} multiline placeholder={t("Tulis isi di sini", "Write the content here")} />
          </div>
        </Section>
      );
    case "features": {
      const icons = [Heart, Sparkles, Gift];
      return (
        <Section>
          <T k="title" v={p.title} as="h2" className={`${H2} mb-10`} placeholder={t("Judul", "Title")} />
          <div className="grid gap-5 @2xl:grid-cols-2 @4xl:grid-cols-3">
            {[1, 2, 3].map((n, i) => {
              const Icon = icons[i];
              return (
                <div key={n} className="s-card min-w-0 p-6">
                  <span className="grid h-12 w-12 place-items-center" style={{ background: "var(--s-soft)", color: "var(--s-accent)", borderRadius: "calc(var(--s-radius) * 0.6)" }}>
                    <Icon size={22} />
                  </span>
                  <T k={`t${n}`} v={p[`t${n}`]} as="h3" className="mt-5 block text-[1.2rem] font-semibold" placeholder={t("Keunggulan", "Highlight")} />
                  <T k={`d${n}`} v={p[`d${n}`]} as="p" className="mt-2 block leading-relaxed" style={muted} multiline placeholder={t("Penjelasan", "Explanation")} />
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
              <div key={n} className="min-w-0">
                <T k={`n${n}`} v={p[`n${n}`]} as="p" className="s-display block text-[3rem] leading-none @3xl:text-[3.4rem]" placeholder={t("Angka", "Number")} />
                <T k={`l${n}`} v={p[`l${n}`]} as="p" className="mt-2 block text-[1.02rem] opacity-80" placeholder={t("Keterangan", "Caption")} />
              </div>
            ))}
          </div>
        </div>
      );
    case "catalog": {
      const cards = catalogCards(block, products);
      return (
        <Section id="katalog">
          <Heading t={t} title={p.title} subtitle={p.subtitle} />
          <CardGrid t={t} cards={cards.slice(0, HOME_CARDS)} />
          {cards.length > HOME_CARDS && (
            <div className="mt-8 text-center">
              <a href={preview ? undefined : `/s/${shop.slug}/produk`} className="s-btn">
                {t("Lihat semua produk (", "See all products (")}{cards.length}) <ArrowRight size={18} />
              </a>
            </div>
          )}
        </Section>
      );
    }
    case "gallery": {
      const own = pictureProducts(products, undefined, 7);
      const pics = own.length ? own : PLACEHOLDER;
      const n = pics.length;
      return (
        <Section id="galeri" soft>
          <Heading t={t} title={p.title} subtitle={p.subtitle} />
          <div className={`grid grid-cols-2 gap-3 @3xl:grid-cols-4 ${n === 1 ? "auto-rows-[160px] @3xl:auto-rows-[220px]" : "auto-rows-[140px] @md:auto-rows-[170px] @3xl:auto-rows-[190px]"}`}>
            {pics.map((pr, i) => {
              const wide = GALLERY_WIDE[n]?.[i] ?? "";
              return (
                <div key={pr.id} className={`relative overflow-hidden ${galleryNarrow(i, n)} ${wide || "@3xl:col-span-1 @3xl:row-span-1"}`} style={{ borderRadius: "var(--s-radius)" }}>
                  <ProductImage imageId={pr.image_id} category={pr.category} name={pr.name} className="absolute inset-0 block h-full w-full" />
                </div>
              );
            })}
          </div>
        </Section>
      );
    }
    case "process":
      return (
        <Section id="proses" soft>
          <T k="title" v={p.title} as="h2" className={`${H2} mb-10`} placeholder={t("Judul", "Title")} />
          <ol className="grid gap-5 @2xl:grid-cols-2 @5xl:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <li key={n} className="s-card min-w-0 p-6">
                <span className="s-display text-[2.6rem] leading-none" style={{ color: "var(--s-accent)" }}>
                  {String(n).padStart(2, "0")}
                </span>
                <T k={`s${n}`} v={p[`s${n}`]} as="p" className="mt-4 block text-[1.08rem] leading-relaxed" multiline placeholder={t("Langkah", "Step")} />
              </li>
            ))}
          </ol>
        </Section>
      );
    case "testimonials": {
      const list = readJson<Review>(p.items);
      const n = list.length;
      const quote = n >= 3 ? "text-[1.25rem] @3xl:text-[1.35rem]" : "text-[1.35rem] @3xl:text-[1.6rem]";
      return (
        <Section id="ulasan">
          <T k="title" v={p.title} as="h2" className={`${H2} mb-10`} placeholder={t("Judul", "Title")} />
          {n === 0 ? (
            <p style={muted}>{t("Tambahkan ulasan pembeli lewat panel Ubah di editor.", "Add buyer reviews from the Edit panel in the editor.")}</p>
          ) : (
            <div className={n === 1 ? "mx-auto max-w-3xl" : n === 2 ? "grid gap-5 @3xl:grid-cols-2" : "gap-5 @2xl:columns-2 @5xl:columns-3"}>
              {list.map((r) => (
                <figure key={r.id} className={`s-card flex min-w-0 break-inside-avoid flex-col p-6 @3xl:p-7 ${n >= 3 ? "mb-5" : ""}`}>
                  <span className="s-display text-[3rem] leading-[0.6]" style={{ color: "var(--s-accent)" }} aria-hidden>
                    “
                  </span>
                  <T k={`items#${r.id}#q`} v={r.q} as="blockquote" className={`s-display mt-3 block leading-snug [overflow-wrap:anywhere] ${quote}`} multiline placeholder={t("Isi ulasan", "Review text")} />
                  <figcaption className="mt-5 flex items-center gap-3 text-[1rem] font-semibold" style={muted}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[0.95rem]" style={{ background: "var(--s-soft)", color: "var(--s-accent)" }}>
                      {(r.n || "?").trim().charAt(0).toUpperCase()}
                    </span>
                    <T k={`items#${r.id}#n`} v={r.n} placeholder={t("Nama pembeli", "Buyer name")} />
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </Section>
      );
    }
    case "faq": {
      const list = readJson<FaqItem>(p.items);
      return (
        <Section id="tanya" soft>
          <T k="title" v={p.title} as="h2" className={`${H2} mb-10`} placeholder={t("Judul", "Title")} />
          {list.length === 0 ? (
            <p style={muted}>{t("Tambahkan pertanyaan lewat panel Ubah di editor.", "Add questions from the Edit panel in the editor.")}</p>
          ) : (
            <div className="grid max-w-3xl gap-3">
              {list.map((f) => (
                <details key={f.id} className="s-card group p-5 [&_summary::-webkit-details-marker]:hidden" open={preview ? true : undefined}>
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[1.08rem] font-semibold">
                    <T k={`items#${f.id}#q`} v={f.q} placeholder={t("Pertanyaan", "Question")} />
                    <span className="text-[1.5rem] leading-none transition-transform duration-300 group-open:rotate-45" style={{ color: "var(--s-accent)" }}>
                      +
                    </span>
                  </summary>
                  <T k={`items#${f.id}#a`} v={f.a} as="p" className="mt-3 block leading-relaxed whitespace-pre-line" style={muted} multiline placeholder={t("Jawaban", "Answer")} />
                </details>
              ))}
            </div>
          )}
        </Section>
      );
    }
    case "cta":
      return (
        <Section>
          <div className="relative overflow-hidden px-6 py-10 text-center @3xl:p-14" style={{ background: "var(--s-accent)", color: "var(--s-accent-ink)", borderRadius: "var(--s-radius)" }}>
            <T k="title" v={p.title} as="h2" className="s-display block text-[2rem] leading-[1.1] [overflow-wrap:anywhere] @3xl:text-[3rem]" placeholder={t("Judul", "Title")} />
            <T k="subtitle" v={p.subtitle} as="p" className="mx-auto mt-4 block max-w-xl text-[1.08rem] leading-relaxed opacity-90" multiline placeholder={t("Kalimat pendukung", "Supporting line")} />
            <LinkBtn
              target={p.target}
              ctx={ctx}
              className="mt-8 inline-flex min-h-[52px] max-w-full items-center gap-2 px-7 text-[1.05rem] font-semibold"
              style={{ background: "var(--s-accent-ink)", color: "var(--s-accent)", borderRadius: "999px" }}
            >
              <T k="button" v={p.button} placeholder={t("Tulisan tombol", "Button text")} /> <ArrowRight size={18} />
            </LinkBtn>
          </div>
        </Section>
      );
    case "order":
      return (
        <Section id="pesan">
          <Heading t={t} title={p.title} subtitle={p.subtitle} />
          <OrderForm slug={shop.slug} products={products.map((x) => ({ id: x.id, name: x.name, price: x.price, stock: x.stock, made_to_order: x.made_to_order }))} preview={preview} />
        </Section>
      );
    case "contact": {
      const links = (p.links ? readJson<ContactLink>(p.links) : linksFromShop(shop)).slice(0, MAX_LINKS);
      return (
        <Section id="kontak" soft>
          <div className="grid gap-8 @3xl:grid-cols-2 @3xl:items-center">
            <div className="min-w-0">
              <T k="title" v={p.title} as="h2" className={H2} placeholder={t("Judul", "Title")} />
              <T k="note" v={p.note} as="p" className="mt-4 block text-[1.08rem] leading-relaxed" style={muted} multiline placeholder={t("Catatan", "Note")} />
            </div>
            <div className="grid min-w-0 gap-3">
              {!links.length && <p style={muted}>{t("Tambahkan WhatsApp, media sosial, atau toko online lewat panel Ubah di editor.", "Add WhatsApp, social media, or online stores from the Edit panel in the editor.")}</p>}
              {links.map((l) => {
                const href = l.u || (l.v ? PLATFORMS[l.k].url(l.v) : undefined);
                const inner = (
                  <>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white shadow-sm">
                      <SocialLogo k={l.k} size={22} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[1.04rem] font-semibold">{linkText(l) || pl(PLATFORMS[l.k].label, t.lang)}</span>
                      <span className="block truncate text-[0.85rem]" style={muted}>
                        {pl(PLATFORMS[l.k].label, t.lang)}
                      </span>
                    </span>
                    {href && <ArrowRight size={18} className="shrink-0" />}
                  </>
                );
                return href ? (
                  <a key={l.id} className="s-card flex items-center gap-4 p-4" href={preview ? undefined : href} target="_blank" rel="noopener noreferrer" data-contact={l.k}>
                    {inner}
                  </a>
                ) : (
                  <div key={l.id} className="s-card flex items-center gap-4 p-4">
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>
        </Section>
      );
    }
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
