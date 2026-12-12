import Link from "next/link";
import { Logo } from "@/components/ui";

export function AuthShell({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <main className="paper-grain grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-grad-dusk p-12 text-paper lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="relative z-10 [&_span]:!text-paper"><Logo /></Link>
        <svg className="absolute inset-0 h-full w-full opacity-[.13]" preserveAspectRatio="none" viewBox="0 0 400 600" aria-hidden>
          {Array.from({ length: 22 }).map((_, i) => (
            <path key={i} d={`M-20 ${i * 28}q55-26 110 0t110 0 110 0 110 0`} stroke="#F7F2EA" strokeWidth="2" fill="none" />
          ))}
        </svg>
        <div className="relative z-10 max-w-md">
          <p className="font-display text-[2.4rem] leading-[1.1] font-medium">“Dulu saya tidak pernah menghitung jam merajut. Sekarang harga saya akhirnya masuk akal.”</p>
          <p className="mt-6 text-[1.05rem] text-paper/75">Gambaran pengguna Lumelle (tokoh rekaan untuk demo)</p>
        </div>
      </aside>
      <section className="flex items-center justify-center px-5 py-14">
        <div className="w-full max-w-[460px] rise">
          <Link href="/" className="mb-10 inline-block lg:hidden"><Logo /></Link>
          <h1 className="font-display text-[2.4rem] leading-tight font-semibold">{title}</h1>
          <p className="mt-2 mb-9 text-[1.08rem] text-ink-2">{desc}</p>
          {children}
        </div>
      </section>
    </main>
  );
}
