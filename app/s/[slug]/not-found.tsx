import Link from "next/link";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="paper-grain grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Logo />
        <h1 className="mt-8 font-display text-[2.4rem] font-semibold">Toko ini belum terbit</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-2">Alamatnya mungkin salah ketik, atau pemiliknya belum menerbitkan website tokonya.</p>
        <Link href="/jelajah" className="btn btn-primary mt-8">Jelajahi toko lain</Link>
      </div>
    </main>
  );
}
