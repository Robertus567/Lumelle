import Link from "next/link";
import type { Metadata } from "next";
import { Search, MapPin, ArrowUpRight } from "lucide-react";
import { PublicHeader, PublicFooter } from "@/components/public/PublicHeader";
import { getDirectory } from "@/lib/data";
import { themeOf } from "@/lib/blocks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jelajah toko crochet", description: "Temukan pengrajin crochet lokal dan pesan langsung ke pembuatnya." };

export default async function Jelajah({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const term = q.trim().slice(0, 60);
  const shops = await getDirectory(term);
  return (
    <div className="paper-grain min-h-dvh">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-5 py-16 md:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-berry">Direktori pengrajin</p>
        <h1 className="mt-3 max-w-3xl font-display text-[2.6rem] leading-[1.05] font-semibold md:text-[3.4rem]">Pesan langsung ke tangan yang merajutnya</h1>
        <form className="mt-10 flex max-w-2xl gap-3" role="search">
          <label className="relative flex-1">
            <span className="sr-only">Cari toko, kota, atau jenis karya</span>
            <Search size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-3" />
            <input name="q" defaultValue={term} className="input !pl-12" placeholder="Cari: boneka, tas, Semarang…" />
          </label>
          <button className="btn btn-dark">Cari</button>
        </form>
        {shops.length === 0 ? (
          <p className="mt-14 text-[1.1rem] text-ink-2">Belum ada toko yang cocok dengan “{term}”. Coba kata lain.</p>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((s) => {
              const t = themeOf(s.theme);
              return (
                <Link key={s.slug} href={`/s/${s.slug}`} className="card card-hover group overflow-hidden">
                  <div className="flex h-32 items-end justify-between p-5" style={{ background: t.swatch[0] }}>
                    <div className="flex gap-1.5">
                      {t.swatch.map((c) => (
                        <span key={c} className="h-5 w-5 rounded-full border border-black/10" style={{ background: c }} />
                      ))}
                    </div>
                    <ArrowUpRight className="transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1" style={{ color: t.swatch[2] }} />
                  </div>
                  <div className="p-6">
                    <h2 className="font-display text-[1.5rem] leading-tight font-semibold">{s.name}</h2>
                    <p className="mt-2 line-clamp-2 text-ink-2">{s.tagline || "Karya crochet buatan tangan"}</p>
                    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.95rem] text-ink-2">
                      {s.city && <span className="inline-flex items-center gap-1.5"><MapPin size={16} />{s.city}</span>}
                      <span>{s.products} produk</span>
                    </div>
                    {s.categories && <p className="mt-3 text-[0.95rem] font-medium capitalize text-berry">{s.categories}</p>}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
