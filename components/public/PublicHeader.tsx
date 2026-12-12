import Link from "next/link";
import { Logo } from "@/components/ui";
import { getUserId } from "@/lib/auth";

export async function PublicHeader() {
  const uid = await getUserId();
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-6 px-5 md:px-8">
        <Link href="/" aria-label="Beranda Lumelle">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-8 text-[1rem] font-medium text-ink-2 md:flex">
          <Link href="/#fitur" className="link-stitch hover:text-ink">Fitur</Link>
          <Link href="/#ai" className="link-stitch hover:text-ink">Peran AI</Link>
          <Link href="/jelajah" className="link-stitch hover:text-ink">Jelajah toko</Link>
        </nav>
        <div className="flex items-center gap-2.5">
          {uid ? (
            <Link href="/studio" className="btn btn-dark btn-sm">Buka studio</Link>
          ) : (
            <>
              <Link href="/masuk" className="btn btn-ghost btn-sm hidden sm:inline-flex">Masuk</Link>
              <Link href="/daftar" className="btn btn-primary btn-sm">Daftar gratis</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-[0.95rem] text-ink-2 md:px-8">
        <Logo size={28} />
        <p>Studio digital untuk pengrajin crochet. Semua toko pada demo adalah rekaan.</p>
      </div>
    </footer>
  );
}
