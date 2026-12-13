/**
 * Mode Hemat: pembaca teks lokal tanpa AI.
 * Dipakai saat kunci Gemini belum dipasang, kuota habis, atau sebagai langkah pertama.
 */
import type { CostItem } from "./pricing";
import { isoDate } from "./format";

/* ---------- Angka dalam kata ("tujuh ribuan", "dua ribu lima ratus", "segenggam") ---------- */
const DIGIT: Record<string, number> = {
  nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9,
  sepuluh: 10, sebelas: 11, seratus: 100, seribu: 1000, sejuta: 1_000_000, setengah: 0.5, separuh: 0.5,
};
const MULT = new Set(["belas", "puluh", "ratus", "ribu", "juta"]);
const isNumWord = (w: string) => w in DIGIT || MULT.has(w);
/** Ubah deretan kata bilangan Indonesia menjadi angka. "dua ribu lima ratus" -> 2500. */
function wordsValue(ws: string[]) {
  let total = 0;
  let cur = 0;
  for (const w of ws) {
    if (w in DIGIT) {
      const v = DIGIT[w];
      if (v >= 1000) {
        total += v;
        cur = 0;
      } else cur += v;
    } else if (w === "belas") cur = (cur || 1) + 10;
    else if (w === "puluh") cur = (cur || 1) * 10;
    else if (w === "ratus") cur = (cur || 1) * 100;
    else if (w === "ribu") {
      total += (cur || 1) * 1000;
      cur = 0;
    } else if (w === "juta") {
      total += (cur || 1) * 1_000_000;
      cur = 0;
    }
  }
  return total + cur;
}
const SE_UNITS = "genggam|bungkus|lembar|helai|gulung|roll|meter|botol|kaleng|pak|set|ikat|lusin|butir|biji|buah|pasang|ons|kilo|kg|liter|batang|keping|tube|sachet|plastik|kantong|kotak";
/** Teks dengan semua bilangan berbentuk kata diganti angka. "ribuan/ratusan" dianggap "ribu/ratus". */
export function normalizeNumbers(text: string) {
  let t = text.replace(new RegExp(`\\bse(${SE_UNITS})\\b`, "gi"), "1 $1");
  // "7rb an", "7 ribuan", "2.500an" -> tanpa akhiran "an"
  t = t.replace(/\b(ribu|ratus|puluh|juta|rb|jt)an\b/gi, "$1").replace(/(\d)\s*an\b/gi, "$1");
  const parts = t.split(/(\s+)/);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const m = parts[i].match(/^([a-zA-Z]+)([^a-zA-Z]*)$/);
    const w = m?.[1].toLowerCase();
    if (!m || !w || !isNumWord(w) || (MULT.has(w) && !out.length)) {
      out.push(parts[i]);
      continue;
    }
    // angka + "ribu" (mis. "7 ribu"): gabungkan dengan angka sebelumnya
    const run: string[] = [w];
    let tail = m[2];
    let j = i;
    while (!tail && j + 2 < parts.length) {
      const n = parts[j + 2].match(/^([a-zA-Z]+)([^a-zA-Z]*)$/);
      if (!n || !isNumWord(n[1].toLowerCase())) break;
      run.push(n[1].toLowerCase());
      tail = n[2];
      j += 2;
    }
    const prevNum = out.length >= 2 && /^\d+(?:[.,]\d+)?$/.test(out[out.length - 2]) && MULT.has(run[0]);
    if (prevNum) {
      // "7 ribu", "2 ribu lima ratus": angka di depan mengalikan kata pengali pertama
      const base = Number(out[out.length - 2].replace(",", "."));
      out.splice(out.length - 2, 2);
      out.push(String(Math.round(base * wordsValue([run[0]]) + wordsValue(run.slice(1)))));
    } else out.push(String(wordsValue(run)));
    out[out.length - 1] += tail;
    i = j;
  }
  return out.join("");
}

const UNITS =
  "gulung|roll|gram|gr|g|kg|kilo|ons|meter|m|yard|cm2|pcs|buah|lembar|helai|pasang|biji|butir|bks|bungkus|pack|pak|set|warna|genggam|botol|kaleng|liter|ml|batang|keping|ikat|lusin|tube|sachet|kotak|kantong|plastik|lusin";
