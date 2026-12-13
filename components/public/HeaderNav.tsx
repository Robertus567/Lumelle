"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, LogOut } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { play } from "@/lib/client/sfx";
import { Logo, SoundToggle, cx } from "@/components/ui";

const LINKS = [
  { href: "/", label: "Beranda" },
  { href: "/tentang", label: "Tentang" },
  { href: "/faq", label: "FAQ" },
  { href: "/jelajah", label: "Jelajah toko" },
];

export function HeaderNav({ loggedIn }: { loggedIn: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
        <Link href="/" aria-label="Beranda Lumelle">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Menu utama">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cx("rounded-full px-4 py-2 text-[0.98rem] font-semibold transition-colors", active ? "bg-berry-soft text-berry-deep" : "text-ink-2 hover:bg-paper-2 hover:text-ink")}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <SoundToggle className="hidden sm:grid" />
          {loggedIn ? (
            <>
              <Link href="/studio" className="btn btn-dark btn-sm">
                Buka studio <ArrowRight size={16} />
              </Link>
              <form action={logout} onSubmit={() => play("close")} className="hidden sm:block">
                <button type="submit" className="btn btn-ghost btn-sm" title="Keluar dari akun">
                  <LogOut size={16} /> Keluar
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/masuk" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                Masuk
              </Link>
              <Link href="/daftar" className="btn btn-primary btn-sm">
                Daftar gratis
              </Link>
            </>
          )}
          <button className="btn btn-soft btn-sm btn-icon lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Tutup menu" : "Buka menu"}>
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-line bg-paper px-4 pt-2 pb-4 lg:hidden" aria-label="Menu utama">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={cx("flex min-h-[48px] items-center rounded-[12px] px-3 text-[1.02rem] font-semibold", path === l.href ? "bg-berry-soft text-berry-deep" : "text-ink-2")}>
              {l.label}
            </Link>
          ))}
          {loggedIn && (
            <form action={logout} onSubmit={() => play("close")}>
              <button type="submit" className="flex min-h-[48px] w-full items-center gap-2 rounded-[12px] px-3 text-left text-[1.02rem] font-semibold text-[#B23A48]">
                <LogOut size={18} /> Keluar dari akun
              </button>
            </form>
          )}
          {!loggedIn && (
            <Link href="/masuk" className="flex min-h-[48px] items-center rounded-[12px] px-3 text-[1.02rem] font-semibold text-ink-2">
              Masuk
            </Link>
          )}
          <div className="mt-2 flex items-center gap-2 px-3 text-[0.9rem] text-ink-3">
            <SoundToggle /> Efek suara
          </div>
        </nav>
      )}
    </header>
  );
}
