"use client";
import { useT } from "@/components/common/Lang";
import type { Pair } from "@/lib/i18n";
import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Leaf, Plus, Trash2, Save, HeartHandshake, Clock, ShoppingBasket, CheckCircle2, Package, PackagePlus, Info } from "lucide-react";
import { computePricing, type CostItem } from "@/lib/pricing";
import { parseCostText } from "@/lib/parse";
import { rupiah } from "@/lib/format";
import { titleCase , optLabel } from "@/lib/options";
import { aiReadCosts } from "@/lib/actions/ai";
import { applyPrice } from "@/lib/actions/studio";
import { PageHeader, HowTo, Field, AiSource, YarnLoader, Badge, OptionSelect, Segmented, useToast, cx, NumInput } from "@/components/ui";
import { useAccess } from "@/components/studio/access";
import { useOptions, type Opt } from "@/components/studio/hooks/useOptions";

type P = { id: string; name: string; price: number; hours: number; category: string };
type M = { id: string; name: string; unit: string; price: number };
type R = { product_id: string; material_id?: string; name: string; unit: string; qty: number; unitPrice: number };

const EXAMPLES: { label: Pair; text: Pair }[] = [
  {
    label: ["Boneka", "Teddy bear"],
    text: ["boneka beruang: benang milk cotton 2 gulung @15rb, dakron 200 gram 8rb, mata boneka 2rb, ngerjain 8 jam, jadi 1", "teddy bear: milk cotton yarn 2 skeins @15k, stuffing 200 grams 8k, safety eyes 2k, 8 hours work, makes 1"],
  },
  {
    label: ["Gantungan 10 pcs", "Keychains ×10"],
    text: ["gantungan kunci 10 pcs: benang 1 gulung 15rb, ring 10 pcs 7rb, kapas 5rb, total kerja 12 jam", "keychains: yarn 1 skein 15k, rings 10 pcs 7k, stuffing 5k, 12 hours total, makes 10"],
  },
  {
    label: ["Lilin aroma 6 pcs", "Scented candles ×6"],
    text: ["lilin aroma 6 gelas: soy wax 1 kg 60rb, minyak aroma 25rb, sumbu 6 pcs 6rb, gelas 6 pcs 30rb, kerja 3 jam", "scented candles: soy wax 1 kg 60k, fragrance oil 25k, wicks 6 pcs 6k, glass jars 6 pcs 30k, 3 hours, makes 6"],
  },
];

const num = (v: string) => Number(v.replace(",", ".").replace(/[^0-9.]/g, "")) || 0;

