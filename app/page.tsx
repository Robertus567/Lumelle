import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  ShoppingBag,
  Scale,
  Boxes,
  Wallet,
  ListChecks,
  Globe,
  KeyRound,
  UserPlus,
  Camera,
  Share2,
  Smartphone,
  BadgePercent,
  Footprints,
  MousePointerClick,
  Lock,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { PublicHeader, PublicFooter } from "@/components/public/PublicHeader";
import { AiShowcase } from "@/components/public/AiShowcase";
import { ProductArt } from "@/components/ProductArt";
import { loginDemo } from "@/lib/actions/auth";
import { HomeRoom } from "@/components/public/HomeRoom";

const FEATURES = [
  { icon: ClipboardList, color: "#9B2C5E", title: "Pesanan", body: "Semua pesanan dari chat, website, dan catatan sendiri ada di satu daftar. Kelihatan mana yang harus dikerjakan dulu." },
  { icon: ShoppingBag, color: "#3E7CC2", title: "Produk", body: "Katalog karyamu dengan foto. Tinggal foto, detailnya bisa diisi otomatis oleh AI." },
  { icon: Scale, color: "#D9841C", title: "Harga Adil", body: "Hitung harga jual dari bahan, lama pengerjaan, dan untung. Tenagamu ikut dibayar, tidak rugi diam-diam." },
  { icon: Boxes, color: "#5B4BB5", title: "Persediaan", body: "Catat bahan baku, kemasan, dan alat. Diberi tanda kalau hampir habis, belanjanya langsung tercatat." },
  { icon: Wallet, color: "#1E7C74", title: "Keuangan", body: "Uang masuk dan keluar beserta grafiknya. Lihat per minggu, per bulan, atau setahun." },
  { icon: ListChecks, color: "#6A4FB0", title: "Tim & Tugas", body: "Bagi pesanan ke karyawan, lengkap dengan tenggat dan kontak pembeli. Pantau siapa mengerjakan apa." },
  { icon: Globe, color: "#E8708F", title: "Website Toko", body: "Bikin website toko sendiri dengan seret-taruh. Pembeli bisa langsung memesan dari sana." },
  { icon: KeyRound, color: "#B5653A", title: "Kelola Pengguna", body: "Buat akun untuk karyawan dan atur fitur apa saja yang boleh mereka buka." },
];

const STEPS = [
  { icon: UserPlus, title: "Daftar gratis", body: "Isi nama toko, email, dan kata sandi. Selesai dalam satu menit." },
  { icon: Camera, title: "Foto karyamu", body: "Tambahkan produk. AI membantu menulis nama dan deskripsinya." },
  { icon: Share2, title: "Bagikan & terima pesanan", body: "Terbitkan website toko, bagikan link-nya, lalu pantau pesanan dari studio." },
];

