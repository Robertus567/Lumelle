import { getT } from "@/lib/i18n-server";
import { titled } from "@/lib/i18n-server";
import type { T } from "@/lib/i18n";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, HeartHandshake, NotebookPen, Calculator, Users, Store, ShieldCheck, Leaf, Accessibility, Smartphone, Sparkles } from "lucide-react";
import { PublicHeader, PublicFooter } from "@/components/public/PublicHeader";
import { Showpiece } from "@/components/public/Showpiece";

export const generateMetadata = titled("Tentang Lumelle", "About Lumelle", [
  "Lumelle adalah ruang kerja online gratis untuk UMKM handmade: pesanan, harga adil, stok, keuangan, tim, dan website toko.",
  "Lumelle is a free online workspace for handmade SMEs: orders, fair pricing, stock, finance, team, and a shop website.",
]);

const PROBLEMS = (t: T) => [
  { icon: NotebookPen, color: "#9B2C5E", title: t("Catatan tercecer", "Scattered notes"), body: t("Pesanan tersebar di chat, buku, dan ingatan. Ada yang terlupa atau terlambat dikirim.", "Orders are spread across chats, notebooks, and memory. Some get forgotten or sent late.") },
  { icon: Calculator, color: "#D9841C", title: t("Harga asal tebak", "Guesswork pricing"), body: t("Banyak pengrajin hanya menghitung harga bahan, sehingga waktu berjam-jam membuat karya tidak ikut dibayar.", "Many makers only count material costs, so the hours spent making a piece go unpaid.") },
  { icon: Users, color: "#5B4BB5", title: t("Susah kerja bareng", "Hard to work together"), body: t("Saat pesanan banyak, sulit membagi kerja dan memantau siapa mengerjakan bagian mana.", "When orders pile up, it's hard to split the work and track who is doing which part.") },
  { icon: Store, color: "#1E7C74", title: t("Sulit ditemukan", "Hard to find"), body: t("Tanpa website sendiri, toko hanya dikenal lewat teman dan media sosial.", "Without its own website, a shop is only known through friends and social media.") },
];

const HOW = (t: T): [string, string][] => [
  [t("Pesanan", "Orders"), t("Semua pesanan dari chat, website, dan catatan manual ada di satu daftar, diurutkan dari tenggat terdekat. Lumelle memperkirakan tanggal selesai dari jam kerjamu.", "All orders from chats, your website, and manual notes are in one list, sorted by the nearest deadline. Lumelle estimates finish dates from your work hours.")],
  [t("Produk & Harga Adil", "Products & Fair Price"), t("Katalog dengan foto yang bisa diisi otomatis oleh AI. Harga jual dihitung dari bahan, lama pengerjaan, upah per jam, biaya kecil, dan untung.", "A photo catalogue that AI can fill in automatically. Selling prices are calculated from materials, work time, hourly wage, small costs, and profit.")],
  [t("Persediaan & Keuangan", "Inventory & Finance"), t("Stok bahan dan alat dengan tanda hampir habis. Belanja bahan dan pesanan lunas otomatis masuk ke catatan keuangan beserta grafiknya.", "Stock of materials and tools with low-stock flags. Material purchases and paid orders go into your finance records automatically, with charts.")],
  [t("Tim & Tugas", "Team & Tasks"), t("Pesanan dibagi ke karyawan per jumlah pcs, lengkap dengan tenggat dan kontak pembeli. Setiap orang punya daftar tugasnya sendiri.", "Orders are split among employees by number of pieces, with deadlines and buyer contacts. Everyone has their own task list.")],
  [t("Kelola Pengguna", "Manage Users"), t("Pemilik toko membuat akun karyawan dan mencentang fitur apa saja yang boleh mereka buka.", "The shop owner creates employee accounts and ticks which features they may open.")],
  [t("Website Toko", "Shop Website"), t("Editor seret-taruh untuk membuat website toko sendiri, lengkap dengan katalog dan formulir pesan, tanpa perlu bisa coding.", "A drag-and-drop editor to build your own shop website, with a catalogue and order form, no coding needed.")],
];

const VALUES = (t: T) => [
  { icon: HeartHandshake, title: t("Adil untuk pengrajin", "Fair to makers"), body: t("Tenaga dihitung sebagai kerja. Tidak ada potongan dari penjualanmu.", "Effort counts as work. No cut taken from your sales.") },
  { icon: Accessibility, title: t("Mudah untuk semua", "Easy for everyone"), body: t("Bahasa sederhana, petunjuk di tiap halaman, Mode Mudah dengan huruf besar.", "Plain language, guides on every page, Easy Mode with large text.") },
  { icon: Smartphone, title: t("Jalan di mana saja", "Works anywhere"), body: t("Cukup browser di HP, tablet, atau laptop. Bisa pilih tampilan 3D atau 2D.", "Just a browser on a phone, tablet, or laptop. Choose a 3D or 2D view.") },
  { icon: Leaf, title: t("Tetap jalan tanpa AI", "Works without AI"), body: t("AI membantu, tapi bukan syarat. Semua fitur punya cara manual dan asisten cadangan.", "AI helps, but isn't required. Every feature has a manual way and a backup assistant.") },
  { icon: ShieldCheck, title: t("Data milikmu", "Your data"), body: t("Data tiap toko terpisah. Akses karyawan diatur oleh pemilik toko.", "Each shop's data is separate. Employee access is set by the shop owner.") },
];

