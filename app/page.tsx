import Link from "next/link";
import { ArrowRight, Store, Gauge, HeartHandshake, Sparkles, Leaf, Archive, Box, MousePointerClick } from "lucide-react";
import { PublicHeader, PublicFooter } from "@/components/public/PublicHeader";
import { loginDemo } from "@/lib/actions/auth";

const pillars = [
  {
    icon: Store,
    tag: "Memperluas akses pasar",
    title: "Toko yang bisa ditemukan",
    body: "Setiap pengrajin menerbitkan website toko sendiri lewat editor seret-lepas, tercantum di direktori Jelajah, dan menerima permintaan pesanan dari siapa saja.",
    items: ["Website toko + 4 tema", "Lembar produk dari satu foto", "Formulir pesan & tombol WhatsApp"],
    tone: "bg-coral-soft/70",
  },
  {
    icon: Gauge,
    tag: "Efisiensi operasional",
    title: "Kerja rapi tanpa catatan tercecer",
    body: "Pesanan, harga, stok benang, dan uang masuk-keluar tersimpan di satu tempat. Lumelle menghitung, mengingatkan, dan menjaga janji tanggal selesai tetap jujur.",
    items: ["Harga Adil (gaji pengrajin ikut dihitung)", "Papan pesanan + penjaga kapasitas", "Gudang benang & keuangan otomatis"],
    tone: "bg-sea-soft/80",
  },
  {
    icon: HeartHandshake,
    tag: "Ekonomi lokal yang inklusif",
    title: "Pesanan besar dikerjakan bersama",
    body: "Pengrajin rumahan membentuk kolektif. Pesanan ratusan buah dibagi otomatis sesuai sisa waktu tiap anggota, supaya tidak ada yang kewalahan dan tidak ada yang tertinggal.",
    items: ["Pesanan Keroyokan", "Pembagian hasil sesuai porsi", "Mode Mudah: huruf & tombol lebih besar"],
    tone: "bg-mustard-soft/80",
  },
];

