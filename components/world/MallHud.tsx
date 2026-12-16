"use client";
import { useT } from "@/components/common/Lang";
import Link from "next/link";
import { forwardRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, PenLine, MapPin } from "lucide-react";
import type { MallShop } from "@/lib/types";
import { themeOf } from "@/lib/blocks";

/** Kartu di bawah etalase: nama brand + tombol lihat website. */
export const ShopCard = forwardRef<HTMLDivElement, { shop: MallShop; editorHref?: string }>(function ShopCard({ shop, editorHref }, ref) {
  const t = useT();
  const th = themeOf(shop.theme);
  return (
    <div
      ref={ref}
      className="pointer-events-auto mx-auto flex w-[min(640px,calc(100%-24px))] animate-[mallcard_.45s_cubic-bezier(.22,1,.36,1)] flex-col items-center gap-3 rounded-[22px] border border-white/80 bg-white/90 px-5 py-4 text-center shadow-[0_24px_60px_-28px_rgba(36,27,47,.55)] backdrop-blur-xl sm:flex-row sm:text-left"
    >
      <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-full font-display text-[1.4rem] sm:grid" style={{ background: th.swatch[1], color: th.swatch[0] }}>
        {shop.name.trim()[0]?.toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          {shop.own && <span className="rounded-full bg-marigold-soft px-2 py-0.5 text-[0.72rem] font-bold uppercase tracking-wider text-marigold-deep">{t("Tokomu", "Your shop")}</span>}
          {shop.city && (
            <span className="inline-flex items-center gap-1 text-[0.8rem] text-ink-3">
              <MapPin size={13} />
              {shop.city}
            </span>
          )}
        </div>
        <h2 className="truncate font-display text-[1.45rem] leading-tight">{shop.name}</h2>
        {shop.tagline && <p className="line-clamp-1 text-[0.9rem] text-ink-2">{shop.tagline}</p>}
      </div>
      {shop.published ? (
        <a href={`/s/${shop.slug}`} target="_blank" rel="noopener" className="btn btn-dark shrink-0 !px-5">
          {t("Lihat website ", "View website ")}<ArrowUpRight size={17} />
        </a>
      ) : editorHref ? (
        <div className="flex shrink-0 flex-col items-center gap-1 sm:items-end">
          <Link href={editorHref} className="btn btn-dark !px-5">
            <PenLine size={16} />{t(" Terbitkan websitemu", " Publish your website")}
          </Link>
          <span className="text-[0.78rem] text-ink-3">{t("Website belum terbit", "Website not published yet")}</span>
        </div>
      ) : (
        <span className="shrink-0 rounded-full bg-paper-2 px-4 py-2 text-sm font-semibold text-ink-2">{t("Segera buka", "Opening soon")}</span>
      )}
    </div>
  );
});

export function Arrows({ onPrev, onNext, canPrev, canNext }: { onPrev: () => void; onNext: () => void; canPrev: boolean; canNext: boolean }) {
  const t = useT();
  const cls =
    "pointer-events-auto absolute top-1/2 z-20 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-white/80 bg-white/85 text-ink shadow-[0_12px_30px_-14px_rgba(36,27,47,.6)] backdrop-blur transition hover:scale-105 hover:bg-white disabled:pointer-events-none disabled:opacity-0 sm:h-14 sm:w-14";
  return (
    <>
      <button type="button" aria-label={t("Toko sebelumnya", "Previous shop")} onClick={onPrev} disabled={!canPrev} className={cls + " left-3 sm:left-5"}>
        <ChevronLeft size={26} />
      </button>
      <button type="button" aria-label={t("Toko berikutnya", "Next shop")} onClick={onNext} disabled={!canNext} className={cls + " right-3 sm:right-5"}>
        <ChevronRight size={26} />
      </button>
    </>
  );
}
