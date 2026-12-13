import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, HeartHandshake, NotebookPen, Calculator, Users, Store, ShieldCheck, Leaf, Accessibility, Smartphone, Sparkles } from "lucide-react";
import { PublicHeader, PublicFooter } from "@/components/public/PublicHeader";
import { Showpiece } from "@/components/public/Showpiece";

export const metadata: Metadata = {
  title: "Tentang Lumelle",
  description: "Lumelle adalah ruang kerja online gratis untuk UMKM handmade: pesanan, harga adil, stok, keuangan, tim, dan website toko.",
};

const PROBLEMS = [
  { icon: NotebookPen, color: "#9B2C5E", title: "Catatan tercecer", body: "Pesanan tersebar di chat, buku, dan ingatan. Ada yang terlupa atau terlambat dikirim." },
  { icon: Calculator, color: "#D9841C", title: "Harga asal tebak", body: "Banyak pengrajin hanya menghitung harga bahan, sehingga waktu berjam-jam membuat karya tidak ikut dibayar." },
  { icon: Users, color: "#5B4BB5", title: "Susah kerja bareng", body: "Saat pesanan banyak, sulit membagi kerja dan memantau siapa mengerjakan bagian mana." },
  { icon: Store, color: "#1E7C74", title: "Sulit ditemukan", body: "Tanpa website sendiri, toko hanya dikenal lewat teman dan media sosial." },
];

const HOW = [
  ["Pesanan", "Semua pesanan dari chat, website, dan catatan manual ada di satu daftar, diurutkan dari tenggat terdekat. Lumelle memperkirakan tanggal selesai dari jam kerjamu."],
  ["Produk & Harga Adil", "Katalog dengan foto yang bisa diisi otomatis oleh AI. Harga jual dihitung dari bahan, lama pengerjaan, upah per jam, biaya kecil, dan untung."],
  ["Persediaan & Keuangan", "Stok bahan dan alat dengan tanda hampir habis. Belanja bahan dan pesanan lunas otomatis masuk ke catatan keuangan beserta grafiknya."],
  ["Tim & Tugas", "Pesanan dibagi ke karyawan per jumlah pcs, lengkap dengan tenggat dan kontak pembeli. Setiap orang punya daftar tugasnya sendiri."],
  ["Kelola Pengguna", "Pemilik toko membuat akun karyawan dan mencentang fitur apa saja yang boleh mereka buka."],
  ["Website Toko", "Editor seret-taruh untuk membuat website toko sendiri, lengkap dengan katalog dan formulir pesan, tanpa perlu bisa coding."],
];

const VALUES = [
  { icon: HeartHandshake, title: "Adil untuk pengrajin", body: "Tenaga dihitung sebagai kerja. Tidak ada potongan dari penjualanmu." },
  { icon: Accessibility, title: "Mudah untuk semua", body: "Bahasa sederhana, petunjuk di tiap halaman, Mode Mudah dengan huruf besar." },
  { icon: Smartphone, title: "Jalan di mana saja", body: "Cukup browser di HP, tablet, atau laptop. Bisa pilih tampilan 3D atau 2D." },
  { icon: Leaf, title: "Tetap jalan tanpa AI", body: "AI membantu, tapi bukan syarat. Semua fitur punya cara manual dan asisten cadangan." },
  { icon: ShieldCheck, title: "Data milikmu", body: "Data tiap toko terpisah. Akses karyawan diatur oleh pemilik toko." },
];

export default function Tentang() {
  return (
    <div className="bg-paper">
      <PublicHeader />
      <main>
        <section className="relative overflow-hidden">
          <div className="bg-aurora pointer-events-none absolute inset-0" />
          <div className="relative mx-auto max-w-4xl px-5 pt-16 pb-8 text-center md:px-8 md:pt-24">
            <p className="eyebrow text-berry">Tentang Lumelle</p>
            <h1 className="mt-3 font-display text-[2.5rem] leading-[1.05] sm:text-[3.5rem]">
              Teman kerja digital untuk <span className="text-grad">pengrajin handmade</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-[1.13rem] leading-relaxed text-ink-2">
              Lumelle adalah ruang kerja online gratis untuk usaha handmade rumahan, dari rajut dan crochet sampai sulam, makrame, lilin aroma, kerajinan kayu, dan kriya lainnya. Semua urusan toko, dari pesanan sampai website, dikumpulkan di satu tempat yang mudah dipakai.
            </p>
            <Showpiece variant="meja" hint="Seret untuk memutar · ketuk karyanya" className="mx-auto mt-4 h-[270px] w-full max-w-3xl sm:h-[420px]" />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 md:px-8">
          <h2 className="font-display text-[2rem] leading-tight sm:text-[2.5rem]">Masalah yang ingin kami selesaikan</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMS.map((p) => (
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
            <h2 className="font-display text-[2rem] leading-tight sm:text-[2.5rem]">Cara Lumelle membantu</h2>
            <p className="mt-3 max-w-2xl text-[1.05rem] text-ink-2">Setiap fitur saling terhubung. Contohnya, pesanan yang ditandai lunas otomatis masuk ke Keuangan, dan pesanan dari website langsung muncul di daftar Pesanan.</p>
            <ol className="mt-8 grid gap-4 md:grid-cols-2">
              {HOW.map(([t, b], i) => (
                <li key={t} className="flex gap-4 rounded-[22px] bg-white p-5 shadow-[var(--shadow-1)]">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-grad-cool font-bold text-white">{i + 1}</span>
                  <div>
                    <h3 className="text-[1.1rem] font-semibold">{t}</h3>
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
              <p className="eyebrow text-iris">Peran AI</p>
              <h2 className="mt-2 font-display text-[2rem] leading-tight sm:text-[2.5rem]">AI sebagai asisten, bukan pengganti</h2>
              <p className="mt-4 text-[1.05rem] leading-relaxed text-ink-2">
                AI membantu pekerjaan ketik-mengetik: menulis detail produk dari foto, merapikan chat pesanan, membaca catatan belanja, menulis teks website, memberi saran mingguan, dan menjawab pertanyaan. Keputusan tetap di tanganmu, dan setiap hasil AI diberi tanda supaya bisa diperiksa.
              </p>
              <Link href="/#ai" className="btn btn-cool mt-6">
                <Sparkles size={17} /> Lihat contohnya
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {VALUES.map((v) => (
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
              <h2 className="font-display text-[1.9rem] leading-tight">Ingin melihat langsung?</h2>
              <p className="mt-2 text-white/75">Coba akun demo atau baca pertanyaan yang sering ditanyakan.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/masuk" className="btn btn-primary">
                Coba akun demo <ArrowRight size={18} />
              </Link>
              <Link href="/faq" className="btn border border-white/30 text-white hover:bg-white/10">
                Buka FAQ
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
