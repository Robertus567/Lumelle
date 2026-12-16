import { getT } from "@/lib/i18n-server";
import Link from "next/link";
import { Logo } from "@/components/ui";

export default async function NotFound() {
  const t = await getT();
  return (
    <main className="paper-grain grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <Logo />
        <h1 className="mt-8 font-display text-[2.4rem] font-semibold">{t("Toko ini belum terbit", "This shop isn't published yet")}</h1>
        <p className="mx-auto mt-3 max-w-md text-ink-2">{t("Alamatnya mungkin salah ketik, atau pemiliknya belum menerbitkan website tokonya.", "The address may be mistyped, or the owner hasn't published their shop website yet.")}</p>
        <Link href="/jelajah" className="btn btn-primary mt-8">{t("Jelajahi toko lain", "Explore other shops")}</Link>
      </div>
    </main>
  );
}
