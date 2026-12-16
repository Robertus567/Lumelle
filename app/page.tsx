import { getT } from "@/lib/i18n-server";
import Link from "next/link";
import type { T } from "@/lib/i18n";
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

const FEATURES = (t: T) => [
  { icon: ClipboardList, color: "#9B2C5E", title: t("Pesanan", "Orders"), body: t("Semua pesanan dari chat, website, dan catatan sendiri ada di satu daftar. Kelihatan mana yang harus dikerjakan dulu.", "All orders from chats, your website, and your own notes in one list. See what to work on first.") },
  { icon: ShoppingBag, color: "#3E7CC2", title: t("Produk", "Products"), body: t("Katalog karyamu dengan foto. Tinggal foto, detailnya bisa diisi otomatis oleh AI.", "Your catalogue of works with photos. Just take a photo; AI can fill in the details.") },
  { icon: Scale, color: "#D9841C", title: t("Harga Adil", "Fair Price"), body: t("Hitung harga jual dari bahan, lama pengerjaan, dan untung. Tenagamu ikut dibayar, tidak rugi diam-diam.", "Work out a selling price from materials, work time, and profit. Your labour gets paid too, no hidden losses.") },
  { icon: Boxes, color: "#5B4BB5", title: t("Persediaan", "Inventory"), body: t("Catat bahan baku, kemasan, dan alat. Diberi tanda kalau hampir habis, belanjanya langsung tercatat.", "Track raw materials, packaging, and tools. Flagged when running low; purchases are recorded right away.") },
  { icon: Wallet, color: "#1E7C74", title: t("Keuangan", "Finance"), body: t("Uang masuk dan keluar beserta grafiknya. Lihat per minggu, per bulan, atau setahun.", "Money in and out, with charts. View by week, month, or year.") },
  { icon: ListChecks, color: "#6A4FB0", title: t("Tim & Tugas", "Team & Tasks"), body: t("Bagi pesanan ke karyawan, lengkap dengan tenggat dan kontak pembeli. Pantau siapa mengerjakan apa.", "Assign orders to employees, with deadlines and buyer contacts. Keep track of who is working on what.") },
  { icon: Globe, color: "#E8708F", title: t("Website Toko", "Shop Website"), body: t("Bikin website toko sendiri dengan seret-taruh. Pembeli bisa langsung memesan dari sana.", "Build your own shop website with drag and drop. Buyers can order straight from it.") },
  { icon: KeyRound, color: "#B5653A", title: t("Kelola Pengguna", "Manage Users"), body: t("Buat akun untuk karyawan dan atur fitur apa saja yang boleh mereka buka.", "Create accounts for employees and choose which features they may open.") },
];

const STEPS = (t: T) => [
  { icon: UserPlus, title: t("Daftar gratis", "Sign up free"), body: t("Isi nama toko, email, dan kata sandi. Selesai dalam satu menit.", "Enter your shop name, email, and password. Done in a minute.") },
  { icon: Camera, title: t("Foto karyamu", "Photograph your work"), body: t("Tambahkan produk. AI membantu menulis nama dan deskripsinya.", "Add products. AI helps write their names and descriptions.") },
  { icon: Share2, title: t("Bagikan & terima pesanan", "Share & receive orders"), body: t("Terbitkan website toko, bagikan link-nya, lalu pantau pesanan dari studio.", "Publish your shop website, share the link, then track orders from the studio.") },
];

