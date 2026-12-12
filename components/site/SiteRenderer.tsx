import { MessageCircle, AtSign as Instagram, MapPin, ArrowRight } from "lucide-react";
import type { Block } from "@/lib/blocks";
import { themeOf } from "@/lib/blocks";
import { rupiah, waLink } from "@/lib/format";
import { ProductImage } from "@/components/ProductArt";
import { OrderForm } from "./OrderForm";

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

const anchor: Record<string, string> = {
  about: "tentang",
  catalog: "katalog",
  process: "proses",
  testimonials: "ulasan",
  faq: "tanya",
  order: "pesan",
  contact: "kontak",
};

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
  const navItems = blocks.filter((b) => ["about", "catalog", "order", "contact"].includes(b.type));
  return (
    <div className="site min-h-full" style={theme.vars as React.CSSProperties}>
      <nav
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{ borderColor: "var(--s-line)", background: "color-mix(in srgb, var(--s-bg) 86%, transparent)" }}
      >
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-5 @3xl:px-8">
          <a href="#top" className="s-display truncate text-[1.45rem]">
            {shop.name}
          </a>
          <div className="hidden items-center gap-7 text-[0.98rem] font-medium @3xl:flex">
            {navItems.map((b) => (
              <a key={b.id} href={`#${anchor[b.type]}`} className="opacity-80 transition-opacity hover:opacity-100">
                {b.type === "about" ? "Tentang" : b.type === "catalog" ? "Katalog" : b.type === "order" ? "Pesan" : "Kontak"}
              </a>
            ))}
          </div>
          {shop.whatsapp && (
            <a
              href={preview ? undefined : waLink(shop.whatsapp, `Halo ${shop.name}, saya tertarik dengan karya rajutnya.`)}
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

function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-10 max-w-2xl">
      <h2 className="s-display text-[2.2rem] @3xl:text-[3rem]">{title}</h2>
      {subtitle && (
        <p className="mt-3 text-[1.08rem] leading-relaxed" style={{ color: "var(--s-muted)" }}>
          {subtitle}
        </p>
      )}
    </div>
  );
}

