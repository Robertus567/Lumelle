"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Camera, MessageCircle, Calculator, PenLine, Lightbulb, HelpCircle, ArrowRight, ArrowDown, Sparkles } from "lucide-react";
import { ProductArt } from "@/components/ProductArt";
import { cx } from "@/components/ui";

const TABS = [
  { key: "foto", icon: Camera, color: "#9B2C5E", title: "Foto jadi katalog", desc: "Cukup foto karyamu, AI menuliskan detail produknya." },
  { key: "chat", icon: MessageCircle, color: "#1E7C74", title: "Chat jadi pesanan", desc: "Tempel chat WhatsApp pembeli, AI merapikannya jadi catatan pesanan." },
  { key: "harga", icon: Calculator, color: "#D9841C", title: "Catatan belanja jadi harga", desc: "Ketik belanjaan seperti biasa, AI memisahkan tiap bahan dan harganya." },
  { key: "profil", icon: PenLine, color: "#5B4BB5", title: "Teks website toko", desc: "Jawab 3 pertanyaan, AI menulis sampul dan cerita tokomu." },
  { key: "saran", icon: Lightbulb, color: "#3E7CC2", title: "Saran mingguan", desc: "AI membaca angka tokomu lalu memberi 3 saran paling penting." },
  { key: "faq", icon: HelpCircle, color: "#E8708F", title: "Asisten tanya jawab", desc: "Bingung cara pakai? Tanyakan saja, dijawab dengan bahasa sederhana." },
] as const;
type Key = (typeof TABS)[number]["key"];

export function AiShowcase() {
  const [tab, setTab] = useState<Key>("foto");
  const t = TABS.find((x) => x.key === tab)!;
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:grid lg:overflow-visible lg:px-0" role="tablist" aria-label="Contoh kemampuan AI">
        {TABS.map((x) => (
          <button
            key={x.key}
            role="tab"
            aria-selected={tab === x.key}
            onClick={() => setTab(x.key)}
            className={cx(
              "flex shrink-0 items-center gap-3 rounded-[18px] border px-4 py-3 text-left transition-all lg:shrink",
              tab === x.key ? "border-transparent bg-white shadow-[var(--shadow-2)]" : "border-white/0 bg-white/40 hover:bg-white/70"
            )}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-white" style={{ background: x.color }}>
              <x.icon size={19} />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold whitespace-nowrap lg:whitespace-normal">{x.title}</span>
              <span className="hidden text-[0.86rem] leading-snug text-ink-2 lg:block">{x.desc}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="relative min-h-[420px] overflow-hidden rounded-[28px] bg-white p-5 shadow-[var(--shadow-3)] sm:p-7">
        <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full opacity-20 blur-3xl" style={{ background: t.color }} />
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28 }} className="relative">
            <p className="mb-5 text-[1.02rem] text-ink-2 lg:hidden">{t.desc}</p>
            <Demo k={tab} color={t.color} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Panel({ label, children, color }: { label: string; children: React.ReactNode; color?: string }) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-[0.78rem] font-bold tracking-[0.14em] uppercase" style={{ color: color ?? "#7a7187" }}>
        {color && <Sparkles size={13} />}
        {label}
      </p>
      {children}
    </div>
  );
}

function Flow({ input, output, color }: { input: React.ReactNode; output: React.ReactNode; color: string }) {
  return (
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,0.85fr)_auto_minmax(0,1.15fr)]">
      <Panel label="Kamu kasih">{input}</Panel>
      <div className="grid place-items-center pt-1 md:pt-24">
        <span className="grid h-11 w-11 place-items-center rounded-full text-white shadow-[var(--shadow-2)]" style={{ background: color }}>
          <ArrowRight size={20} className="hidden md:block" />
          <ArrowDown size={20} className="md:hidden" />
        </span>
      </div>
      <Panel label="AI kembalikan" color={color}>
        {output}
      </Panel>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 border-b border-line py-2 text-[0.95rem] last:border-0">
      <span className="text-ink-3">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}