export default function Home() {
  return (
    <div className="paper-grain">
      <PublicHeader />
      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl gap-14 px-5 pt-16 pb-24 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pt-24">
          <div className="rise">
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-[0.95rem] font-semibold text-ink-2">
              <span className="h-2 w-2 rounded-full bg-coral" /> Untuk pengrajin crochet & rajut Indonesia
            </p>
            <h1 className="font-display text-[2.9rem] leading-[1.02] font-semibold text-ink sm:text-[3.6rem] lg:text-[4.3rem]">
              Rajutanmu layak dihargai, dan layak <em className="font-medium text-coral not-italic [font-style:italic]">ditemukan</em>.
            </h1>
            <p className="mt-7 max-w-xl text-[1.18rem] leading-relaxed text-ink-2">
              Lumelle adalah studio digital untuk usaha crochet rumahan: hitung harga yang adil, atur pesanan dan benang, rajut bersama
              kolektif, lalu terbitkan website toko sendiri tanpa bisa coding.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Link href="/daftar" className="btn btn-primary">
                Buka studio gratis <ArrowRight size={18} />
              </Link>
              <form action={loginDemo}>
                <button className="btn btn-ghost">Coba akun demo</button>
              </form>
            </div>
            <p className="mt-5 text-[0.95rem] text-ink-3">Bukan marketplace: tidak ada potongan, tidak ada pembayaran di dalam aplikasi.</p>
          </div>

          {/* Komposisi kartu: potongan nyata dari aplikasi */}
          <div className="relative mx-auto w-full max-w-[500px]" aria-hidden>
            <div className="card relative z-10 w-[86%] -rotate-[2.5deg] p-6 shadow-[var(--shadow-3)]">
              <p className="text-[0.9rem] font-semibold uppercase tracking-[0.12em] text-coral">Harga Adil</p>
              <p className="mt-1 font-display text-[1.4rem] font-semibold">Boneka Beruang Madu</p>
              <div className="mt-4 space-y-2.5 text-[0.98rem]">
                <div className="flex justify-between"><span className="text-ink-2">Bahan</span><span className="tabular font-semibold">Rp37.000</span></div>
                <div className="-mx-3 flex justify-between rounded-xl bg-coral-soft px-3 py-2"><span className="font-semibold text-coral-deep">Gaji kamu (8 jam)</span><span className="tabular font-bold text-coral-deep">Rp96.000</span></div>
                <div className="flex justify-between"><span className="text-ink-2">Listrik & kemasan</span><span className="tabular font-semibold">Rp6.650</span></div>
              </div>
              <div className="stitch-line my-4" />
              <div className="flex items-end justify-between">
                <span className="text-ink-2">Saran harga</span>
                <span className="font-display text-[1.8rem] font-semibold tabular">Rp165.000</span>
              </div>
            </div>
            <div className="relative -mt-8 grid grid-cols-[1.15fr_1fr] items-start gap-4">
              <div className="card relative z-20 mt-14 rotate-[1.5deg] p-5 shadow-[var(--shadow-3)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="chip bg-sea-soft text-sea-deep">Keroyokan</span>
                  <span className="text-[0.9rem] font-semibold text-ink-2">60 pcs</span>
                </div>
                {[["Kait & Kasih", 18, "#C4523A"], ["Bu Tuti", 24, "#24585A"], ["Benang Ani", 18, "#D39A35"]].map(([n, q, c]) => (
                  <div key={n as string} className="mt-3">
                    <div className="flex justify-between text-[0.95rem]"><span className="font-medium">{n}</span><span className="tabular text-ink-2">{q} pcs</span></div>
                    <div className="mt-1.5 h-2 rounded-full bg-paper-2"><div className="h-2 rounded-full" style={{ width: `${(Number(q) / 24) * 100}%`, background: c as string }} /></div>
                  </div>
                ))}
              </div>
              <div className="card relative z-30 ml-auto w-full -rotate-[2deg] overflow-hidden shadow-[var(--shadow-3)]">
                <div className="flex items-center gap-1.5 border-b border-line bg-paper-2 px-3 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e3b3a6]" /><span className="h-2.5 w-2.5 rounded-full bg-[#ead29f]" /><span className="h-2.5 w-2.5 rounded-full bg-[#b5d3c8]" />
                </div>
                <div className="bg-[#F6EFE4] p-5">
                  <p className="text-[0.85rem] font-semibold text-[#6B5D52]">/s/kait-dan-kasih</p>
                  <p className="mt-2 font-display text-[1.3rem] leading-tight font-semibold text-[#2B2420]">Rajutan tangan untuk dipeluk lama.</p>
                  <span className="mt-4 inline-flex rounded-full bg-[#B5502F] px-3.5 py-1.5 text-[0.85rem] font-semibold text-white">Lihat karya</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tiga pilar sesuai fokus subtema */}
        <section id="fitur" className="border-y border-line bg-card/60">
          <div className="mx-auto max-w-6xl px-5 py-24 md:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-coral">Satu studio, tiga dampak</p>
              <h2 className="mt-3 font-display text-[2.4rem] leading-[1.08] font-semibold md:text-[3rem]">Dibuat untuk cara kerja pengrajin rumahan</h2>
            </div>
            <div className="mt-14 grid gap-6 lg:grid-cols-3">
              {pillars.map((p) => (
                <article key={p.tag} className={`card card-hover p-7 ${p.tone}`}>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-card text-ink shadow-[var(--shadow-1)]">
                    <p.icon size={24} />
                  </span>
                  <p className="mt-6 text-[0.95rem] font-semibold text-ink-2">{p.tag}</p>
                  <h3 className="mt-1 font-display text-[1.65rem] leading-tight font-semibold">{p.title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-2">{p.body}</p>
                  <ul className="mt-6 space-y-2.5">
                    {p.items.map((i) => (
                      <li key={i} className="flex items-start gap-2.5 font-medium">
                        <span className="mt-[9px] h-1.5 w-3 shrink-0 rounded-full bg-ink/70" />
                        {i}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Peran AI */}
        <section id="ai" className="mx-auto max-w-6xl px-5 py-24 md:px-8">
          <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-coral">Peran AI</p>
              <h2 className="mt-3 font-display text-[2.4rem] leading-[1.08] font-semibold md:text-[3rem]">AI yang bekerja di balik layar, bukan chatbot</h2>
              <p className="mt-5 text-[1.1rem] leading-relaxed text-ink-2">
                AI Gemini hanya dipanggil saat kamu menekan tombolnya, sekali jalan, dan jawabannya disimpan. Kalau kuota habis, Lumelle tetap
                bekerja dengan Mode Hemat. Semua hitungan uang dikerjakan kode, sehingga tidak pernah salah hitung.
              </p>
              <div className="mt-8 flex flex-wrap gap-2.5">
                <span className="chip bg-sea-soft text-sea-deep"><Sparkles size={15} />1 tombol = 1 panggilan</span>
                <span className="chip bg-paper-2 text-ink-2"><Archive size={15} />Jawaban disimpan</span>
                <span className="chip bg-warn-soft text-warn"><Leaf size={15} />Mode Hemat tanpa AI</span>
              </div>
            </div>
            <ol className="grid gap-4">
              {[
                ["Lembar Produk dari Foto", "Satu foto kecil (dikompres di HP) menjadi nama, deskripsi, warna, tag, dan perkiraan waktu rajut."],
                ["Harga Adil", "Ketik belanjaan seperti chat WhatsApp. AI hanya membaca daftar bahan, lalu kode menghitung harga."],
                ["Rapikan Chat Pesanan", "Tempel chat pembeli yang panjang, jadi kartu pesanan lengkap dengan jumlah, warna, dan tenggat."],
                ["Tulis Profil Toko & Saran Mingguan", "Teks website yang hangat, plus tiga hal paling penting untuk diurus minggu ini."],
              ].map(([t, b], i) => (
                <li key={t} className="card card-hover flex gap-5 p-6">
                  <span className="font-display text-[2rem] leading-none font-semibold text-coral tabular">{i + 1}</span>
                  <div>
                    <h3 className="text-[1.15rem] font-semibold">{t}</h3>
                    <p className="mt-1.5 leading-relaxed text-ink-2">{b}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Studio 3D */}
        <section className="mx-auto max-w-6xl px-5 pb-24 md:px-8">
          <div className="card relative overflow-hidden bg-ink p-10 text-paper md:p-14">
            <svg className="absolute -right-16 -bottom-24 h-[380px] w-[380px] opacity-20" viewBox="0 0 200 200" aria-hidden>
              <circle cx="100" cy="100" r="92" fill="#C4523A" />
              {[40, 70, 100, 130, 160].map((y) => (
                <path key={y} d={`M10 ${y}q45-24 90 0t90 0`} stroke="#1E2433" strokeWidth="6" fill="none" />
              ))}
            </svg>
            <div className="relative max-w-2xl">
              <p className="flex items-center gap-2 text-[0.95rem] font-semibold text-[#f0b9a9]"><Box size={18} /> Studio 3D atau 2D, kamu yang pilih</p>
              <h2 className="mt-4 font-display text-[2.3rem] leading-[1.1] font-semibold md:text-[2.8rem]">Masuk ke ruang kerjamu sendiri</h2>
              <p className="mt-4 text-[1.1rem] leading-relaxed text-paper/80">
                Rak produk, papan pesanan, keranjang benang, sampai meja kolektif ada di satu ruangan. Klik menu di kiri, kamera berjalan ke
                benda yang sesuai. Lebih suka tampilan biasa? Ganti ke 2D kapan saja.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <form action={loginDemo}>
                  <button className="btn btn-primary"><MousePointerClick size={18} /> Masuk ke studio demo</button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
