"use client";
import { useT } from "@/components/common/Lang";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, EyeOff, ExternalLink, Copy, PenTool, Check, AlertCircle, LayoutTemplate, Share2 } from "lucide-react";
import type { Block } from "@/lib/blocks";
import { publishSite } from "@/lib/actions/studio";
import { SiteRenderer, type SiteShop, type SiteProduct } from "@/components/site/SiteRenderer";
import { PageHeader, HowTo, Badge, YarnLoader, useToast, cx } from "@/components/ui";

export function WebsiteStation({
  shop,
  published: initialPublished,
  canPublish,
  blocks,
  outline,
  pages = 1,
  products,
  checks,
}: {
  shop: SiteShop;
  published: boolean;
  canPublish: boolean;
  blocks: Block[];
  outline: string[];
  pages?: number;
  products: SiteProduct[];
  checks: { products: number; whatsapp: boolean; city: boolean };
}) {
  const t = useT();
  const [published, setPublished] = useState(initialPublished);
  const [slug, setSlug] = useState(shop.slug);
  const [savedSlug, setSavedSlug] = useState(shop.slug);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [origin, setOrigin] = useState("");
  const router = useRouter();
  const toast = useToast();
  useEffect(() => setOrigin(window.location.origin), []);
  const url = `${origin}/s/${savedSlug}`;

  const go = async (pub: boolean) => {
    setBusy(true);
    const r = await publishSite(pub, slug);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setErr("");
    setSlug(r.slug);
    setSavedSlug(r.slug);
    setPublished(pub);
    toast(pub ? t("Website terbit! Bagikan link-nya.", "Website published! Share the link.") : t("Website disembunyikan", "Website hidden"));
    router.refresh();
  };

  const todo = [
    { ok: checks.products > 0, text: t("Ada produk yang ditampilkan", "Products are on display"), href: "/studio/produk" },
    { ok: checks.whatsapp, text: t("Nomor WhatsApp sudah diisi", "WhatsApp number filled in"), href: "/studio/pengaturan" },
    { ok: checks.city, text: t("Kota toko sudah diisi", "Shop city filled in"), href: "/studio/pengaturan" },
    { ok: published, text: t("Website sudah diterbitkan", "Website published") },
  ];

  return (
    <div className="rise">
      <PageHeader
        eyebrow={t("Meja komputer", "Computer desk")}
        accent="#3E7CC2"
        title={t("Website Toko", "Shop Website")}
        desc={t("Halaman toko online milikmu sendiri. Susun tampilannya di editor, lalu terbitkan dan bagikan link-nya.", "Your own online shop pages. Arrange them in the editor, then publish and share the link.")}
        action={
          <Link href="/editor" className="btn btn-primary">
            <PenTool size={18} />{t(" Buka editor website", " Open website editor")}
          </Link>
        }
      />
      <HowTo
        id="website"
        steps={[
          <>{t("Tekan ", "Press ")}<b>{t("Buka editor website", "Open website editor")}</b>{t(". Seret widget (sampul, katalog, formulir pesan, dll.) ke halaman.", ". Drag widgets (cover, catalogue, order form, etc.) onto the page.")}</>,
          <>{t("Klik teks di halaman untuk langsung mengetik. Coba tampilan ", "Click text on the page to type directly. Try the ")}<b>{t("Laptop, Tablet, dan HP", "Laptop, Tablet, and Phone")}</b>.</>,
          <>{t("Tekan ", "Press ")}<b>{t("Terbitkan", "Publish")}</b>{t(", lalu bagikan link-nya. Pesanan dari website masuk ke menu Pesanan.", ", then share the link. Orders from the website go to the Orders menu.")}</>,
        ]}
      />
      <div className="grid gap-6 @5xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,1fr)]">
        {/* Pratinjau */}
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line bg-paper-2/70 px-4 py-2.5">
            <span className="flex gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#ef8b80]" />
              <span className="h-3 w-3 rounded-full bg-[#f2c46b]" />
              <span className="h-3 w-3 rounded-full bg-[#7fd1a6]" />
            </span>
            <span className="ml-2 min-w-0 flex-1 truncate rounded-full bg-white px-3 py-1 text-[0.82rem] text-ink-3">{origin ? url.replace(/^https?:\/\//, "") : `/s/${savedSlug}`}</span>
          </div>
          <div className="group relative h-[420px] overflow-hidden">
            <div aria-hidden className="pointer-events-none absolute top-0 left-0 w-[1280px] origin-top-left scale-[0.42] @xl:scale-[0.5] @3xl:scale-[0.55]">
              <div className="@container">
                <SiteRenderer lang={t.lang} shop={shop} blocks={blocks} products={products} preview />
              </div>
            </div>
            <Link href="/editor" aria-label={t("Buka editor", "Open editor")} className="absolute inset-0 grid place-items-center bg-ink/0 opacity-0 transition-all group-hover:bg-ink/35 group-hover:opacity-100 focus-visible:bg-ink/35 focus-visible:opacity-100">
              <span className="btn btn-dark">
                <PenTool size={17} />{t(" Ubah di editor", " Edit in editor")}
              </span>
            </Link>
          </div>
        </section>

        <div className="grid content-start gap-6">
          <section className={cx("card p-5 sm:p-6", published && "ring-grad")}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[1.15rem] font-semibold">{t("Status", "Status")}</h2>
              {published ? (
                <Badge tone="teal">
                  <Globe size={14} />{t(" Terbit", " Published")}
                </Badge>
              ) : (
                <Badge>
                  <EyeOff size={14} />{t(" Belum terbit", " Not published")}
                </Badge>
              )}
            </div>
            {canPublish ? (
              <>
                <label className="mt-4 flex items-center overflow-hidden rounded-[14px] border-[1.5px] border-line bg-white focus-within:border-iris">
                  <span className="pl-3.5 text-[0.88rem] whitespace-nowrap text-ink-3">…/s/</span>
                  <input className="min-h-[46px] w-full bg-transparent pr-3 font-semibold outline-none" value={slug} maxLength={40} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} aria-label={t("Alamat website", "Website address")} />
                </label>
                <p className="field-hint">{t("Alamat website tokomu. Huruf kecil, angka, dan tanda minus.", "Your shop website address. Lowercase letters, numbers, and hyphens.")}</p>
                {err && <p role="alert" className="mt-3 rounded-[12px] bg-bad-soft px-3.5 py-2.5 font-medium text-bad">{err}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className={cx("btn btn-sm", published && slug === savedSlug ? "btn-soft" : "btn-primary")} disabled={busy || slug.length < 3} onClick={() => go(!published || slug !== savedSlug ? true : false)}>
                    {busy ? <YarnLoader size={16} /> : <Globe size={15} />} {published ? (slug !== savedSlug ? t("Simpan alamat baru", "Save new address") : t("Sembunyikan", "Hide")) : t("Terbitkan", "Publish")}
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-3 text-[0.92rem] text-ink-2">{t("Menerbitkan website hanya bisa dilakukan pemilik toko atau tim yang diberi akses.", "Only the shop owner or team members with access can publish the website.")}</p>
            )}
            {published && (
              <div className="mt-5 grid gap-2 border-t border-line pt-4">
                <p className="flex items-center gap-2 text-[0.9rem] font-semibold text-ink-2">
                  <Share2 size={15} />{t(" Bagikan ke pembeli", " Share with buyers")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <a href={`/s/${savedSlug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                    <ExternalLink size={15} />{t(" Buka website", " Open website")}
                  </a>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(url);
                      toast(t("Link disalin", "Link copied"));
                    }}
                  >
                    <Copy size={15} />{t(" Salin link", " Copy link")}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-[1.15rem] font-semibold">{t("Siap dibagikan?", "Ready to share?")}</h2>
            <ul className="mt-3 grid gap-2">
              {todo.map((it) => (
                <li key={it.text} className="flex items-center gap-2.5 text-[0.95rem]">
                  {it.ok ? <Check size={18} className="shrink-0 text-teal" /> : <AlertCircle size={18} className="shrink-0 text-marigold" />}
                  <span className={it.ok ? "text-ink-2" : "font-medium"}>{it.text}</span>
                  {!it.ok && it.href && (
                    <Link href={it.href} className="ml-auto text-[0.86rem] font-semibold text-iris hover:underline">
                      {t("Lengkapi", "Complete")}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-[1.15rem] font-semibold">
              <LayoutTemplate size={18} className="text-sky" />{t(" Susunan beranda", " Home page layout")}
            </h2>
            <p className="mt-1 text-[0.86rem] text-ink-2">{t("Website punya ", "The website has ")}{pages}{t(" halaman. Atur semuanya di Editor website.", " pages. Arrange them all in the Website editor.")}</p>
            <ol className="mt-3 flex flex-wrap gap-1.5">
              {outline.map((o, i) => (
                <li key={i} className="chip !min-h-[30px] !text-[0.82rem]">
                  {i + 1}. {o}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
