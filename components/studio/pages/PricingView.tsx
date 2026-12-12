"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Leaf, Plus, Trash2, Save, HeartHandshake } from "lucide-react";
import { computePricing, type CostItem } from "@/lib/pricing";
import { parseCostText } from "@/lib/parse";
import { rupiah } from "@/lib/format";
import { aiReadCosts } from "@/lib/actions/ai";
import { applyPrice } from "@/lib/actions/studio";
import { PageHeader, Field, AiSource, YarnLoader, Badge, useToast, cx } from "@/components/ui";

type P = { id: string; name: string; price: number; hours: number };

const EXAMPLES = [
  "boneka beruang: benang milk cotton 2 gulung @15rb, dakron 200 gram 8rb, mata boneka 2rb, ngerjain 8 jam, jadi 1",
  "gantungan kunci 10 pcs: benang 1 gulung 15rb, ring 10 pcs 7rb, kapas 5rb, total kerja 12 jam",
];

export function PricingView({ products, wage, initialProduct }: { products: P[]; wage: number; initialProduct: string }) {
  const start0 = products.find((p) => p.id === initialProduct);
  const [text, setText] = useState("");
  const [items, setItems] = useState<CostItem[]>([]);
  const [units, setUnits] = useState(1);
  const [hoursPerUnit, setHours] = useState(start0?.hours ?? 0);
  const [hourlyWage, setWage] = useState(wage);
  const [overhead, setOverhead] = useState(5);
  const [margin, setMargin] = useState(20);
  const [productId, setProductId] = useState(initialProduct);
  const [current, setCurrent] = useState(start0?.price ?? 0);
  const [src, setSrc] = useState<{ source: "ai" | "cache" | "hemat"; note?: string } | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, startSave] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const r = useMemo(
    () => computePricing({ items, units, hoursPerUnit, hourlyWage, overheadPct: overhead, marginPct: margin, currentPrice: current }),
    [items, units, hoursPerUnit, hourlyWage, overhead, margin, current]
  );

  const apply = (d: { items: CostItem[]; units: number; hoursPerUnit: number }) => {
    setItems(d.items);
    setUnits(d.units || 1);
    if (d.hoursPerUnit) setHours(d.hoursPerUnit);
  };

  const readAi = async () => {
    setReading(true);
    const res = await aiReadCosts(text);
    apply(res.data);
    setSrc({ source: res.source, note: res.note });
    setReading(false);
  };
  const readLocal = () => {
    apply(parseCostText(text));
    setSrc({ source: "hemat" });
  };

  const statusUi = {
    rugi: { tone: "bad" as const, text: "Rugi diam-diam: harga sekarang di bawah harga pokok" },
    tipis: { tone: "warn" as const, text: "Untung sangat tipis" },
    sehat: { tone: "ok" as const, text: "Harga sudah sehat" },
    belum: { tone: "plain" as const, text: "Isi harga sekarang untuk membandingkan" },
  }[r.status];

  return (
    <div className="rise">
      <PageHeader
        eyebrow="Meja hitung"
        title="Harga Adil"
        desc="Banyak pengrajin lupa menghitung waktu merajutnya sendiri. Di sini, tenagamu ikut dibayar."
      />
      <div className="grid gap-6 @4xl:grid-cols-[1.15fr_1fr]">
        <div className="grid content-start gap-6">
          {/* 1. Ketik bebas */}
          <section className="card p-6">
            <h2 className="text-[1.2rem] font-semibold">1. Ceritakan belanjaanmu</h2>
            <p className="mt-1 text-ink-2">Tulis santai seperti chat WhatsApp. Bahan, harga, dan lama mengerjakan.</p>
            <textarea className="input mt-4" rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={800} placeholder="benang 2 gulung @15rb, dakron 8rb, mata 2rb, ngerjain 8 jam, jadi 1 boneka" />
            <div className="mt-3 flex flex-wrap gap-2">
              {EXAMPLES.map((e, i) => (
                <button key={i} className="rounded-full border border-line bg-paper-2/60 px-3 py-1.5 text-left text-[0.9rem] text-ink-2 transition-colors hover:border-ink-3 hover:text-ink" onClick={() => setText(e)}>
                  Contoh {i + 1}
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn btn-dark" disabled={!text.trim() || reading} onClick={readAi}>
                {reading ? <YarnLoader /> : <><Sparkles size={18} /> Baca dengan AI</>}
              </button>
              <button className="btn btn-ghost" disabled={!text.trim()} onClick={readLocal}>
                <Leaf size={18} /> Baca tanpa AI
              </button>
            </div>
            {src && <div className="mt-4"><AiSource source={src.source} note={src.note} /></div>}
          </section>

          {/* 2. Rincian bahan */}
          <section className="card p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[1.2rem] font-semibold">2. Cek rincian bahan</h2>
              <button className="btn btn-soft btn-sm" onClick={() => setItems((x) => [...x, { name: "", qty: 1, unit: "pcs", price: 0 }])}>
                <Plus size={16} /> Baris
              </button>
            </div>
            {items.length === 0 ? (
              <p className="mt-3 text-ink-2">Rincian muncul di sini setelah dibaca. Kamu juga bisa menambah baris sendiri.</p>
            ) : (
              <div className="mt-4 grid gap-2.5">
                <div className="grid grid-cols-[1fr_88px_120px_40px] gap-2 px-1 text-[0.875rem] font-semibold text-ink-3">
                  <span>Bahan</span>
                  <span>Jumlah</span>
                  <span>Total harga</span>
                  <span />
                </div>
                {items.map((it, i) => (
                  <div key={i} className="grid grid-cols-[1fr_88px_120px_40px] items-center gap-2">
                    <input className="input !min-h-[44px]" aria-label="Nama bahan" value={it.name} onChange={(e) => setItems((x) => x.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)))} />
                    <input className="input !min-h-[44px] tabular" aria-label="Jumlah" value={`${it.qty}`} onChange={(e) => setItems((x) => x.map((y, j) => (j === i ? { ...y, qty: Number(e.target.value.replace(",", ".")) || 0 } : y)))} />
                    <input className="input !min-h-[44px] tabular" aria-label="Total harga" inputMode="numeric" value={it.price || ""} onChange={(e) => setItems((x) => x.map((y, j) => (j === i ? { ...y, price: Number(e.target.value.replace(/[^0-9]/g, "")) || 0 } : y)))} />
                    <button className="grid h-10 w-10 place-items-center rounded-xl text-ink-3 transition-colors hover:bg-bad-soft hover:text-bad" aria-label="Hapus baris" onClick={() => setItems((x) => x.filter((_, j) => j !== i))}>
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="stitch-line my-6" />
            <div className="grid gap-5 @xl:grid-cols-2">
              <Field label="Jumlah produk jadi dari bahan ini">
                <input className="input tabular" inputMode="numeric" value={units} onChange={(e) => setUnits(Math.max(1, Number(e.target.value.replace(/[^0-9]/g, "")) || 1))} />
              </Field>
              <Field label="Lama merajut per buah (jam)">
                <input className="input tabular" inputMode="decimal" value={hoursPerUnit || ""} onChange={(e) => setHours(Number(e.target.value.replace(",", ".")) || 0)} />
              </Field>
            </div>
          </section>

          {/* 3. Gaji */}
          <section className="card bg-coral-soft/50 p-6">
            <h2 className="flex items-center gap-2 text-[1.2rem] font-semibold"><HeartHandshake size={20} className="text-coral" /> 3. Gaji untuk dirimu sendiri</h2>
            <p className="mt-1 text-ink-2">Berapa upah yang pantas untuk satu jam merajutmu?</p>
            <div className="mt-5 flex items-center gap-4">
              <input type="range" min={5000} max={40000} step={1000} value={hourlyWage} onChange={(e) => setWage(Number(e.target.value))} className="flex-1 accent-[#C4523A]" aria-label="Gaji per jam" />
              <span className="min-w-[120px] text-right font-display text-[1.5rem] font-semibold tabular">{rupiah(hourlyWage)}</span>
            </div>
            <p className="mt-2 text-[0.9375rem] text-ink-2">per jam · Pengaturan bawaan bisa diubah di menu Pengaturan</p>
            <div className="mt-5 grid gap-5 @xl:grid-cols-2">
              <Field label={`Listrik, kemasan, alat: ${overhead}%`}>
                <input type="range" min={0} max={25} value={overhead} onChange={(e) => setOverhead(Number(e.target.value))} className="w-full accent-[#24585A]" />
              </Field>
              <Field label={`Untung usaha: ${margin}%`}>
                <input type="range" min={0} max={80} step={5} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className="w-full accent-[#24585A]" />
              </Field>
            </div>
          </section>
        </div>

        {/* Hasil */}
        <aside className="@4xl:sticky @4xl:top-4 grid content-start gap-6 self-start">
          <section className="card overflow-hidden">
            <div className="p-6">
              <p className="text-[0.9375rem] font-semibold uppercase tracking-[0.12em] text-coral">Per buah</p>
              <dl className="mt-4 grid gap-3 text-[1.02rem]">
                <Row label="Bahan" value={rupiah(r.materialPerUnit)} />
                <div className="-mx-3 flex items-center justify-between rounded-xl bg-coral-soft px-3 py-2.5">
                  <dt className="font-semibold text-coral-deep">Gaji kamu ({hoursPerUnit || 0} jam)</dt>
                  <dd className="font-bold text-coral-deep tabular">{rupiah(r.laborPerUnit)}</dd>
                </div>
                <Row label={`Listrik & kemasan (${overhead}%)`} value={rupiah(r.overheadPerUnit)} />
              </dl>
              <div className="stitch-line my-5" />
              <div className="flex items-end justify-between">
                <span className="font-semibold text-ink-2">Harga pokok jujur</span>
                <span className="font-display text-[1.7rem] font-semibold tabular">{rupiah(r.hpp)}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 border-t border-line">
              <div className="p-6">
                <p className="text-[0.9375rem] font-semibold text-ink-2">Saran harga eceran</p>
                <p className="mt-1 font-display text-[2rem] leading-none font-semibold text-sea tabular">{rupiah(r.retail)}</p>
              </div>
              <div className="border-l border-line p-6">
                <p className="text-[0.9375rem] font-semibold text-ink-2">Harga grosir / titip</p>
                <p className="mt-1 font-display text-[2rem] leading-none font-semibold tabular">{rupiah(r.wholesale)}</p>
              </div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="text-[1.15rem] font-semibold">Bandingkan & simpan</h2>
            <div className="mt-4 grid gap-4">
              <Field label="Produk">
                <select
                  className="input"
                  value={productId}
                  onChange={(e) => {
                    setProductId(e.target.value);
                    const p = products.find((x) => x.id === e.target.value);
                    if (p) {
                      setCurrent(p.price);
                      if (!hoursPerUnit) setHours(p.hours);
                    }
                  }}
                >
                  <option value="">Pilih produk…</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Harga jual sekarang (Rp)">
                <input className="input tabular" inputMode="numeric" value={current || ""} onChange={(e) => setCurrent(Number(e.target.value.replace(/[^0-9]/g, "")) || 0)} />
              </Field>
              <div className={cx("rounded-2xl p-4", r.status === "rugi" ? "bg-bad-soft" : r.status === "tipis" ? "bg-warn-soft" : r.status === "sehat" ? "bg-ok-soft" : "bg-paper-2")}>
                <Badge tone={statusUi.tone}>{statusUi.text}</Badge>
                {r.currentGap !== null && (
                  <p className="mt-2 font-medium">
                    Selisih dengan harga pokok: <span className="tabular">{r.currentGap >= 0 ? "+" : ""}{rupiah(r.currentGap)}</span> per buah
                  </p>
                )}
              </div>
              <button
                className="btn btn-primary"
                disabled={!productId || saving || r.hpp === 0}
                onClick={() =>
                  startSave(async () => {
                    await applyPrice(productId, r.retail, r.hpp, hoursPerUnit);
                    setCurrent(r.retail);
                    toast("Harga produk diperbarui");
                    router.refresh();
                  })
                }
              >
                <Save size={18} /> Pakai {rupiah(r.retail)} untuk produk ini
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-ink-2">{label}</dt>
      <dd className="font-semibold tabular">{value}</dd>
    </div>
  );
}