const QTY_RE = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${UNITS})\\b`, "i");
const MONEY_RE = /(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?\b/gi;
const PER_RE = new RegExp(`\\b(?:per|/)\\s*(${UNITS})(?:nya)?\\b|masing[- ]?masing|@|\\bsatuannya\\b|\\btiap\\b|\\bsetiap\\b`, "i");
const VERB_RE = /\b(?:beli|membeli|pakai|pake|memakai|menggunakan|pakainya|ditambah|tambah|plus|sama beli|isinya)\b/i;
const STOP_RE = /^(yang|harga\w*|seharga|sekitar|kira|kurang|lebih|per|masing|@|rp\.?|totalnya|total|cuma|hanya|buat|untuk|dan|sama|terus|lalu|aku|saya|beli|pakai)$/i;
const FILLER_RE = /^(aku|saya|terus|lalu|buat|untuk|juga|sama|dan|trus|abis|itu|ini|nya|yg|yang|biasa)$/i;

export function parseMoney(raw: string, suffix?: string) {
  let n: number;
  if (/^\d{1,3}(\.\d{3})+$/.test(raw)) n = Number(raw.replace(/\./g, ""));
  else n = Number(raw.replace(",", "."));
  const s = (suffix || "").toLowerCase();
  if (s === "rb" || s === "ribu" || s === "k") n *= 1000;
  if (s === "jt" || s === "juta") n *= 1_000_000;
  return Math.round(n);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Ambil nama bahan dari satu kalimat. */
function materialName(clause: string, qtyTok: string | null) {
  let c = clause;
  if (qtyTok) c = c.replace(qtyTok, " ");
  const v = c.match(VERB_RE);
  const after = v ? c.slice((v.index ?? 0) + v[0].length) : c;
  const words = after.replace(/[()"“”]/g, " ").split(/\s+/).filter(Boolean);
  const name: string[] = [];
  for (const w of words) {
    if (/\d/.test(w) || STOP_RE.test(w)) {
      if (name.length) break;
      continue;
    }
    if (!name.length && FILLER_RE.test(w)) continue;
    name.push(w.replace(/[.,:]+$/, ""));
    if (name.length >= 4) break;
  }
  while (name.length && FILLER_RE.test(name[name.length - 1])) name.pop();
  return name.length ? cap(name.join(" ")) : "";
}

/**
 * Baca cerita bahan & waktu kerja tanpa AI. Mengerti kalimat bebas, mis.
 * "beli kain yelvo 4 warna yang harga per lembarnya tujuh ribuan", "dakron segenggam enam ribuan",
 * maupun daftar singkat "benang 3 gulung @15rb, dakron 20rb, 4 jam, jadi 2".
 */
export function parseCostText(text: string): { items: CostItem[]; units: number; hoursPerUnit: number } {
  const items: CostItem[] = [];
  let units = 1;
  let totalHours = 0;
  const norm = normalizeNumbers(text);

  // jumlah hasil & lama kerja dibaca dari seluruh teks
  const hasil = norm.match(/\b(?:jadi(?:nya)?|hasil(?:nya)?|menghasilkan|dapat|dapet)\s+(?:[a-z]+\s+){0,3}?(\d+)\s*(?!jam|menit|rb|ribu|k\b)/i) || norm.match(/\bbikin\s+(\d+)\b/i);
  if (hasil) units = Math.max(1, Number(hasil[1]));

  // potong menjadi klausa: kalimat, lalu koma; klausa tanpa harga digabung ke klausa berikutnya
  const sentences = norm.split(/[.!?;\n]+(?=\s|$)|\s+(?:ditambah|terus|lalu|plus)\s+(?=\S)/i);
  const clauses: string[] = [];
  for (const sent of sentences) {
    let carry = "";
    for (const piece of sent.split(/,|\s+dan\s+/)) {
      const p = (carry ? carry + " " : "") + piece.trim();
      const money = [...p.replace(QTY_RE, " ").matchAll(MONEY_RE)].some((m) => parseMoney(m[1], m[2]) >= 100 || !!m[2]);
      if (money) {
        clauses.push(p);
        carry = "";
      } else carry = p;
    }
    if (carry) clauses.push(carry);
  }
  // kata kerja "ditambah/terus" ikut terpotong: kembalikan supaya nama bahan tetap terbaca
  for (const raw of clauses) {
    const c = raw.trim();
    if (!c) continue;
    const jam = c.match(/(\d+(?:[.,]\d+)?)\s*jam/i);
    const menit = c.match(/(\d+)\s*menit/i);
    const noTime = c.replace(/(\d+(?:[.,]\d+)?)\s*(jam|menit)/gi, " ").replace(/\b(?:jadi(?:nya)?|hasil(?:nya)?|bikin|dapat|dapet)\b.*$/i, " ");
    const qm = noTime.match(QTY_RE);
    const monies = [...noTime.replace(qm?.[0] ?? "\u0000", " ").matchAll(MONEY_RE)]
      .map((m) => ({ v: parseMoney(m[1], m[2]), raw: m[0] }))
      .filter((m) => m.v >= 100);
    if (!monies.length) {
      if (jam) totalHours += Number(jam[1].replace(",", "."));
      if (menit) totalHours += Number(menit[1]) / 60;
      continue;
    }
    if (jam && !/beli|pakai|harga|rp/i.test(c)) {
      totalHours += Number(jam[1].replace(",", "."));
      continue;
    }
    const per = noTime.match(PER_RE);
    let qty = qm ? Number(qm[1].replace(",", ".")) : 1;
    let unit = qm ? qm[2].toLowerCase() : per?.[1]?.toLowerCase() || "pcs";
    if (unit === "warna" && per?.[1] && per[1].toLowerCase() !== "warna") unit = per[1].toLowerCase(); // "4 warna, per lembar" -> 4 lembar
    if (unit === "kilo") unit = "kg";
    const price = monies[monies.length - 1].v;
    const total = per && qty > 0 ? price * qty : price;
    if (!Number.isFinite(qty) || qty <= 0) qty = 1;
    const name = materialName(noTime.replace(monies[monies.length - 1].raw, " "), qm?.[0] ?? null) || "Bahan";
    items.push({ name, qty, unit, price: Math.round(total) });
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