export default async function Home() {
  const t = await getT();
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
                <span className="h-2 w-2 rounded-full bg-grad" />{t(" Untuk UMKM handmade & kerajinan rumahan", " For handmade SMEs & home crafters")}
              </p>
              <h1 className="font-display text-[2.6rem] leading-[1.04] text-ink sm:text-[3.4rem] lg:text-[4rem]">
                {t("Urus usaha handmade-mu dari ", "Run your handmade business from ")}<span className="text-grad">{t("satu tempat", "one place")}</span>{t(", tanpa ribet.", ", without the hassle.")}
              </h1>
              <p className="mt-6 max-w-xl text-[1.13rem] leading-relaxed text-ink-2">
                {t("Catat pesanan, hitung harga jual yang tidak bikin rugi, pantau bahan, bagi tugas ke tim, sampai punya website toko sendiri. Ada AI yang siap membantu, dan semuanya gratis.", "Record orders, set selling prices that don't lose money, track materials, assign tasks to your team, and even get your own shop website. AI is ready to help, and it's all free.")}
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <form action={loginDemo}>
                  <button className="btn btn-primary">
                    {t("Coba langsung, tanpa daftar ", "Try it now, no sign-up ")}<ArrowRight size={18} />
                  </button>
                </form>
                <a href="#ruang" className="btn btn-ghost">
                  {t("Lihat ruang 3D", "See the 3D room")}
                </a>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[0.93rem] font-medium text-ink-2">
                <li className="flex items-center gap-1.5"><Smartphone size={16} className="text-teal" />{t(" Bisa di HP, tanpa pasang aplikasi", " Works on phones, no app to install")}</li>
                <li className="flex items-center gap-1.5"><BadgePercent size={16} className="text-marigold-deep" />{t(" Bukan marketplace, tanpa potongan", " Not a marketplace, no commission")}</li>
              </ul>
            </div>

            {/* Kolase studio */}
            <div className="relative mx-auto h-[420px] w-full max-w-[480px] sm:h-[460px]" aria-hidden>
              <div className="float-y absolute top-0 left-[6%] w-[62%] rotate-[-4deg] overflow-hidden rounded-[24px] bg-white shadow-[var(--shadow-3)]">
                <ProductArt category="boneka" seed="Beruang" className="block aspect-[4/3] w-full" />
                <div className="p-4">
                  <p className="font-semibold">{t("Boneka Beruang Madu", "Honey Bear Plush")}</p>
                  <p className="text-[0.9rem] font-bold text-berry">Rp205.000</p>
                </div>
              </div>
              <div className="absolute top-[22%] right-0 w-[56%] rotate-[3deg] rounded-[22px] bg-white p-4 shadow-[var(--shadow-3)]" style={{ animation: "float-y 7s ease-in-out infinite", animationDelay: "-2s" }}>
                <p className="flex items-center gap-2 text-[0.8rem] font-bold tracking-[0.12em] text-teal uppercase">
                  <ClipboardList size={14} />{t(" Pesanan baru", " New order")}
                </p>
                <p className="mt-2 font-semibold">{t("20 gantungan stroberi", "20 strawberry keychains")}</p>
                <p className="text-[0.88rem] text-ink-2">{t("Dita · tenggat 28 Des", "Dita · due 28 Dec")}</p>
                <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-paper-2">
                  <span className="w-[40%] bg-teal" />
                  <span className="w-[30%] bg-iris/60" />
                </div>
                <p className="mt-1.5 text-[0.78rem] text-ink-3">{t("8 selesai · 6 dikerjakan Sari", "8 done · 6 in progress by Sari")}</p>
              </div>
              <div className="absolute bottom-[4%] left-0 w-[58%] rotate-[2deg] rounded-[22px] bg-grad-dusk p-4 text-white shadow-[var(--shadow-3)]" style={{ animation: "float-y 8s ease-in-out infinite", animationDelay: "-4s" }}>
                <p className="text-[0.8rem] font-semibold text-white/80">{t("Sisa bersih bulan ini", "Net balance this month")}</p>
                <p className="font-display text-[2rem] leading-none">{t("Rp2,4 jt", "Rp2.4M")}</p>
                <div className="mt-3 flex h-12 items-end gap-1.5">
                  {[30, 52, 40, 68, 58, 85, 74].map((h, i) => (
                    <span key={i} className="flex-1 rounded-t-[4px] bg-white/80" style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
              <div className="absolute right-[4%] bottom-[14%] flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[0.9rem] font-semibold shadow-[var(--shadow-3)]">
                <Sparkles size={16} className="text-iris" />{t(" AI mengisi detail produk", " AI fills in product details")}
              </div>
            </div>
          </div>
        </section>

        {/* Alur pertama kali */}
        <section className="mx-auto max-w-6xl px-5 py-20 md:px-8">
          <div className="max-w-2xl">
            <p className="eyebrow text-teal">{t("Baru pertama kali?", "First time here?")}</p>
            <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">{t("Mulai dalam tiga langkah", "Start in three steps")}</h2>
            <p className="mt-3 text-[1.08rem] text-ink-2">{t("Tidak perlu paham teknologi. Setiap halaman di studio juga punya petunjuk “Cara pakai” yang bisa dibuka kapan saja.", "No tech know-how needed. Every studio page also has a &ldquo;How to use&rdquo; guide you can open any time.")}</p>
          </div>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS(t).map((s, i) => (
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
              <p className="eyebrow text-berry">{t("Semua di satu tempat", "All in one place")}</p>
              <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">{t("Yang bisa kamu lakukan di Lumelle", "What you can do in Lumelle")}</h2>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES(t).map((f) => (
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
              <p className="eyebrow text-iris">{t("Dibantu AI", "AI-assisted")}</p>
              <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">{t("Kerjaan ketik-mengetik, biar AI yang bantu", "Leave the typing work to AI")}</h2>
              <p className="mt-3 text-[1.08rem] text-ink-2">{t("Pilih contoh di bawah untuk melihat apa yang bisa dikerjakan AI. Kamu tinggal memeriksa hasilnya.", "Pick an example below to see what AI can do. You just check the result.")}</p>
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
                <p className="eyebrow text-white/80">{t("Coba langsung di sini", "Try it right here")}</p>
                <h2 className="mt-2 font-display text-[2.2rem] leading-tight sm:text-[2.8rem]">{t("Masuk ke ruang kerja 3D, tanpa daftar", "Enter the 3D workspace, no sign-up")}</h2>
                <p className="mt-4 max-w-xl text-[1.08rem] leading-relaxed text-white/85">
                  {t("Setiap fitur adalah benda di ruangan ini. Klik salah satunya, lalu tekan ", "Every feature is an object in this room. Click one, then press ")}<b>{t("Coba", "Try")}</b>{t(". Kamu akan masuk ke toko contoh milikmu sendiri, bebas diutak-atik, dan bisa kembali ke Beranda kapan saja.", ". You'll enter your own sample shop, free to tinker with, and you can return to Home any time.")}
                </p>
              </div>
              <ul className="grid gap-3 text-[0.98rem]">
                {[
                  { icon: MousePointerClick, t: t("Klik benda untuk melihat fiturnya, lalu tekan Coba", "Click an object to see its feature, then press Try") },
                  { icon: Footprints, t: t("Di dalam studio ada mode jalan: W A S D di laptop, tombol arah di HP", "Inside the studio there's a walk mode: W A S D on a laptop, arrow buttons on phones") },
                  { icon: Lock, t: t("Masuk sebagai karyawan untuk melihat fitur yang digembok", "Sign in as an employee to see the locked features") },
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
            <h2 className="max-w-2xl font-display text-[2.1rem] leading-tight sm:text-[2.7rem]">{t("Siap merapikan usaha handmade-mu?", "Ready to tidy up your handmade business?")}</h2>
            <ul className="mt-5 grid gap-2 text-[1.02rem] text-white/90 sm:grid-cols-2">
              {[t("Gratis, tanpa potongan penjualan", "Free, no sales commission"), t("Coba dulu di toko contoh", "Try a sample shop first"), t("Bisa dipakai bersama karyawan", "Can be used with your employees"), t("Tetap jalan walau AI sedang sibuk", "Keeps working even when AI is busy")].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 size={18} /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/daftar" className="btn bg-white text-berry-deep hover:brightness-95">
                {t("Daftar gratis ", "Sign up free ")}<ArrowRight size={18} />
              </Link>
              <form action={loginDemo}>
                <button className="btn border border-white/50 text-white hover:bg-white/10">{t("Coba toko contoh", "Try the sample shop")}</button>
              </form>
              <Link href="/faq" className="btn text-white/90 hover:bg-white/10">
                {t("Masih ragu? Baca FAQ", "Still unsure? Read the FAQ")}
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
async function RoomSketch() {
  const t = await getT();
  return (
    <svg viewBox="0 0 520 380" className="w-full drop-shadow-[0_30px_40px_rgba(0,0,0,.25)]" role="img" aria-label={t("Ilustrasi ruang kerja 3D Lumelle", "Illustration of the Lumelle 3D workspace")}>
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
        <text x="189" y="57" textAnchor="middle" fill="#9B2C5E">{t("Pesanan", "Orders")}</text>
        <rect x="345" y="50" width="72" height="26" rx="13" fill="#fff" />
        <text x="381" y="67" textAnchor="middle" fill="#3E7CC2">{t("Produk", "Products")}</text>
        <rect x="218" y="182" width="84" height="26" rx="13" fill="#fff" />
        <text x="260" y="199" textAnchor="middle" fill="#1E7C74">{t("Tim & Tugas", "Team & Tasks")}</text>
      </g>
    </svg>
  );
}