export default function Home() {
  return (
    <div className="bg-paper">
      <PublicHeader />
      <main>
        {/* Sampul */}
        <section className="relative overflow-hidden">
          <div className="bg-aurora pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pt-12 pb-20 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:pt-20 lg:pb-28">
            <div className="rise">
              <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-[0.92rem] font-semibold text-berry-deep shadow-[var(--shadow-1)]">
                <span className="h-2 w-2 rounded-full bg-grad" /> Untuk UMKM handmade & kerajinan rumahan
              </p>
              <h1 className="font-display text-[2.6rem] leading-[1.04] text-ink sm:text-[3.4rem] lg:text-[4rem]">
                Urus usaha handmade-mu dari <span className="text-grad">satu tempat</span>, tanpa ribet.
              </h1>
              <p className="mt-6 max-w-xl text-[1.13rem] leading-relaxed text-ink-2">
                Catat pesanan, hitung harga jual yang tidak bikin rugi, pantau bahan, bagi tugas ke tim, sampai punya website toko sendiri. Ada AI yang siap membantu, dan semuanya gratis.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <form action={loginDemo}>
                  <button className="btn btn-primary">
                    Coba langsung, tanpa daftar <ArrowRight size={18} />
                  </button>
                </form>
                <a href="#ruang" className="btn btn-ghost">
                  Lihat ruang 3D
                </a>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[0.93rem] font-medium text-ink-2">
                <li className="flex items-center gap-1.5"><Smartphone size={16} className="text-teal" /> Bisa di HP, tanpa pasang aplikasi</li>
                <li className="flex items-center gap-1.5"><BadgePercent size={16} className="text-marigold-deep" /> Bukan marketplace, tanpa potongan</li>
              </ul>
            </div>

            {/* Kolase studio */}
            <div className="relative mx-auto h-[420px] w-full max-w-[480px] sm:h-[460px]" aria-hidden>
              <div className="float-y absolute top-0 left-[6%] w-[62%] rotate-[-4deg] overflow-hidden rounded-[24px] bg-white shadow-[var(--shadow-3)]">
                <ProductArt category="boneka" seed="Beruang" className="block aspect-[4/3] w-full" />
                <div className="p-4">
                  <p className="font-semibold">Boneka Beruang Madu</p>
                  <p className="text-[0.9rem] font-bold text-berry">Rp205.000</p>
                </div>
              </div>
              <div className="absolute top-[22%] right-0 w-[56%] rotate-[3deg] rounded-[22px] bg-white p-4 shadow-[var(--shadow-3)]" style={{ animation: "float-y 7s ease-in-out infinite", animationDelay: "-2s" }}>
                <p className="flex items-center gap-2 text-[0.8rem] font-bold tracking-[0.12em] text-teal uppercase">
                  <ClipboardList size={14} /> Pesanan baru
                </p>
                <p className="mt-2 font-semibold">20 gantungan stroberi</p>
                <p className="text-[0.88rem] text-ink-2">Dita · tenggat 28 Des</p>
                <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-paper-2">
                  <span className="w-[40%] bg-teal" />
                  <span className="w-[30%] bg-iris/60" />
                </div>
                <p className="mt-1.5 text-[0.78rem] text-ink-3">8 selesai · 6 dikerjakan Sari</p>
              </div>
              <div className="absolute bottom-[4%] left-0 w-[58%] rotate-[2deg] rounded-[22px] bg-grad-dusk p-4 text-white shadow-[var(--shadow-3)]" style={{ animation: "float-y 8s ease-in-out infinite", animationDelay: "-4s" }}>
                <p className="text-[0.8rem] font-semibold text-white/80">Sisa bersih bulan ini</p>
                <p className="font-display text-[2rem] leading-none">Rp2,4 jt</p>
                <div className="mt-3 flex h-12 items-end gap-1.5">
                  {[30, 52, 40, 68, 58, 85, 74].map((h, i) => (
                    <span key={i} className="flex-1 rounded-t-[4px] bg-white/80" style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
              <div className="absolute right-[4%] bottom-[14%] flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[0.9rem] font-semibold shadow-[var(--shadow-3)]">
                <Sparkles size={16} className="text-iris" /> AI mengisi detail produk
              </div>
            </div>
          </div>
        </section>

        {/* Alur pertama kali */}
        <section className="mx-auto max-w-6xl px-5 py-20 md:px-8">
          <div className="max-w-2xl">
            <p className="eyebrow text-teal">Baru pertama kali?</p>
            <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">Mulai dalam tiga langkah</h2>
            <p className="mt-3 text-[1.08rem] text-ink-2">Tidak perlu paham teknologi. Setiap halaman di studio juga punya petunjuk &ldquo;Cara pakai&rdquo; yang bisa dibuka kapan saja.</p>
          </div>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="card card-hover relative overflow-hidden p-6">
                <span aria-hidden="true" className="absolute top-4 right-5 font-display text-[3.6rem] leading-none text-berry/15 select-none">{i + 1}</span>
                <span className="relative grid h-12 w-12 place-items-center rounded-[14px] bg-grad text-white shadow-[var(--shadow-2)]">
                  <s.icon size={22} />
                </span>
                <h3 className="relative mt-5 text-[1.25rem] font-semibold">{s.title}</h3>
                <p className="relative mt-2 text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Fitur */}
        <section className="bg-grad-soft py-20">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="max-w-2xl">
              <p className="eyebrow text-berry">Semua di satu tempat</p>
              <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">Yang bisa kamu lakukan di Lumelle</h2>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((f) => (
                <article key={f.title} className="card card-hover group p-5">
                  <span className="grid h-11 w-11 place-items-center rounded-[13px] text-white transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" style={{ background: f.color }}>
                    <f.icon size={20} />
                  </span>
                  <h3 className="mt-4 text-[1.12rem] font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-[0.96rem] leading-relaxed text-ink-2">{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* AI */}
        <section id="ai" className="relative overflow-hidden bg-grad-cool-soft py-20">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="max-w-2xl">
              <p className="eyebrow text-iris">Dibantu AI</p>
              <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">Kerjaan ketik-mengetik, biar AI yang bantu</h2>
              <p className="mt-3 text-[1.08rem] text-ink-2">Pilih contoh di bawah untuk melihat apa yang bisa dikerjakan AI. Kamu tinggal memeriksa hasilnya.</p>
            </div>
            <div className="mt-10">
              <AiShowcase />
            </div>
          </div>
        </section>

        {/* Ruang 3D interaktif */}
        <section id="ruang" className="relative scroll-mt-16 overflow-hidden bg-grad-dusk py-20 text-white">
          <div className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-5 md:px-8">
            <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
              <div>
                <p className="eyebrow text-white/80">Coba langsung di sini</p>
                <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">Masuk ke ruang kerja 3D, tanpa daftar</h2>
                <p className="mt-4 max-w-xl text-[1.08rem] leading-relaxed text-white/85">
                  Setiap fitur adalah benda di ruangan ini. Klik salah satunya, lalu tekan <b>Coba</b>. Kamu akan masuk ke toko contoh milikmu sendiri, bebas diutak-atik, dan bisa kembali ke Beranda kapan saja.
                </p>
              </div>
              <ul className="grid gap-3 text-[0.98rem]">
                {[
                  { icon: MousePointerClick, t: "Klik benda untuk melihat fiturnya, lalu tekan Coba" },
                  { icon: Footprints, t: "Di dalam studio ada mode jalan: W A S D di laptop, tombol arah di HP" },
                  { icon: Lock, t: "Masuk sebagai karyawan untuk melihat fitur yang digembok" },
                ].map((x) => (
                  <li key={x.t} className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-white/15">
                      <x.icon size={18} />
                    </span>
                    {x.t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-10">
              <HomeRoom fallback={<RoomSketch />} />
            </div>
          </div>
        </section>

        {/* Ajakan */}
        <section className="mx-auto max-w-6xl px-5 py-20 md:px-8">
          <div className="relative overflow-hidden rounded-[32px] bg-grad p-8 text-white shadow-[var(--shadow-3)] sm:p-12">
            <div className="pointer-events-none absolute -right-16 -bottom-20 h-72 w-72 rounded-full bg-white/15 blur-2xl" />
            <h2 className="max-w-2xl font-display text-[2.1rem] leading-tight sm:text-[2.7rem]">Siap merapikan usaha handmade-mu?</h2>
            <ul className="mt-5 grid gap-2 text-[1.02rem] text-white/90 sm:grid-cols-2">
              {["Gratis, tanpa potongan penjualan", "Coba dulu di toko contoh", "Bisa dipakai bersama karyawan", "Tetap jalan walau AI sedang sibuk"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 size={18} /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/daftar" className="btn bg-white text-berry-deep hover:brightness-95">
                Daftar gratis <ArrowRight size={18} />
              </Link>
              <form action={loginDemo}>
                <button className="btn border border-white/50 text-white hover:bg-white/10">Coba toko contoh</button>
              </form>
              <Link href="/faq" className="btn text-white/90 hover:bg-white/10">
                Masih ragu? Baca FAQ
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

/** Ilustrasi ruangan (SVG ringan, bukan 3D sungguhan) */
function RoomSketch() {
  return (
    <svg viewBox="0 0 520 380" className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,.25)]" role="img" aria-label="Ilustrasi ruang kerja 3D Lumelle">
      <path d="M60 120 260 20 460 120 460 280 260 370 60 280Z" fill="#FBE3EC" />
      <path d="M60 120 260 20 260 200 60 290Z" fill="#F7D3E0" />
      <path d="M260 20 460 120 460 290 260 200Z" fill="#E7E3FA" />
      <path d="M60 290 260 200 460 290 260 375Z" fill="#F2C46B" opacity=".55" />
      <ellipse cx="260" cy="292" rx="110" ry="48" fill="#E8708F" opacity=".45" />
      {/* papan gabus */}
      <path d="M150 105 230 68 230 130 150 167Z" fill="#C48A57" />
      <path d="M160 108l20-9v18l-20 9z" fill="#fff" />
      <path d="M190 96l20-9v18l-20 9z" fill="#F2C46B" />
      <path d="M170 135l20-9v18l-20 9z" fill="#94BDEB" />
      {/* rak */}
      <path d="M330 80 400 112 400 220 330 188Z" fill="#9B2C5E" />
      {[110, 140, 170].map((y) => (
        <path key={y} d={`M330 ${y - 30 + 30} 400 ${y + 2}`} stroke="#5E1638" strokeWidth="4" />
      ))}
      <circle cx="352" cy="118" r="9" fill="#F2A93B" />
      <circle cx="378" cy="160" r="9" fill="#6CC3B6" />
      {/* meja */}
      <path d="M200 250 260 222 320 250 260 278Z" fill="#1E7C74" />
      <path d="M200 250v20l60 28v-20zM320 250v20l-60 28v-20z" fill="#0F4A45" />
      <rect x="244" y="214" width="32" height="20" rx="3" fill="#3E7CC2" />
      {/* bola benang */}
      <circle cx="140" cy="300" r="16" fill="#5B4BB5" />
      <path d="M128 292q12 8 24 0M126 302q14 8 28 0" stroke="#A99BEA" strokeWidth="2" fill="none" />
      <circle cx="390" cy="300" r="13" fill="#E8708F" />
      {/* label */}
      <g fontFamily="system-ui" fontSize="13" fontWeight="700">
        <rect x="150" y="40" width="78" height="26" rx="13" fill="#fff" />
        <text x="189" y="57" textAnchor="middle" fill="#9B2C5E">Pesanan</text>
        <rect x="345" y="50" width="72" height="26" rx="13" fill="#fff" />
        <text x="381" y="67" textAnchor="middle" fill="#3E7CC2">Produk</text>
        <rect x="218" y="182" width="84" height="26" rx="13" fill="#fff" />
        <text x="260" y="199" textAnchor="middle" fill="#1E7C74">Tim & Tugas</text>
      </g>
    </svg>
  );
}