function BlockView({
  block,
  shop,
  products,
  preview,
}: {
  block: Block;
  shop: SiteShop;
  products: SiteProduct[];
  preview?: boolean;
}) {
  const p = block.props;
  switch (block.type) {
    case "hero":
      return (
        <section className="relative overflow-hidden">
          <svg className="pointer-events-none absolute -right-20 -top-16 h-[420px] w-[420px] opacity-[.18]" viewBox="0 0 200 200" aria-hidden>
            <circle cx="100" cy="100" r="90" fill="var(--s-accent)" />
            {[30, 55, 80, 105, 130, 155].map((y) => (
              <path key={y} d={`M10 ${y}q45 -22 90 0t90 0`} stroke="var(--s-bg)" strokeWidth="5" fill="none" />
            ))}
          </svg>
          <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-20 @3xl:grid-cols-[1.3fr_1fr] @3xl:items-center @3xl:px-8 @3xl:py-28">
            <div>
              {p.eyebrow && (
                <p className="mb-5 inline-flex rounded-full px-3.5 py-1.5 text-[0.92rem] font-semibold" style={{ background: "var(--s-soft)" }}>
                  {p.eyebrow}
                </p>
              )}
              <h1 className="s-display text-[2.7rem] @xl:text-[3.4rem] @4xl:text-[4.4rem]">{p.title}</h1>
              <p className="mt-6 max-w-xl text-[1.15rem] leading-relaxed" style={{ color: "var(--s-muted)" }}>
                {p.subtitle}
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a href="#katalog" className="s-btn">
                  {p.cta || "Lihat karya"} <ArrowRight size={18} />
                </a>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {products.slice(0, 4).map((pr, i) => (
                <div
                  key={pr.id}
                  className="aspect-square overflow-hidden"
                  style={{ borderRadius: "var(--s-radius)", transform: i % 2 ? "translateY(22px)" : undefined }}
                >
                  <ProductImage imageId={pr.image_id} category={pr.category} name={pr.name} className="h-full w-full" />
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    case "about":
      return (
        <Section id="tentang" soft>
          <div className="grid gap-10 @3xl:grid-cols-[1fr_2fr] @3xl:items-start">
            <div>
              <p className="text-[0.95rem] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--s-accent)" }}>
                Tentang kami
              </p>
              {p.since && (
                <p className="s-display mt-4 text-[4.5rem] leading-none">
                  {p.since}
                  <span className="mt-2 block text-[1rem] font-medium" style={{ fontFamily: "var(--s-body)", color: "var(--s-muted)" }}>
                    mulai merajut
                  </span>
                </p>
              )}
            </div>
            <div>
              <h2 className="s-display text-[2.2rem] @3xl:text-[2.8rem]">{p.title}</h2>
              <p className="mt-5 text-[1.15rem] leading-[1.75]" style={{ color: "var(--s-muted)" }}>
                {p.body}
              </p>
            </div>
          </div>
        </Section>
      );
    case "catalog":
      return (
        <Section id="katalog">
          <Heading title={p.title} subtitle={p.subtitle} />
          {products.length === 0 ? (
            <p style={{ color: "var(--s-muted)" }}>Produk akan tampil di sini setelah ditambahkan di menu Produk.</p>
          ) : (
            <div className="grid gap-5 @lg:grid-cols-2 @4xl:grid-cols-3">
              {products.map((pr) => (
                <article key={pr.id} className="s-card group overflow-hidden">
                  <div className="aspect-[4/3] overflow-hidden">
                    <ProductImage
                      imageId={pr.image_id}
                      category={pr.category}
                      name={pr.name}
                      className="h-full w-full transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[1.15rem] leading-snug font-semibold">{pr.name}</h3>
                      <p className="shrink-0 text-[1.05rem] font-bold tabular">{pr.price ? rupiah(pr.price) : "Tanya"}</p>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[0.98rem] leading-relaxed" style={{ color: "var(--s-muted)" }}>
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
    case "process":
      return (
        <Section id="proses" soft>
          <Heading title={p.title} />
          <ol className="grid gap-5 @2xl:grid-cols-2 @4xl:grid-cols-4">
            {[p.s1, p.s2, p.s3, p.s4].filter(Boolean).map((s, i) => (
              <li key={i} className="s-card p-6">
                <span className="s-display text-[2.6rem] leading-none" style={{ color: "var(--s-accent)" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-4 text-[1.08rem] leading-relaxed">{s}</p>
              </li>
            ))}
          </ol>
        </Section>
      );
    case "testimonials":
      return (
        <Section id="ulasan">
          <Heading title={p.title} />
          <div className="grid gap-5 @3xl:grid-cols-2">
            {[
              [p.q1, p.n1],
              [p.q2, p.n2],
            ]
              .filter(([q]) => q)
              .map(([q, n], i) => (
                <figure key={i} className="s-card p-7">
                  <blockquote className="s-display text-[1.6rem] leading-snug">“{q}”</blockquote>
                  <figcaption className="mt-5 text-[1rem] font-semibold" style={{ color: "var(--s-muted)" }}>
                    — {n}
                  </figcaption>
                </figure>
              ))}
          </div>
        </Section>
      );
    case "faq":
      return (
        <Section id="tanya" soft>
          <Heading title={p.title} />
          <div className="grid max-w-3xl gap-3">
            {[
              [p.q1, p.a1],
              [p.q2, p.a2],
              [p.q3, p.a3],
            ]
              .filter(([q]) => q)
              .map(([q, a], i) => (
                <details key={i} className="s-card group p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[1.1rem] font-semibold">
                    {q}
                    <span className="text-[1.5rem] leading-none transition-transform duration-300 group-open:rotate-45" style={{ color: "var(--s-accent)" }}>
                      +
                    </span>
                  </summary>
                  <p className="mt-3 leading-relaxed" style={{ color: "var(--s-muted)" }}>
                    {a}
                  </p>
                </details>
              ))}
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
              <h2 className="s-display text-[2.4rem] @3xl:text-[3rem]">{p.title}</h2>
              <p className="mt-4 text-[1.1rem] leading-relaxed" style={{ color: "var(--s-muted)" }}>
                {p.note}
              </p>
            </div>
            <div className="grid gap-3">
              {shop.whatsapp && (
                <a
                  className="s-card flex items-center gap-4 p-5"
                  href={preview ? undefined : waLink(shop.whatsapp, `Halo ${shop.name}!`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle style={{ color: "var(--s-accent)" }} />
                  <span className="text-[1.08rem] font-semibold">WhatsApp</span>
                  <ArrowRight size={18} className="ml-auto" />
                </a>
              )}
              {shop.instagram && (
                <a
                  className="s-card flex items-center gap-4 p-5"
                  href={preview ? undefined : `https://instagram.com/${shop.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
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
            </div>
          </div>
        </Section>
      );
  }
}
