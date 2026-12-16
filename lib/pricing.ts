/** Logika Harga Adil: semua hitungan di sini dikerjakan kode, bukan AI. */

/** price = total harga baris (jumlah × harga satuan). unitPrice dipakai untuk menghitung ulang saat jumlah diubah. */
export type CostItem = { name: string; qty: number; unit: string; price: number; unitPrice?: number; /** bahan di Persediaan yang diwakili baris ini */ material_id?: string };

export type PricingInput = {
  items: CostItem[];
  units: number; // jumlah produk yang dihasilkan dari bahan di atas
  hoursPerUnit: number;
  hourlyWage: number;
  overheadPct: number; // listrik, kemasan, penyusutan alat
  marginPct: number; // untung usaha di atas harga pokok
  currentPrice?: number;
};

export type PricingResult = {
  materialPerUnit: number;
  laborPerUnit: number;
  overheadPerUnit: number;
  hpp: number;
  /** untung sesuai persen sebelum dibulatkan */
  marginValue: number;
  /** pembulatan ke atas supaya harga enak dibaca */
  roundStep: number;
  retail: number;
  wholesale: number;
  currentGap: number | null; // harga sekarang dikurangi HPP
  status: "rugi" | "tipis" | "sehat" | "belum";
};

const roundTo = (v: number, step: number) => Math.ceil(v / step) * step;

export function computePricing(i: PricingInput): PricingResult {
  const units = Math.max(1, i.units || 1);
  const materialTotal = i.items.reduce((s, it) => s + (it.price || 0), 0);
  const materialPerUnit = materialTotal / units;
  const laborPerUnit = Math.max(0, i.hoursPerUnit) * Math.max(0, i.hourlyWage);
  const overheadPerUnit = (materialPerUnit + laborPerUnit) * (i.overheadPct / 100);
  const hpp = materialPerUnit + laborPerUnit + overheadPerUnit;
  const step = hpp > 100_000 ? 5000 : hpp > 20_000 ? 1000 : hpp > 5_000 ? 500 : 100;
  const retail = roundTo(hpp * (1 + i.marginPct / 100), step);
  // harga grosir: setengah untung eceran, tidak pernah lebih mahal dari eceran
  const wholesale = Math.min(retail, roundTo(hpp * (1 + Math.max(0, i.marginPct) / 2 / 100), step));
  let status: PricingResult["status"] = "belum";
  let currentGap: number | null = null;
  if (i.currentPrice && i.currentPrice > 0) {
    currentGap = i.currentPrice - hpp;
    status = currentGap < 0 ? "rugi" : currentGap < hpp * 0.1 ? "tipis" : "sehat";
  }
  return {
    materialPerUnit: Math.round(materialPerUnit),
    laborPerUnit: Math.round(laborPerUnit),
    overheadPerUnit: Math.round(overheadPerUnit),
    hpp: Math.round(hpp),
    marginValue: Math.round(hpp * (i.marginPct / 100)),
    roundStep: step,
    retail,
    wholesale,
    currentGap: currentGap === null ? null : Math.round(currentGap),
    status,
  };
}
