"use client";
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
    toast(pub ? "Website terbit! Bagikan link-nya." : "Website disembunyikan");
    router.refresh();
  };

  const todo = [
    { ok: checks.products > 0, text: "Ada produk yang ditampilkan", href: "/studio/produk" },
    { ok: checks.whatsapp, text: "Nomor WhatsApp sudah diisi", href: "/studio/pengaturan" },
    { ok: checks.city, text: "Kota toko sudah diisi", href: "/studio/pengaturan" },
    { ok: published, text: "Website sudah diterbitkan" },
  ];

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Meja komputer"
        accent="#3E7CC2"
        title="Website Toko"
        desc="Halaman toko online milikmu sendiri. Susun tampilannya di editor, lalu terbitkan dan bagikan link-nya."
        action={
          <Link href="/editor" className="btn btn-primary">
            <PenTool size={18} /> Buka editor website
          </Link>
        }
      />
      <HowTo
        id="website"
        steps={[
          <>Tekan <b>Buka editor website</b>. Seret widget (sampul, katalog, formulir pesan, dll.) ke halaman.</>,
          <>Klik teks di halaman untuk langsung mengetik. Coba tampilan <b>Laptop, Tablet, dan HP</b>.</>,
          <>Tekan <b>Terbitkan</b>, lalu bagikan link-nya. Pesanan dari website masuk ke menu Pesanan.</>,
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
                <SiteRenderer shop={shop} blocks={blocks} products={products} preview />
              </div>
            </div>
            <Link href="/editor" aria-label="Buka editor" className="absolute inset-0 grid place-items-center bg-ink/0 opacity-0 transition-all group-hover:bg-ink/35 group-hover:opacity-100 focus-visible:bg-ink/35 focus-visible:opacity-100">
              <span className="btn btn-dark">
                <PenTool size={17} /> Ubah di editor
              </span>
            </Link>
          </div>
        </section>

        <div className="grid content-start gap-6">
          <section className={cx("card p-5 sm:p-6", published && "ring-grad")}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[1.15rem] font-semibold">Status</h2>
              {published ? (
                <Badge tone="teal">
                  <Globe size={14} /> Terbit
                </Badge>
              ) : (
                <Badge>
                  <EyeOff size={14} /> Belum terbit
                </Badge>
              )}
            </div>
            {canPublish ? (
              <>
                <label className="mt-4 flex items-center overflow-hidden rounded-[14px] border-[1.5px] border-line bg-white focus-within:border-iris">
                  <span className="pl-3.5 text-[0.88rem] whitespace-nowrap text-ink-3">…/s/</span>
                  <input className="min-h-[46px] w-full bg-transparent pr-3 font-semibold outline-none" value={slug} maxLength={40} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} aria-label="Alamat website" />
                </label>
                <p className="field-hint">Alamat website tokomu. Huruf kecil, angka, dan tanda minus.</p>
                {err && <p role="alert" className="mt-3 rounded-[12px] bg-bad-soft px-3.5 py-2.5 font-medium text-bad">{err}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className={cx("btn btn-sm", published && slug === savedSlug ? "btn-soft" : "btn-primary")} disabled={busy || slug.length < 3} onClick={() => go(!published || slug !== savedSlug ? true : false)}>
                    {busy ? <YarnLoader size={16} /> : <Globe size={15} />} {published ? (slug !== savedSlug ? "Simpan alamat baru" : "Sembunyikan") : "Terbitkan"}
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-3 text-[0.92rem] text-ink-2">Menerbitkan website hanya bisa dilakukan pemilik toko atau tim yang diberi akses.</p>
            )}
            {published && (
              <div className="mt-5 grid gap-2 border-t border-line pt-4">
                <p className="flex items-center gap-2 text-[0.9rem] font-semibold text-ink-2">
                  <Share2 size={15} /> Bagikan ke pembeli
                </p>
                <div className="flex flex-wrap gap-2">
                  <a href={`/s/${savedSlug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                    <ExternalLink size={15} /> Buka website
                  </a>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(url);
                      toast("Link disalin");
                    }}
                  >
                    <Copy size={15} /> Salin link
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-[1.15rem] font-semibold">Siap dibagikan?</h2>
            <ul className="mt-3 grid gap-2">
              {todo.map((t) => (
                <li key={t.text} className="flex items-center gap-2.5 text-[0.95rem]">
                  {t.ok ? <Check size={18} className="shrink-0 text-teal" /> : <AlertCircle size={18} className="shrink-0 text-marigold" />}
                  <span className={t.ok ? "text-ink-2" : "font-medium"}>{t.text}</span>
                  {!t.ok && t.href && (
                    <Link href={t.href} className="ml-auto text-[0.86rem] font-semibold text-iris hover:underline">
                      Lengkapi
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-[1.15rem] font-semibold">
              <LayoutTemplate size={18} className="text-sky" /> Susunan beranda
            </h2>
            <p className="mt-1 text-[0.86rem] text-ink-2">Website punya {pages} halaman. Atur semuanya di Editor website.</p>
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