function Demo({ k, color }: { k: Key; color: string }) {
  switch (k) {
    case "foto":
      return (
        <Flow
          color={color}
          input={
            <div className="overflow-hidden rounded-[18px] border border-line">
              <ProductArt category="boneka" seed="Beruang Madu" className="block aspect-square w-full" />
              <p className="bg-paper-2 px-3 py-2 text-[0.88rem] text-ink-2">Catatan: tinggi 25 cm, benang katun susu</p>
            </div>
          }
          output={
            <div className="rounded-[18px] border border-line p-4">
              <Row k="Nama" v="Boneka Beruang Madu" />
              <Row k="Kategori" v="Boneka" />
              <Row k="Deskripsi" v="Boneka beruang rajut setinggi ±25 cm dari benang katun susu yang lembut dan aman untuk anak. Cocok untuk kado kelahiran atau teman tidur." />
              <Row k="Warna" v="cokelat madu, krem" />
              <Row k="Kata kunci" v="amigurumi, kado bayi, boneka rajut" />
              <Row k="Lama merajut" v="± 6 jam per buah" />
            </div>
          }
        />
      );
    case "chat":
      return (
        <Flow
          color={color}
          input={
            <div className="grid gap-2 rounded-[18px] bg-[#e7ddd3] p-3" style={{ backgroundImage: "radial-gradient(#d9cdc1 1px, transparent 1px)", backgroundSize: "14px 14px" }}>
              <p className="max-w-[92%] rounded-[14px] rounded-tl-[4px] bg-white px-3 py-2 text-[0.92rem] shadow-sm">Kak mau pesen gantungan kunci stroberi 20 biji ya buat souvenir ultah anakku 😊</p>
              <p className="max-w-[92%] rounded-[14px] rounded-tl-[4px] bg-white px-3 py-2 text-[0.92rem] shadow-sm">warnanya merah sm pink, butuhnya tgl 28. atas nama Dita 0812 3456 7890</p>
            </div>
          }
          output={
            <div className="rounded-[18px] border border-line p-4">
              <Row k="Pemesan" v="Dita" />
              <Row k="Kontak" v="0812 3456 7890" />
              <Row k="Barang" v="Gantungan kunci stroberi" />
              <Row k="Jumlah" v="20 pcs" />
              <Row k="Tenggat" v="28 Desember" />
              <Row k="Catatan" v="Souvenir ulang tahun, warna merah & pink" />
            </div>
          }
        />
      );
    case "harga":
      return (
        <Flow
          color={color}
          input={<p className="rounded-[18px] border border-dashed border-line-2 bg-paper-2/60 p-4 text-[0.98rem] leading-relaxed">benang 2 gulung @15rb, dakron 8rb, mata boneka 2rb, ngerjain 8 jam, jadi 1 boneka</p>}
          output={
            <div className="rounded-[18px] border border-line p-4">
              <Row k="Bahan" v="Rp40.000 (benang Rp30.000, dakron Rp8.000, mata Rp2.000)" />
              <Row k="Upahmu" v="Rp120.000 (8 jam × Rp15.000)" />
              <Row k="Biaya lain" v="Rp8.000 (listrik & kemasan 5%)" />
              <Row k="Modal" v={<b>Rp168.000</b>} />
              <div className="mt-3 rounded-[14px] px-4 py-3 text-white" style={{ background: color }}>
                <p className="text-[0.84rem] opacity-85">Saran harga jual</p>
                <p className="font-display text-[1.8rem] leading-none">Rp205.000</p>
              </div>
            </div>
          }
        />
      );
    case "profil":
      return (
        <Flow
          color={color}
          input={
            <div className="grid gap-2 text-[0.93rem]">
              {[
                ["Mulai merajut?", "2019, waktu hamil anak pertama"],
                ["Yang spesial?", "Motif laut, benang aman untuk bayi"],
                ["Pembeli biasanya?", "Kado kelahiran & ulang tahun"],
              ].map(([q, a]) => (
                <div key={q} className="rounded-[14px] bg-paper-2/70 px-3 py-2">
                  <p className="text-ink-3">{q}</p>
                  <p className="font-medium">{a}</p>
                </div>
              ))}
            </div>
          }
          output={
            <div className="overflow-hidden rounded-[18px] border border-line">
              <div className="p-5" style={{ background: "#FFF3F1" }}>
                <p className="inline-flex rounded-full bg-[#D9F0E8] px-3 py-1 text-[0.8rem] font-semibold">Rajutan tangan dari Semarang</p>
                <p className="mt-3 font-display text-[1.6rem] leading-tight">Rajutan lembut bertema laut, aman dipeluk si kecil.</p>
                <p className="mt-2 text-[0.92rem] text-ink-2">Boneka dan mainan rajut dari benang yang ramah kulit bayi, bisa custom warna untuk kado.</p>
              </div>
              <div className="border-t border-line p-4 text-[0.92rem]">
                <p className="font-semibold">Merajut sejak 2019</p>
                <p className="mt-1 text-ink-2">Semua berawal saat menunggu kelahiran anak pertama. Sejak itu setiap karya dirajut dengan sabar…</p>
              </div>
            </div>
          }
        />
      );
    case "saran":
      return (
        <Flow
          color={color}
          input={
            <div className="grid grid-cols-2 gap-2 text-[0.9rem]">
              {[
                ["Pesanan aktif", "7"],
                ["Lewat tenggat", "1"],
                ["Belum lunas", "2"],
                ["Benang menipis", "3"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[14px] bg-paper-2/70 px-3 py-2.5">
                  <p className="text-ink-3">{k}</p>
                  <p className="font-display text-[1.5rem] leading-none">{v}</p>
                </div>
              ))}
              <p className="col-span-2 text-[0.84rem] text-ink-3">Hanya angka ringkas, bukan data pembeli.</p>
            </div>
          }
          output={
            <ol className="grid gap-2.5">
              {[
                ["Kabari pembeli yang terlambat", "Satu pesanan lewat tenggat. Kirim kabar hari ini supaya pembeli tetap percaya."],
                ["Tagih 2 pesanan yang sudah siap", "Uangnya bisa dipakai untuk kulakan benang minggu ini."],
                ["Kulakan 3 benang yang menipis", "Stok di bawah batas aman bisa menahan pesanan berikutnya."],
              ].map(([h, b], i) => (
                <li key={h} className="flex gap-3 rounded-[16px] border border-line p-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.85rem] font-bold text-white" style={{ background: color }}>
                    {i + 1}
                  </span>
                  <span>
                    <b>{h}</b>
                    <span className="mt-0.5 block text-[0.92rem] text-ink-2">{b}</span>
                  </span>
                </li>
              ))}
            </ol>
          }
        />
      );
    case "faq":
      return (
        <div className="grid gap-3">
          <p className="ml-auto max-w-[80%] rounded-[18px] rounded-br-[4px] bg-ink px-4 py-2.5 text-white">Gimana caranya bagi pesanan ke karyawan?</p>
          <div className="flex max-w-[88%] gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white" style={{ background: color }}>
              <Sparkles size={16} />
            </span>
            <p className="rounded-[18px] rounded-tl-[4px] bg-paper-2 px-4 py-3 leading-relaxed">
              Buka Tim &amp; Tugas, lalu tab Kelola pengerjaan. Pilih pesanannya, tekan Bagi tugas, pilih karyawan, jumlah pcs, dan tenggatnya. Karyawan langsung melihatnya di daftar Tugasku.
            </p>
          </div>
          <Link href="/faq#asisten" className="btn btn-primary mt-3 w-fit">
            Coba tanya sendiri <ArrowRight size={17} />
          </Link>
        </div>
      );
  }
}
