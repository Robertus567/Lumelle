import { getT } from "@/lib/i18n-server";
import Link from "next/link";
import { LangToggle } from "@/components/common/Lang";
import { Logo } from "@/components/ui";
import { Showpiece } from "@/components/public/Showpiece";

export async function AuthShell({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  const t = await getT();
  return (
    <main className="paper-grain grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-grad-dusk p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="relative z-10 [&_span]:!text-paper"><Logo /></Link>
        <svg className="absolute inset-0 h-full w-full opacity-[.13]" preserveAspectRatio="none" viewBox="0 0 400 600" aria-hidden>
          {Array.from({ length: 22 }).map((_, i) => (
            <path key={i} d={`M-20 ${i * 28}q55-26 110 0t110 0 110 0 110 0`} stroke="#F7F2EA" strokeWidth="2" fill="none" />
          ))}
        </svg>
        <Showpiece variant="logo" className="relative z-10 -mx-6 h-[46vh] max-h-[440px] min-h-[260px]" />
        <div className="relative z-10 max-w-md">
          <p className="font-display text-[2.2rem] leading-[1.1] font-medium">{t("Satu studio untuk semua urusan karya tanganmu.", "One studio for all your handmade business.")}</p>
          <ul className="mt-6 grid gap-2.5 text-[1.02rem] text-paper/85">
            {[t("Pesanan, stok bahan, dan keuangan rapi di satu tempat", "Orders, material stock, and finances tidy in one place"), t("Harga jual dihitung adil, tenaga ikut dibayar", "Selling prices calculated fairly, your effort paid too"), t("Website toko sendiri tanpa perlu coding", "Your own shop website, no coding needed")].map((x) => (
              <li key={x} className="flex items-start gap-2.5">
                <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#FFC65A]" />
                {x}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <section className="relative flex items-center justify-center px-5 py-14">
        <LangToggle className="absolute top-4 right-4" />
        <div className="w-full max-w-[460px] rise">
          <Link href="/" className="mb-2 inline-block lg:hidden"><Logo /></Link>
          <div className="-mx-5 mb-4 h-[170px] overflow-hidden rounded-[24px] bg-grad-dusk lg:hidden">
            <Showpiece variant="logo" className="h-full w-full" />
          </div>
          <h1 className="font-display text-[2.4rem] leading-tight font-semibold">{title}</h1>
          <p className="mt-2 mb-9 text-[1.08rem] text-ink-2">{desc}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
