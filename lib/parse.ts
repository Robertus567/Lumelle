/**
 * Mode Hemat: pembaca teks lokal tanpa AI.
 * Dipakai saat kunci Gemini belum dipasang, kuota habis, atau sebagai langkah pertama.
 */
import type { CostItem } from "./pricing";
import { isoDate } from "./format";

const UNIT_RE = /(\d+(?:[.,]\d+)?)\s*(gulung|roll|gram|gr|g|kg|ons|meter|m|pcs|buah|lembar|pasang|biji|bks|bungkus|pack)\b/i;
const MONEY_RE = /(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?\b/gi;

export function parseMoney(raw: string, suffix?: string) {
  let n: number;
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) n = Number(raw.replace(/\./g, ""));
  else n = Number(raw.replace(",", "."));
  const s = (suffix || "").toLowerCase();
  if (s === "rb" || s === "ribu" || s === "k") n *= 1000;
  if (s === "jt" || s === "juta") n *= 1_000_000;
  return Math.round(n);
}

export function parseCostText(text: string): { items: CostItem[]; units: number; hoursPerUnit: number } {
  const items: CostItem[] = [];
  let units = 1;
  let totalHours = 0;
  const segments = text
    .replace(/\n/g, ",")
    .split(/[,;]|\s+dan\s+|\s+terus\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const seg of segments) {
    const jam = seg.match(/(\d+(?:[.,]\d+)?)\s*jam/i);
    const menit = seg.match(/(\d+)\s*menit/i);
    const hasilMatch = seg.match(/(?:jadi|hasil(?:nya)?|dapat|bikin)\s*(\d+)/i);
    if (hasilMatch) {
      units = Math.max(1, Number(hasilMatch[1]));
      continue;
    }
    if ((jam || menit) && !/rb|ribu|rp|\d{4,}/i.test(seg.replace(/(\d+)\s*(jam|menit)/gi, ""))) {
      if (jam) totalHours += Number(jam[1].replace(",", "."));
      if (menit) totalHours += Number(menit[1]) / 60;
      continue;
    }
    const at = seg.match(/@\s*(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?/i);
    const unitM = seg.match(UNIT_RE);
    const qty = unitM ? Number(unitM[1].replace(",", ".")) : 1;
    const unit = unitM ? unitM[2].toLowerCase() : "pcs";
    let price = 0;
    if (at) {
      price = parseMoney(at[1], at[2]) * qty;
    } else {
      const cleaned = unitM ? seg.replace(unitM[0], " ") : seg;
      const monies = [...cleaned.matchAll(MONEY_RE)]
        .map((m) => parseMoney(m[1], m[2]))
        .filter((v) => v >= 100);
      price = monies.length ? monies[monies.length - 1] : 0;
    }
    if (!price) continue;
    const name =
      seg
        .replace(/@.*$/, "")
        .replace(UNIT_RE, "")
        .replace(MONEY_RE, "")
        .replace(/\b(rp|harga|beli|totalnya|total|seharga)\b/gi, "")
        .replace(/\s+/g, " ")
        .trim() || "Bahan";
    items.push({ name: name.charAt(0).toUpperCase() + name.slice(1), qty, unit, price });
  }
  return { items, units, hoursPerUnit: totalHours ? Math.round((totalHours / units) * 100) / 100 : 0 };
}

const PRODUCT_WORDS = [
  "gantungan kunci",
  "boneka",
  "amigurumi",
  "tas",
  "dompet",
  "topi",
  "syal",
  "bandana",
  "tatakan",
  "bunga",
  "buket",
  "kaos kaki",
  "sarung hp",
  "ikat rambut",
  "bros",
];
const COLOR_WORDS = [
  "merah",
  "biru",
  "hijau",
  "kuning",
  "putih",
  "hitam",
  "pink",
  "merah muda",
  "ungu",
  "coklat",
  "cokelat",
  "krem",
  "abu",
  "oranye",
  "navy",
  "mint",
  "salem",
  "maroon",
  "tosca",
];
const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, jun: 5, jul: 6, agu: 7, agt: 7, sep: 8, okt: 9, nov: 10, des: 11,
};

export type ParsedOrder = {
  customer_name: string;
  title: string;
  quantity: number;
  colors: string;
  due_date: string | null;
  details: string;
};

export function parseOrderText(text: string): ParsedOrder {
  const lower = text.toLowerCase();
  const nameM = text.match(/(?:nama\s*(?:saya|aku)?\s*:?|saya|aku|dari)\s+([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?)/);
  const product = PRODUCT_WORDS.find((w) => lower.includes(w));
  const qtyM = lower.match(/(\d+)\s*(pcs|buah|biji|unit|set|lusin)/) || (product ? lower.match(new RegExp(`(\\d+)\\s*${product}`)) : null);
  let quantity = qtyM ? Number(qtyM[1]) : 1;
  if (qtyM && qtyM[2] === "lusin") quantity *= 12;
  const colors = COLOR_WORDS.filter((c) => lower.includes(c));

  let due: Date | null = null;
  const now = new Date();
  const dm = lower.match(/(?:tanggal|tgl\.?)\s*(\d{1,2})(?:\s*([a-z]{3}))?/);
  if (dm) {
    const day = Number(dm[1]);
    const mon = dm[2] && dm[2] in MONTHS ? MONTHS[dm[2]] : now.getMonth();
    due = new Date(now.getFullYear(), mon, day);
    if (due < now) due = new Date(now.getFullYear() + (dm[2] ? 1 : 0), dm[2] ? mon : mon + 1, day);
  } else if (/minggu depan/.test(lower)) {
    due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
  } else if (/bulan depan/.test(lower)) {
    due = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
  } else {
    const hm = lower.match(/(\d+)\s*hari\s*lagi/);
    if (hm) due = new Date(now.getFullYear(), now.getMonth(), now.getDate() + Number(hm[1]));
  }

  const title = product
    ? product.charAt(0).toUpperCase() + product.slice(1) + (colors.length ? ` ${colors.join(" & ")}` : "")
    : "Pesanan custom";
  return {
    customer_name: nameM?.[1] ?? "",
    title,
    quantity,
    colors: colors.join(", "),
    due_date: due ? isoDate(due) : null,
    details: text.trim().slice(0, 600),
  };
}