export function PricingView({
  products,
  materials,
  categories,
  wage,
  recipes = [],
  initialProduct,
}: {
  products: P[];
  materials: M[];
  categories: Opt[];
  wage: number;
  recipes?: R[];
  initialProduct: string;
}) {
  const t = useT();
  const access = useAccess();
  const canApply = access.can("harga.terapkan");
  const opts = useOptions("kategori", categories);
  const start0 = products.find((p) => p.id === initialProduct);
  const recipeOf = (id: string): CostItem[] =>
    recipes.filter((r) => r.product_id === id).map((r) => ({ material_id: r.material_id, name: r.name, qty: r.qty, unit: r.unit, unitPrice: r.unitPrice, price: Math.round(r.qty * r.unitPrice) }));
  // Mulai dari produk yang dijual (bahan & jam terisi otomatis), atau hitung produk baru dari nol
  const [mode, setMode] = useState<"produk" | "baru">(products.length ? "produk" : "baru");
  const [text, setText] = useState("");
  const [typeOpen, setTypeOpen] = useState(!products.length);
  const [items, setItems] = useState<CostItem[]>(start0 ? recipeOf(start0.id) : []);
  const [units, setUnits] = useState(1);
  const [hoursPerUnit, setHours] = useState(start0?.hours ?? 0);
  const [hourlyWage, setWage] = useState(Math.min(50000, Math.max(5000, wage || 15000)));
  const [overhead, setOverhead] = useState(5);
  const [margin, setMargin] = useState(20);
  const [saveWage, setSaveWage] = useState(false);
  const canWage = access.role === "owner" || access.can("pengaturan.toko");
  // Biaya kecil lain & untung yang biasa dipakai diingat untuk hitungan berikutnya.
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem("lumelle_harga_pref") || "null") as { o?: number; m?: number } | null;
      if (v && typeof v.o === "number") setOverhead(v.o);
      if (v && typeof v.m === "number") setMargin(v.m);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("lumelle_harga_pref", JSON.stringify({ o: overhead, m: margin }));
    } catch {}
  }, [overhead, margin]);
  const [target, setTarget] = useState<"lama" | "baru">(products.length ? "lama" : "baru");
  const [productId, setProductId] = useState(initialProduct);
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState("lainnya");
  const [current, setCurrent] = useState(start0?.price ?? 0);
  const [src, setSrc] = useState<{ source: "ai" | "cache" | "hemat"; note?: string } | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const router = useRouter();

  const r = useMemo(
    () => computePricing({ items, units, hoursPerUnit, hourlyWage, overheadPct: overhead, marginPct: margin, currentPrice: target === "lama" ? current : 0 }),
    [items, units, hoursPerUnit, hourlyWage, overhead, margin, current, target]
  );
  const step1 = items.some((i) => i.price > 0);
  const step2 = hoursPerUnit > 0 && units > 0;

  const apply = (d: { items: CostItem[]; units: number; hoursPerUnit: number }) => {
    setItems(d.items);
    setUnits(d.units || 1);
    if (d.hoursPerUnit) setHours(d.hoursPerUnit);
  };

  const readAi = async () => {
    setReading(true);
    try {
      const res = await aiReadCosts(text);
      apply(res.data);
      setSrc({ source: res.source, note: res.note });
    } catch {
      apply(parseCostText(text));
      setSrc({ source: "hemat", note: t("AI tidak bisa dihubungi, jadi dibaca dengan aturan sederhana.", "AI couldn't be reached, so it was read with simple rules.") });
    }
    setReading(false);
  };
  const readLocal = () => {
    apply(parseCostText(text));
    setSrc({ source: "hemat" });
  };
  // jumlah diubah: total harga ikut dihitung ulang bila harga satuannya diketahui
  const setItem = (i: number, patch: Partial<CostItem>) =>
    setItems((x) =>
      x.map((y, j) => {
        if (j !== i) return y;
        const n = { ...y, ...patch };
        if (patch.qty !== undefined && y.unitPrice) n.price = Math.round((patch.qty || 0) * y.unitPrice);
        if (patch.price !== undefined) n.unitPrice = undefined;
        // nama diganti = bukan lagi bahan yang sama di Persediaan
        if (patch.name !== undefined && patch.name.trim().toLowerCase() !== y.name.trim().toLowerCase()) n.material_id = undefined;
        return n;
      })
    );
  const pickProduct = (id: string) => {
    setProductId(id);
    const p = products.find((x) => x.id === id);
    if (!p) return;
    setItems(recipeOf(p.id));
    setUnits(1);
    setHours(p.hours);
    setCurrent(p.price);
    setTarget("lama");
    setSrc(null);
    setTypeOpen(false);
  };
  const chosen = products.find((p) => p.id === productId);

  const save = async () => {
    setSaving(true);
    // daftar bahan ikut disimpan sebagai resep produk (per 1 buah), supaya Produk, Pesanan, dan Persediaan memakai angka yang sama
    const per = Math.max(1, units);
    const recipe = items
      .filter((i) => i.name.trim().length >= 2 && i.qty > 0)
      .map((i) => ({
        material_id: i.material_id,
        name: i.name.trim(),
        unit: i.unit,
        qty: Math.round((i.qty / per) * 1000) / 1000,
        unit_price: Math.round(i.unitPrice ?? (i.qty > 0 ? i.price / i.qty : 0)),
      }));
    const extra = { recipe, wage: saveWage && canWage && hourlyWage !== wage ? hourlyWage : undefined };
    const res = await applyPrice(
      target === "lama"
        ? { productId, price: r.retail, hpp: r.hpp, hoursPerUnit, ...extra }
        : { newName, category: newCat, price: r.retail, hpp: r.hpp, hoursPerUnit, ...extra }
    );
    setSaving(false);
    if (!res.ok) return toast(res.error, "bad");
    toast(target === "lama" ? t("Harga produk diperbarui", "Product price updated") : t("Produk baru tersimpan di Produk", "New product saved in Products"));
    if (target === "lama") setCurrent(r.retail);
    else {
      setProductId(res.id);
      setTarget("lama");
      setCurrent(r.retail);
      setNewName("");
    }
    router.refresh();
  };

  const statusUi = {
    rugi: { tone: "bad" as const, text: t("Rugi: harga sekarang di bawah modal", "Loss: the current price is below cost") },
    tipis: { tone: "warn" as const, text: t("Untung sangat tipis", "Very thin profit") },
    sehat: { tone: "ok" as const, text: t("Harga sekarang sudah sehat", "The current price is healthy") },
    belum: { tone: "plain" as const, text: t("Pilih produk untuk membandingkan", "Choose a product to compare") },
  }[r.status];

  return (
    <div className="rise">
      <PageHeader
        eyebrow={t("Meja hitung", "Calculation desk")}
        accent="#D9841C"
        title={t("Harga Adil", "Fair Price")}
        desc={t("Hitung harga jual yang tidak merugikan: biaya bahan, upah tenagamu, dan biaya kecil lain ikut dihitung.", "Work out a selling price that doesn't lose money: materials, your labour, and small extra costs are all counted.")}
      />
      <HowTo
        id="harga"
        steps={[
          <>{t("Isi ", "Fill in the ")}<b>{t("bahan yang dipakai", "materials used")}</b>{t(". Ketik santai lalu biarkan AI membaca, atau tambah baris sendiri.", ". Type casually and let AI read it, or add rows yourself.")}</>,
          <>{t("Isi ", "Fill in the ")}<b>{t("lama pengerjaan", "work time")}</b>{t(" dan ", " and ")}<b>{t("berapa buah", "how many pieces")}</b>{t(" yang jadi dari bahan tersebut.", " the materials make.")}</>,
          <>{t("Atur ", "Set your ")}<b>{t("upah per jam", "hourly wage")}</b>{t(" dan ", " and the ")}<b>{t("untung", "profit")}</b>{t(" yang kamu mau. Hasilnya langsung muncul di kanan.", " you want. The result appears on the right right away.")}</>,
          canApply && <>{t("Simpan harga ke ", "Save the price to an ")}<b>{t("produk yang sudah ada", "existing product")}</b>{t(" atau jadikan ", " or make it a ")}<b>{t("produk baru", "new product")}</b>.</>,
        ]}
      />
      <section className="card mb-6 p-5 sm:p-6">
        <div className="grid gap-4 @3xl:grid-cols-[auto_minmax(0,1fr)] @3xl:items-end">
          <div>
            <p className="field-label">{t("Mau menghitung apa?", "What do you want to calculate?")}</p>
            <Segmented
              label={t("Mulai dari", "Start from")}
              value={mode}
              onChange={(m) => {
                setMode(m);
                if (m === "baru") {
                  setProductId("");
                  setItems([]);
                  setHours(0);
                  setCurrent(0);
                  setTarget("baru");
                  setTypeOpen(true);
                } else setTypeOpen(false);
              }}
              options={[
                ...(products.length ? [{ value: "produk" as const, label: <><Package size={15} />{t(" Produk yang kujual", " A product I sell")}</> }] : []),
                { value: "baru" as const, label: <><PackagePlus size={15} />{t(" Produk baru / ide", " New product / idea")}</> },
              ]}
            />
          </div>
          {mode === "produk" && (
            <Field label={t("Pilih produk", "Choose a product")} hint={t("Bahan, jumlah, harga bahan, dan lama pengerjaan diambil dari data produk. Tinggal periksa dan atur untungnya.", "Materials, quantities, material prices, and work time are taken from the product data. Just check them and set your profit.")}>
              <select className="input" aria-label={t("Pilih produk untuk dihitung", "Choose a product to calculate")} value={productId} onChange={(e) => pickProduct(e.target.value)}>
                <option value="">{t("Pilih produk…", "Choose a product…")}</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}{t(" · sekarang ", " · now ")}{rupiah(p.price)}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {mode === "baru" && <p className="text-[0.93rem] text-ink-2">{t("Untuk produk yang belum ada di Produk. Ceritakan bahannya di Langkah 1, lalu simpan sebagai produk baru.", "For a product that isn't in Products yet. Describe its materials in Step 1, then save it as a new product.")}</p>}
        </div>
        {mode === "produk" && chosen && items.length === 0 && (
          <p className="mt-3 rounded-[12px] bg-warn-soft px-3 py-2.5 text-[0.9rem]">
            <b>{chosen.name}</b>{t(" belum punya daftar bahan. Lengkapi di menu Produk, atau isi bahannya di Langkah 1 di bawah.", " has no materials list yet. Complete it in Products, or fill in the materials in Step 1 below.")}
          </p>
        )}
      </section>
      <div className="grid gap-6 @5xl:grid-cols-[minmax(0,1.2fr)_minmax(340px,1fr)]">
        <div className="grid content-start gap-5">
          {/* 1. Bahan */}
          <StepCard n={1} done={step1} icon={<ShoppingBasket size={19} />} color="#9B2C5E" title={t("Bahan yang dipakai", "Materials used")} desc={t("Semua bahan untuk membuat produk ini, beserta harganya.", "All the materials needed to make this product, with their prices.")}>
            {mode === "produk" && !typeOpen ? (
              <button className="btn btn-ghost btn-sm" onClick={() => setTypeOpen(true)}>
                <Sparkles size={16} />{t(" Tulis ulang bahan dengan cara cepat (opsional)", " Rewrite materials the quick way (optional)")}
              </button>
            ) : (
            <>
            <Field label={t("Cara cepat: ceritakan seperti chat", "Quick way: describe it like a chat")} hint={t("Tulis nama bahan, jumlah, dan harga. Boleh pakai “rb” untuk ribu.", "Write the material name, quantity, and price. You can use “k” for thousand.")}>
              <textarea className="input" rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={800} placeholder={t("benang 2 gulung @15rb, dakron 8rb, mata 2rb, ngerjain 8 jam, jadi 1 boneka", "yarn 2 skeins @15k, stuffing 8k, eyes 2k, 8 hours work, makes 1 doll")} />
            </Field>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-[0.86rem] text-ink-3">{t("Coba contoh:", "Try an example:")}</span>
              {EXAMPLES.map((e) => (
                <button key={e.label[0]} className="chip" onClick={() => setText(t.p(e.text))}>
                  {t.p(e.label)}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button className="btn btn-cool btn-sm" disabled={!text.trim() || reading} onClick={readAi}>
                {reading ? <YarnLoader size={18} /> : <Sparkles size={16} />} {reading ? t("AI sedang membaca…", "AI is reading…") : t("Baca dengan AI", "Read with AI")}
              </button>
              <button className="btn btn-ghost btn-sm" disabled={!text.trim()} onClick={readLocal}>
                <Leaf size={16} />{t(" Baca tanpa AI", " Read without AI")}
              </button>
            </div>
            {src && <div className="mt-3"><AiSource source={src.source} note={src.note} /></div>}
            </>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">{t("Rincian bahan ", "Material details ")}{items.length > 0 && <span className="text-ink-3">({items.length})</span>}</p>
              <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto">
                {materials.length > 0 && (
                  <select
                    className="input !min-h-[40px] w-full min-w-0 py-1.5 text-[0.92rem] sm:!w-auto sm:max-w-[280px]"
                    value=""
                    onChange={(e) => {
                      const m = materials.find((x) => x.id === e.target.value);
                      if (m) setItems((x) => [...x, { material_id: m.id, name: m.name, qty: 1, unit: m.unit, price: m.price, unitPrice: m.price }]);
                    }}
                    aria-label={t("Ambil dari persediaan", "Take from inventory")}
                  >
                    <option value="">{t("+ Ambil dari persediaan", "+ Take from inventory")}</option>
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({rupiah(m.price)}/{m.unit})
                      </option>
                    ))}
                  </select>
                )}
                <button className="btn btn-soft btn-sm" onClick={() => setItems((x) => [...x, { name: "", qty: 1, unit: "pcs", price: 0 }])}>
                  <Plus size={16} />{t(" Tambah baris", " Add row")}
                </button>
              </div>
            </div>
            {items.length === 0 ? (
              <p className="mt-3 rounded-[14px] border border-dashed border-line-2 px-4 py-5 text-center text-[0.93rem] text-ink-3">
                {t("Belum ada bahan. Isi dengan cara cepat di atas, atau tekan ", "No materials yet. Use the quick way above, or press ")}<b>{t("Tambah baris", "Add row")}</b>.
              </p>
            ) : (
              <div className="mt-3 grid gap-2.5">
                <div className="hidden grid-cols-[minmax(0,1fr)_168px_132px_40px] gap-2 px-1 text-[0.82rem] font-semibold text-ink-3 @xl:grid">
                  <span>{t("Nama bahan", "Material name")}</span>
                  <span>{t("Jumlah", "Quantity")}</span>
                  <span>{t("Total harga (Rp)", "Total price (Rp)")}</span>
                  <span />
                </div>
                {items.map((it, i) => (
                  <div key={i} className="grid grid-cols-[minmax(0,1fr)_40px] gap-2 rounded-[14px] bg-paper-2/60 p-2 @xl:grid-cols-[minmax(0,1fr)_168px_132px_40px] @xl:bg-transparent @xl:p-0">
                    <input className="input !min-h-[44px]" aria-label={t("Nama bahan", "Material name")} placeholder={t("mis. kain katun", "e.g. cotton fabric")} value={it.name} onChange={(e) => setItem(i, { name: e.target.value })} />
                    <button className="grid h-11 w-10 place-items-center rounded-xl text-ink-3 transition-colors hover:bg-bad-soft hover:text-bad @xl:order-last" aria-label={t("Hapus baris", "Delete row")} onClick={() => setItems((x) => x.filter((_, j) => j !== i))}>
                      <Trash2 size={17} />
                    </button>
                    <div className="col-span-2 grid grid-cols-2 gap-2 @xl:contents">
                      {/* jumlah + satuan berdampingan (tidak saling menimpa) */}
                      <span className="flex min-h-[44px] min-w-0 items-center overflow-hidden rounded-[14px] border border-line-2 bg-card focus-within:border-iris focus-within:ring-2 focus-within:ring-iris/20">
                        <NumInput
                          decimal
                          aria-label={t("Jumlah", "Quantity")}
                          placeholder="0"
                          value={it.qty || null}
                          onChange={(n) => setItem(i, { qty: n ?? 0 })}
                          className="!min-h-0 w-0 min-w-[44px] flex-1 !rounded-none !border-0 !bg-transparent !pr-1 !shadow-none !ring-0 !outline-none"
                        />
                        <input
                          aria-label={t("Satuan", "Unit")}
                          value={it.unit}
                          onChange={(e) => setItem(i, { unit: e.target.value.slice(0, 16) })}
                          placeholder="satuan"
                          className="h-full w-[76px] shrink-0 border-l border-line bg-paper-2/70 px-2 py-2.5 text-[0.85rem] text-ink-2 outline-none"
                        />
                      </span>
                      <NumInput aria-label={t("Total harga", "Total price")} placeholder="0" value={it.price || null} onChange={(n) => setItem(i, { price: n ?? 0 })} className="!min-h-[44px]" />
                    </div>
                    {it.unitPrice ? (
                      <p className="col-span-2 -mt-1 px-1 text-[0.8rem] text-ink-3 @xl:col-span-4">
                        {it.qty} {it.unit} × {rupiah(it.unitPrice)}/{it.unit} = {rupiah(it.price)}
                      </p>
                    ) : null}
                  </div>
                ))}
                <p className="text-right text-[0.92rem] text-ink-2">
                  {t("Total bahan: ", "Total materials: ")}<b className="tabular">{rupiah(items.reduce((s, x) => s + (x.price || 0), 0))}</b>
                </p>
              </div>
            )}
          </StepCard>

          {/* 2. Waktu & jumlah */}
          <StepCard n={2} done={step2} icon={<Clock size={19} />} color="#1E7C74" title={t("Waktu & jumlah jadi", "Time & pieces made")} desc={t("Supaya biaya bahan dan tenaga bisa dibagi per buah.", "So the material and labour costs can be split per piece.")}>
            <div className="grid gap-5 @xl:grid-cols-2">
              <Field label={t("Berapa buah yang jadi dari bahan di atas?", "How many pieces do the materials above make?")} hint={t("Contoh: bahan di atas cukup untuk 10 gantungan → isi 10.", "Example: the materials above are enough for 10 keychains → enter 10.")}>
                <NumInput value={units} onChange={(n) => n !== null && n >= 1 && setUnits(n)} fallback={1} placeholder="1" />
              </Field>
              <Field label={t("Lama pengerjaan satu buah (jam)", "Time to make one piece (hours)")} hint={t("Perkiraan saja. 30 menit = 0.5 jam.", "An estimate is fine. 30 minutes = 0.5 hours.")}>
                <NumInput decimal value={hoursPerUnit || null} placeholder={t("mis. 3", "e.g. 3")} onChange={(n) => setHours(n ?? 0)} />
              </Field>
            </div>
          </StepCard>

          {/* 3. Upah & untung */}
          <StepCard n={3} done icon={<HeartHandshake size={19} />} color="#5B4BB5" title={t("Upahmu & keuntungan", "Your wage & profit")} desc={t("Tenagamu juga harus dibayar, bukan cuma bahannya.", "Your labour needs to be paid too, not just the materials.")}>
            <Slider
              label={t("Upah per jam kerja", "Wage per working hour")}
              hint={t("Berapa yang pantas untuk 1 jam kerjamu? Bawaan diambil dari Pengaturan toko.", "What is 1 hour of your work worth? The default comes from shop Settings.")}
              value={hourlyWage}
              min={5000}
              max={50000}
              step={1000}
              onChange={setWage}
              show={rupiah(hourlyWage)}
              accent="#5B4BB5"
            />
            <div className="mt-5 grid gap-5 @xl:grid-cols-2">
              <Slider
                label={t("Biaya kecil lain", "Small extra costs")}
                hint={t("Listrik, kemasan, ongkos alat yang aus. Biasanya 5–10%.", "Electricity, packaging, tool wear. Usually 5–10%.")}
                value={overhead}
                min={0}
                max={25}
                step={1}
                onChange={setOverhead}
                show={`${overhead}%`}
                accent="#1E7C74"
              />
              <Slider
                label={t("Keuntungan usaha", "Business profit")}
                hint={t("Tambahan di atas modal untuk tabungan & pengembangan usaha.", "An extra on top of cost for savings & growing the business.")}
                value={margin}
                min={0}
                max={80}
                step={5}
                onChange={setMargin}
                show={`${margin}%`}
                accent="#D9841C"
              />
            </div>
          </StepCard>
        </div>

        {/* Hasil */}
        <aside className="grid content-start gap-5 self-start @5xl:sticky @5xl:top-4">
          <section className="card overflow-hidden">
            <div className="bg-grad-dusk px-6 py-5 text-white">
              <p className="text-[0.82rem] font-semibold tracking-[0.14em] text-white/80 uppercase">{t("Saran harga jual", "Suggested selling price")}</p>
              <p className="mt-1 font-display text-[2.6rem] leading-none tabular">{rupiah(r.retail)}</p>
              <p className="mt-2 text-[0.9rem] text-white/85">{t("per buah · harga grosir/titip ", "per piece · wholesale/consignment price ")}{rupiah(r.wholesale)}</p>
            </div>
            <div className="p-6">
              <p className="mb-3 flex items-center gap-2 text-[0.9rem] font-semibold text-ink-2">
                <Info size={15} />{t(" Dari mana angka ini?", " Where does this number come from?")}
              </p>
              <dl className="grid gap-2.5 text-[0.98rem]">
                <Row label={t("Bahan per buah", "Materials per piece")} value={rupiah(r.materialPerUnit)} dot="#9B2C5E" />
                <Row label={t(`Upahmu (${hoursPerUnit || 0} jam × ${rupiah(hourlyWage)})`, `Your wage (${hoursPerUnit || 0} h × ${rupiah(hourlyWage)})`)} value={rupiah(r.laborPerUnit)} dot="#5B4BB5" />
                <Row label={t(`Biaya kecil lain (${overhead}%)`, `Small extra costs (${overhead}%)`)} value={rupiah(r.overheadPerUnit)} dot="#1E7C74" />
              </dl>
              <div className="my-4 h-px bg-line" />
              <div className="flex items-end justify-between gap-3">
                <span className="font-semibold">{t("Modal per buah", "Cost per piece")}</span>
                <span className="text-[1.35rem] font-bold tabular">{rupiah(r.hpp)}</span>
              </div>
              <div className="mt-1.5 flex items-end justify-between gap-3 text-ink-2">
                <span>{t("Untung ", "Profit ")}{margin}%</span>
                <span className="font-semibold text-teal tabular">+{rupiah(r.marginValue)}</span>
              </div>
              {r.hpp > 0 && r.retail - r.hpp - r.marginValue > 0 && (
                <div className="mt-1.5 flex items-end justify-between gap-3 text-ink-2">
                  <span>{t("Pembulatan ke ", "Rounded to the nearest ")}{rupiah(r.roundStep)}{t(" terdekat", " ")}</span>
                  <span className="tabular">+{rupiah(r.retail - r.hpp - r.marginValue)}</span>
                </div>
              )}
              {r.hpp > 0 && (
                <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
                  <span className="font-semibold">{t("Harga jual", "Selling price")}</span>
                  <span className="text-[1.2rem] font-bold text-berry tabular">{rupiah(r.retail)}</span>
                </div>
              )}
              {r.hpp === 0 && <p className="mt-4 rounded-[12px] bg-paper-2 px-3 py-2.5 text-[0.9rem] text-ink-2">{t("Isi langkah 1 dan 2 dulu, angkanya akan muncul di sini.", "Fill in steps 1 and 2 first, the numbers will appear here.")}</p>}
            </div>
          </section>

          <section className="card p-6">
            <h2 className="text-[1.12rem] font-semibold">{t("Simpan harga ini", "Save this price")}</h2>
            {!canApply ? (
              <p className="mt-2 text-[0.93rem] text-ink-2">{t("Kamu bisa menghitung, tapi menyimpan harga ke produk perlu izin dari pemilik toko.", "You can calculate, but saving a price to a product needs permission from the shop owner.")}</p>
            ) : (
              <div className="mt-4 grid gap-4">
                {mode === "baru" && (
                <Segmented
                  label={t("Simpan ke", "Save to")}
                  className="w-full [&>button]:flex-1"
                  value={target}
                  onChange={setTarget}
                  options={[
                    { value: "lama", label: <><Package size={15} />{t(" Produk yang ada", " Existing product")}</> },
                    { value: "baru", label: <><PackagePlus size={15} />{t(" Produk baru", " New product")}</> },
                  ]}
                />
                )}
                {target === "lama" ? (
                  <>
                    {mode === "baru" && (
                    <Field label={t("Pilih produk", "Choose a product")}>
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
                        <option value="">{t("Pilih produk…", "Choose a product…")}</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} — {titleCase(optLabel(p.category, t.lang))}
                          </option>
                        ))}
                      </select>
                    </Field>
                    )}
                    {mode === "produk" && !productId && <p className="text-[0.93rem] text-ink-2">{t("Pilih produk di bagian atas halaman dulu.", "Choose a product at the top of the page first.")}</p>}
                    {productId && (
                      <div className={cx("rounded-[16px] p-4", r.status === "rugi" ? "bg-bad-soft" : r.status === "tipis" ? "bg-warn-soft" : r.status === "sehat" ? "bg-ok-soft" : "bg-paper-2")}>
                        {chosen && <p className="mb-1 font-semibold">{chosen.name}</p>}
                        <p className="text-[0.92rem] text-ink-2">
                          {t("Harga sekarang: ", "Current price: ")}<b className="text-ink tabular">{rupiah(current)}</b>
                        </p>
                        <div className="mt-2"><Badge tone={statusUi.tone}>{statusUi.text}</Badge></div>
                        {r.currentGap !== null && (
                          <p className="mt-2 text-[0.92rem]">
                            {t("Selisih dengan modal: ", "Difference from cost: ")}<b className="tabular">{r.currentGap >= 0 ? "+" : ""}{rupiah(r.currentGap)}</b>{t(" per buah", " per piece")}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <Field label={t("Nama produk baru", "New product name")} required>
                      <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} placeholder={t("mis. Gantungan Kunci Stroberi", "e.g. Strawberry Keychain")} />
                    </Field>
                    <Field label={t("Kategori", "Category")} hint={t("Bisa tambah kategori sendiri dari daftar.", "You can add your own category from the list.")}>
                      <OptionSelect value={newCat} onChange={setNewCat} options={opts.options} onAdd={opts.onAdd} onDelete={access.can("produk.kelola") ? opts.onDelete : undefined} format={titleCase} addLabel={t("Tambah kategori baru", "Add a new category")} />
                    </Field>
                  </>
                )}
                <button className="btn btn-primary" disabled={saving || r.hpp === 0 || (target === "lama" ? !productId : newName.trim().length < 2)} onClick={save}>
                  {saving ? <YarnLoader /> : <Save size={18} />} {target === "lama" ? t(`Pakai ${rupiah(r.retail)}`, `Use ${rupiah(r.retail)}`) : t(`Simpan sebagai produk baru`, `Save as a new product`)}
                </button>
                {canWage && hourlyWage !== wage && (
                  <label className="flex items-start gap-2.5 text-[0.9rem] text-ink-2">
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-iris)]" checked={saveWage} onChange={(e) => setSaveWage(e.target.checked)} />
                    <span>{t(`Jadikan ${rupiah(hourlyWage)}/jam upah default toko (sekarang ${rupiah(wage)}), dipakai juga di Produk dan Pengaturan.`, `Make ${rupiah(hourlyWage)}/h the shop's default wage (now ${rupiah(wage)}), also used in Products and Settings.`)}</span>
                  </label>
                )}
                <p className="text-[0.84rem] text-ink-3">{t("Yang disimpan ke Produk: harga jual, modal per buah, lama pengerjaan, dan daftar bahan per buah. Bahan yang belum ada otomatis masuk Persediaan (stok 0). Foto & deskripsi bisa dilengkapi di Produk.", "Saved to Products: selling price, cost per piece, work time, and materials per piece. Materials not in Inventory yet are added there automatically (stock 0). Photo & description can be completed in Products.")}</p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function StepCard({ n, done, icon, color, title, desc, children }: { n: number; done: boolean; icon: React.ReactNode; color: string; title: string; desc: string; children: React.ReactNode }) {
  const t = useT();
  return (
    <section className="card overflow-hidden">
      <header className="flex items-start gap-3.5 border-b border-line px-5 py-4 sm:px-6" style={{ background: `linear-gradient(90deg, ${color}14, transparent 70%)` }}>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-white shadow-[var(--shadow-1)]" style={{ background: color }}>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.78rem] font-bold tracking-[0.14em] uppercase" style={{ color }}>
            {t("Langkah ", "Step ")}{n}
          </p>
          <h2 className="text-[1.15rem] leading-tight font-semibold">{title}</h2>
          <p className="mt-0.5 text-[0.92rem] text-ink-2">{desc}</p>
        </div>
        {done && <CheckCircle2 size={22} className="mt-1 shrink-0 text-teal" aria-label={t("Sudah diisi", "Filled in")} />}
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function Slider({ label, hint, value, min, max, step, onChange, show, accent }: { label: string; hint: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; show: string; accent: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="field-label !mb-0">{label}</span>
        <span className="text-[1.15rem] font-bold tabular" style={{ color: accent }}>{show}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full" style={{ accentColor: accent }} aria-label={label} />
      <p className="field-hint">{hint}</p>
    </div>
  );
}

function Row({ label, value, dot }: { label: string; value: string; dot: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-ink-2">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dot }} />
        {label}
      </dt>
      <dd className="font-semibold tabular">{value}</dd>
    </div>
  );
}
