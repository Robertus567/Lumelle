"use client";
import { useT } from "@/components/common/Lang";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Search, MapPin, List, X, Store, ArrowUpRight } from "lucide-react";
import type { MallShop } from "@/lib/types";
import { themeOf } from "@/lib/blocks";
import { play } from "@/lib/client/sfx";
import { ShopCard, Arrows } from "./MallHud";
import { useCardFrac } from "./useCardFrac";
import { hasWebGL } from "./tex";
import { TimeToggle, XmasToggle, MusicToggle, StudioMusic, SkyClock } from "@/components/ui";
import { useXmas } from "@/lib/client/daynight";

const MallStage = dynamic(() => import("./MallStage"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-[#F1E8DD]" />,
});

export default function JelajahMall({ shops, initialQ = "", initialSlug }: { shops: MallShop[]; initialQ?: string; initialSlug?: string }) {
  const t = useT();
  const [idx, setIdx] = useState(() => Math.max(0, shops.findIndex((s) => s.slug === initialSlug)));
  const xmas = useXmas();
  const [q, setQ] = useState(initialQ);
  const [drawer, setDrawer] = useState(false);
  const [gl, setGl] = useState<boolean | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { ref: cardRef, frac } = useCardFrac(28, stage);

  useEffect(() => setGl(hasWebGL()), []);

  const list = useMemo(() => {
    const tq = q.trim().toLowerCase();
    return shops
      .map((s, i) => ({ s, i }))
      .filter(({ s }) => !tq || [s.name, s.city, s.tagline, s.categories ?? ""].some((v) => v.toLowerCase().includes(tq)));
  }, [q, shops]);

  const pick = (i: number) => {
    if (i < 0 || i >= shops.length || i === idx) return;
    play("whoosh");
    setIdx(i);
    setDrawer(false);
    const url = new URL(window.location.href);
    url.searchParams.set("toko", shops[i].slug);
    window.history.replaceState(null, "", url);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el?.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") pick(idx - 1);
      if (e.key === "ArrowRight") pick(idx + 1);
      if (e.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const shop = shops[idx];

  if (!shops.length)
    return (
      <div className="grid h-[calc(100dvh-69px)] place-items-center p-6 text-center text-ink-2">
        <p>{t("Belum ada toko yang terbit. Jadilah yang pertama membuka toko di Plaza Kriya!", "No shops have been published yet. Be the first to open a shop in Plaza Kriya!")}</p>
      </div>
    );

  const sidebar = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-4 pt-5 pb-3">
        <p className="text-[0.78rem] font-bold uppercase tracking-[0.14em] text-berry">Plaza Kriya</p>
        <h1 className="mt-1 font-display text-[1.6rem] leading-tight">{t("Jelajahi toko", "Explore shops")}</h1>
        <label className="relative mt-3 block">
          <span className="sr-only">{t("Cari toko, kota, atau jenis karya", "Search shops, cities, or types of craft")}</span>
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="input !h-11 !pl-10 text-[0.95rem]" placeholder={t("Boneka, tas, Semarang…", "Plush toys, bags, Semarang…")} />
        </label>
      </div>
      <ul className="scroll-soft min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-4" aria-label={t("Daftar toko", "Shop list")}>
        {list.length === 0 && <li className="px-2 py-6 text-center text-[0.95rem] text-ink-2">{t("Tidak ada toko yang cocok dengan “", "No shops match “")}{q}”.</li>}
        {list.map(({ s, i }) => {
          const th = themeOf(s.theme);
          const on = i === idx;
          return (
            <li key={s.slug}>
              <button
                type="button"
                onClick={() => pick(i)}
                aria-current={on ? "true" : undefined}
                className={
                  "flex w-full items-center gap-3 rounded-[14px] border px-3 py-2.5 text-left transition " +
                  (on ? "border-ink/10 bg-white shadow-[0_10px_24px_-16px_rgba(36,27,47,.6)]" : "border-transparent hover:bg-white/70")
                }
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-[1.1rem]" style={{ background: th.swatch[1], color: th.swatch[0] }}>
                  {s.name.trim()[0]?.toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.name}</span>
                  <span className="flex items-center gap-1 truncate text-[0.82rem] text-ink-3">
                    {s.city && (
                      <>
                        <MapPin size={12} className="shrink-0" />
                        <span className="truncate">{s.city}</span> ·
                      </>
                    )}
                    <span className="shrink-0">{s.products}{t(" produk", " products")}</span>
                  </span>
                </span>
                {on && <span className="h-2 w-2 shrink-0 rounded-full bg-berry" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div className="relative flex h-[calc(100dvh-69px)] min-h-[460px] overflow-hidden">
      {/* sidebar (desktop) */}
      <aside className="hidden w-[300px] shrink-0 border-r border-line/70 bg-paper/90 md:block lg:w-[330px]">{sidebar}</aside>

      {/* drawer (hp) */}
      <div className={"fixed inset-0 z-50 md:hidden " + (drawer ? "" : "pointer-events-none")} aria-hidden={!drawer}>
        <div className={"absolute inset-0 bg-ink/30 transition-opacity " + (drawer ? "opacity-100" : "opacity-0")} onClick={() => setDrawer(false)} />
        <div
          role="dialog"
          aria-label={t("Daftar toko", "Shop list")}
          className={"absolute inset-y-0 left-0 w-[min(340px,86vw)] bg-paper shadow-2xl transition-transform duration-300 " + (drawer ? "translate-x-0" : "-translate-x-full")}
        >
          <button type="button" onClick={() => setDrawer(false)} aria-label={t("Tutup daftar", "Close list")} className="absolute top-4 right-3 z-10 grid h-10 w-10 place-items-center rounded-full hover:bg-paper-2">
            <X size={20} />
          </button>
          {drawer && sidebar}
        </div>
      </div>

      <section ref={stage} className="relative min-w-0 flex-1 bg-[#F6EFE7]" aria-label={t(`Etalase ${shop.name}`, `Shop window of ${shop.name}`)}>
        {gl === false ? (
          <Fallback shop={shop} />
        ) : gl ? (
          <MallStage shops={shops} index={idx} bottomFrac={frac} />
        ) : null}

        <button
          type="button"
          onClick={() => setDrawer(true)}
          className="absolute top-3 left-3 z-20 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-semibold shadow-lg backdrop-blur md:hidden"
        >
          <List size={17} />{t(" Daftar toko (", " Shop list (")}{shops.length})
        </button>
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
          <TimeToggle className="!min-h-0 h-9 w-9 rounded-full border-white/80 bg-white/90 shadow-lg backdrop-blur" />
          <XmasToggle className="!min-h-0 h-9 w-9 rounded-full border-white/80 bg-white/90 shadow-lg backdrop-blur" />
          {xmas && <MusicToggle className="!min-h-0 h-9 w-9 rounded-full border-white/80 bg-white/90 shadow-lg backdrop-blur" />}
          {xmas && <StudioMusic />}
          <span className="hidden rounded-full bg-white/80 px-3 py-1.5 text-[0.8rem] font-semibold text-ink-2 backdrop-blur min-[400px]:inline-block">
            {idx + 1} / {shops.length}
          </span>
        </div>
        <SkyClock className="absolute top-[60px] right-3 z-20" />

        <Arrows onPrev={() => pick(idx - 1)} onNext={() => pick(idx + 1)} canPrev={idx > 0} canNext={idx < shops.length - 1} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pb-[max(14px,env(safe-area-inset-bottom))]">
          <ShopCard key={shop.slug} ref={cardRef} shop={shop} />
        </div>
      </section>
    </div>
  );
}

/** Tanpa WebGL: etalase versi gambar datar. */
function Fallback({ shop }: { shop: MallShop }) {
  const th = themeOf(shop.theme);
  return (
    <div className="absolute inset-0 grid place-items-center p-6 pb-40">
      <div className="w-full max-w-md overflow-hidden rounded-[18px] border-4 shadow-xl" style={{ borderColor: th.swatch[2] }}>
        <div className="px-5 py-4 text-center font-display text-[1.6rem]" style={{ background: th.swatch[1], color: th.swatch[0] }}>
          {shop.name}
        </div>
        <div className="flex h-44 items-center justify-center gap-3" style={{ background: th.swatch[0] }}>
          <Store size={48} style={{ color: th.swatch[1] }} />
          <ArrowUpRight size={22} style={{ color: th.swatch[2] }} />
        </div>
      </div>
    </div>
  );
}