export default async function Tentang() {
  const t = await getT();
  return (
    <div className="bg-paper">
      <PublicHeader />
      <main>
        <section className="relative overflow-hidden">
          <div className="bg-aurora pointer-events-none absolute inset-0" />
          <div className="relative mx-auto max-w-4xl px-5 pt-16 pb-8 text-center md:px-8 md:pt-24">
            <p className="eyebrow text-berry">{t("Tentang Lumelle", "About Lumelle")}</p>
            <h1 className="mt-3 font-display text-[2.5rem] leading-[1.05] sm:text-[3.5rem]">
              {t("Teman kerja digital untuk ", "A digital work buddy for ")}<span className="text-grad">{t("pengrajin handmade", "handmade makers")}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-[1.13rem] leading-relaxed text-ink-2">
              {t("Lumelle adalah ruang kerja online gratis untuk usaha handmade rumahan, dari rajut dan crochet sampai sulam, makrame, lilin aroma, kerajinan kayu, dan kriya lainnya. Semua urusan toko, dari pesanan sampai website, dikumpulkan di satu tempat yang mudah dipakai.", "Lumelle is a free online workspace for home-based handmade businesses, from knitting and crochet to embroidery, macramé, scented candles, woodcraft, and other crafts. Everything about running a shop, from orders to a website, is gathered in one easy place.")}
            </p>
            <Showpiece variant="meja" hint={t("Seret untuk memutar · ketuk karyanya", "Drag to rotate · tap the piece")} className="mx-auto mt-4 h-[270px] w-full max-w-3xl sm:h-[420px]" />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:px-8">
          <h2 className="font-display text-[2rem] leading-tight sm:text-[2.5rem]">{t("Masalah yang ingin kami selesaikan", "The problems we want to solve")}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMS(t).map((p) => (
              <article key={p.title} className="card p-5">
                <span className="grid h-11 w-11 place-items-center rounded-[13px] text-white" style={{ background: p.color }}>
                  <p.icon size={20} />
                </span>
                <h3 className="mt-4 text-[1.1rem] font-semibold">{p.title}</h3>
                <p className="mt-1.5 text-[0.96rem] text-ink-2">{p.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-grad-cool-soft py-16">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <h2 className="font-display text-[2rem] leading-tight sm:text-[2.5rem]">{t("Cara Lumelle membantu", "How Lumelle helps")}</h2>
            <p className="mt-3 max-w-2xl text-[1.05rem] text-ink-2">{t("Setiap fitur saling terhubung. Contohnya, pesanan yang ditandai lunas otomatis masuk ke Keuangan, dan pesanan dari website langsung muncul di daftar Pesanan.", "Every feature is connected. For example, orders marked paid go into Finance automatically, and website orders show up right away in the Orders list.")}</p>
            <ol className="mt-8 grid gap-4 md:grid-cols-2">
              {HOW(t).map(([h, b], i) => (
                <li key={h} className="flex gap-4 rounded-[22px] bg-white p-5 shadow-[var(--shadow-1)]">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-grad-cool font-bold text-white">{i + 1}</span>
                  <div>
                    <h3 className="text-[1.1rem] font-semibold">{h}</h3>
                    <p className="mt-1 text-ink-2">{b}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:items-center">
            <div>
              <p className="eyebrow text-iris">{t("Peran AI", "The role of AI")}</p>
              <h2 className="mt-2 font-display text-[2rem] leading-tight sm:text-[2.5rem]">{t("AI sebagai asisten, bukan pengganti", "AI as an assistant, not a replacement")}</h2>
              <p className="mt-4 text-[1.05rem] leading-relaxed text-ink-2">
                {t("AI membantu pekerjaan ketik-mengetik: menulis detail produk dari foto, merapikan chat pesanan, membaca catatan belanja, menulis teks website, memberi saran mingguan, dan menjawab pertanyaan. Keputusan tetap di tanganmu, dan setiap hasil AI diberi tanda supaya bisa diperiksa.", "AI helps with typing work: writing product details from photos, tidying order chats, reading shopping notes, writing website text, giving weekly suggestions, and answering questions. Decisions stay in your hands, and every AI result is marked so it can be checked.")}
              </p>
              <Link href="/#ai" className="btn btn-cool mt-6">
                <Sparkles size={17} />{t(" Lihat contohnya", " See examples")}
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {VALUES(t).map((v) => (
                <div key={v.title} className="card p-5">
                  <v.icon size={22} className="text-berry" />
                  <h3 className="mt-3 font-semibold">{v.title}</h3>
                  <p className="mt-1 text-[0.95rem] text-ink-2">{v.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20 md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-ink p-8 text-white sm:p-10">
            <div>
              <h2 className="font-display text-[1.9rem] leading-tight">{t("Ingin melihat langsung?", "Want to see it live?")}</h2>
              <p className="mt-2 text-white/75">{t("Coba akun demo atau baca pertanyaan yang sering ditanyakan.", "Try the demo account or read the frequently asked questions.")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/masuk" className="btn btn-primary">
                {t("Coba akun demo ", "Try the demo account ")}<ArrowRight size={18} />
              </Link>
              <Link href="/faq" className="btn border border-white/30 text-white hover:bg-white/10">
                {t("Buka FAQ", "Open FAQ")}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
