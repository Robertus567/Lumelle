"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, LogOut } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { play } from "@/lib/client/sfx";
import { Logo, SoundToggle, cx } from "@/components/ui";
import { useT, LangToggle } from "@/components/common/Lang";
import type { Pair } from "@/lib/i18n";

const LINKS: { href: string; label: Pair }[] = [
  { href: "/", label: ["Beranda", "Home"] },
  { href: "/tentang", label: ["Tentang", "About"] },
  { href: "/faq", label: ["FAQ", "FAQ"] },
  { href: "/jelajah", label: ["Jelajah toko", "Explore shops"] },
];

export function HeaderNav({ loggedIn }: { loggedIn: boolean }) {
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
        <Link href="/" aria-label={t("Beranda Lumelle", "Lumelle home")}>
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label={t("Menu utama", "Main menu")}>
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cx("rounded-full px-4 py-2 text-[0.98rem] font-semibold transition-colors", active ? "bg-berry-soft text-berry-deep" : "text-ink-2 hover:bg-paper-2 hover:text-ink")}
              >
                {t.p(l.label)}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <LangToggle compact className="hidden sm:grid" />
          <SoundToggle className="hidden sm:grid" />
          {loggedIn ? (
            <>
              <Link href="/studio" className="btn btn-dark btn-sm">
                {t("Buka studio ", "Open studio ")}<ArrowRight size={16} />
              </Link>
              <form action={logout} onSubmit={() => play("close")} className="hidden sm:block">
                <button type="submit" className="btn btn-ghost btn-sm" title={t("Keluar dari akun", "Sign out of your account")}>
                  <LogOut size={16} />{t(" Keluar", " Sign out")}
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/masuk" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                {t("Masuk", "Sign in")}
              </Link>
              <Link href="/daftar" className="btn btn-primary btn-sm">
                {t("Daftar gratis", "Sign up free")}
              </Link>
            </>
          )}
          <button className="btn btn-soft btn-sm btn-icon lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? t("Tutup menu", "Close menu") : t("Buka menu", "Open menu")}>
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-line bg-paper px-4 pt-2 pb-4 lg:hidden" aria-label={t("Menu utama", "Main menu")}>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={cx("flex min-h-[48px] items-center rounded-[12px] px-3 text-[1.02rem] font-semibold", path === l.href ? "bg-berry-soft text-berry-deep" : "text-ink-2")}>
              {t.p(l.label)}
            </Link>
          ))}
          {loggedIn && (
            <form action={logout} onSubmit={() => play("close")}>
              <button type="submit" className="flex min-h-[48px] w-full items-center gap-2 rounded-[12px] px-3 text-left text-[1.02rem] font-semibold text-[#B23A48]">
                <LogOut size={18} />{t(" Keluar dari akun", " Sign out of your account")}
              </button>
            </form>
          )}
          {!loggedIn && (
            <Link href="/masuk" className="flex min-h-[48px] items-center rounded-[12px] px-3 text-[1.02rem] font-semibold text-ink-2">
              {t("Masuk", "Sign in")}
            </Link>
          )}
          <div className="mt-2 flex items-center gap-2 px-3 text-[0.9rem] text-ink-3">
            <SoundToggle />{t(" Efek suara", " Sound effects")}
            <LangToggle compact className="ml-auto" />{t(" Bahasa: ", " Language: ")}{t.lang === "en" ? t("English", "English") : t("Indonesia", "Indonesian")}
          </div>
        </nav>
      )}
    </header>
  );
}
