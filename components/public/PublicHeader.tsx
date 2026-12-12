import Link from "next/link";
import { Logo } from "@/components/ui";
import { getActor } from "@/lib/auth";
import { HeaderNav } from "./HeaderNav";

export async function PublicHeader() {
  const actor = await getActor();
  return <HeaderNav loggedIn={!!actor} />;
}

export function PublicFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-grad opacity-30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-grad-cool opacity-25 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-[0.98rem] leading-relaxed text-white/75">
            Ruang kerja online untuk usaha rajut rumahan: pesanan, harga, stok, uang, tim, dan website toko di satu tempat.
          </p>
        </div>
        <div>
          <p className="mb-3 text-[0.82rem] font-bold tracking-[0.14em] text-white/55 uppercase">Lumelle</p>
          <ul className="grid gap-2 text-white/85">
            <li><Link href="/" className="hover:text-white">Beranda</Link></li>
            <li><Link href="/tentang" className="hover:text-white">Tentang</Link></li>
            <li><Link href="/faq" className="hover:text-white">FAQ & Asisten</Link></li>
            <li><Link href="/jelajah" className="hover:text-white">Jelajah toko</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-[0.82rem] font-bold tracking-[0.14em] text-white/55 uppercase">Mulai</p>
          <ul className="grid gap-2 text-white/85">
            <li><Link href="/daftar" className="hover:text-white">Daftar gratis</Link></li>
            <li><Link href="/masuk" className="hover:text-white">Masuk</Link></li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-[0.88rem] text-white/55 md:px-8">© {new Date().getFullYear()} Lumelle · Toko pada akun demo adalah contoh rekaan.</p>
      </div>
    </footer>
  );
}
