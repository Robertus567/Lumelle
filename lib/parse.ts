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
  "skeins|skein|rolls|bottles|bottle|sheets|sheet|pairs|pair|pieces|piece|packs|bags|bag|boxes|box|tubes|jars|jar|cups|cup|grams|meters|metres|gulung|roll|gram|gr|g|kg|kilo|ons|meter|m|yard|cm2|pcs|buah|lembar|helai|pasang|biji|butir|bks|bungkus|pack|pak|set|warna|genggam|botol|kaleng|liter|ml|batang|keping|ikat|lusin|tube|sachet|kotak|kantong|plastik|lusin";
const QTY_RE = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${UNITS})\\b`, "i");
const MONEY_RE = /(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(rb|ribu|k|jt|juta)?\b/gi;
const PER_RE = new RegExp(`\\b(?:per|/)\\s*(${UNITS})(?:nya)?\\b|masing[- ]?masing|@|\\bsatuannya\\b|\\btiap\\b|\\bsetiap\\b`, "i");
const VERB_RE = /\b(?:beli|belinya|membeli|pakai|pake|memakai|menggunakan|pakainya|ditambah|tambah|plus|sama beli|isinya)\b/i;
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

/* ---------- Pembaca biaya bahan ---------- */
const SLANG: [RegExp, string][] = [
  [/rebu/g, "ribu"],
  [/\bceban\b/g, "10000"],
  [/\bnoban\b/g, "20000"],
  [/\bgoceng\b/g, "5000"],
  [/\bseceng\b/g, "1000"],
  [/\bgopek\b/g, "500"],
  [/\bcepek\b/g, "100"],
  [/\blbr\b/g, "lembar"],
  [/\bbtl\b/g, "botol"],
  [/\bbh\b/g, "buah"],
  [/\bmtr\b/g, "meter"],
  [/\bgl\b/g, "gulung"],
  [/\b(?:a|isi)\s+(?=(?:rp\.?\s*)?\d)/g, "@ "],
  [/[×*]/g, " x "],
  [/(\d)\s*x(?=\s*(?:rp\.?\s*)?\d)/g, "$1 x "],
];
const NUM = String.raw`(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)`;
const SUF = String.raw`(rb|ribu|k|jt|juta)?\b`;
const MUL_RE = new RegExp(String.raw`(\d+(?:[.,]\d+)?)\s*(${UNITS})?\s+x\s+(?:rp\.?\s*)?${NUM}\s*${SUF}`, "i");
const TOTAL_RE = new RegExp(String.raw`(?:=|\btotal(?:nya)?\b|\bsemua(?:nya)?\b|\bjadi(?:nya)?\b)\s*:?\s*(?:rp\.?\s*)?${NUM}\s*${SUF}`, "i");
const PER_ANY = new RegExp(String.raw`\b(?:per|/)\s*(${UNITS})(?:nya)?\b|\bper\s*\w+|masing[- ]?masing|@|\bsatuannya\b|\bsatunya\b|\bsebijinya\b|\btiap\b|\bsetiap\b`, "i");
const CONT = new Set(["total", "totalnya", "jadi", "jadinya", "semua", "semuanya", "satunya", "satuannya", "masing", "harga", "harganya", "rp", "seharga", "an", "x", "per", "sekitar", "kira", "an"]);
const NO_UNIT_AFTER = `jam|menit|rb|ribu|k|jt|juta|${UNITS}`;

const mask = (s: string, re: RegExp) => s.replace(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"), (m) => " ".repeat(m.length));
const moneyIn = (s: string) =>
  [...s.matchAll(MONEY_RE)]
    .map((m) => ({ v: parseMoney(m[1], m[2]), raw: m[0], start: m.index ?? 0, end: (m.index ?? 0) + m[0].length, suf: !!m[2] }))
    .filter((m) => m.v > 0 && (m.v >= 100 || m.suf));

/** Potong satu potongan teks yang memuat beberapa harga tanpa pemisah: "dakron 6000 kain flanel 3 lembar 6000". */
function splitAtMoney(piece: string): string[] {
  const masked = mask(mask(piece, QTY_RE), /\d+(?:[.,]\d+)?\s+x\s/i);
  const ms = moneyIn(masked);
  const out: string[] = [];
  let from = 0;
  for (let i = 0; i < ms.length - 1; i++) {
    const gap = piece.slice(ms[i].end, ms[i + 1].start).replace(/\bper\s*[a-z]+|\/\s*[a-z]+/g, " ");
    const words = (gap.match(/[a-z]{2,}/g) ?? []).filter((w) => !CONT.has(w));
    if (words.length) {
      out.push(piece.slice(from, ms[i].end));
      from = ms[i].end;
    }
  }
  out.push(piece.slice(from));
  return out;
}

/** Nama bahan: kata setelah kata kerja terakhir (beli/pakai…), tanpa angka, satuan, dan kata pengisi. */
function nameOf(s: string) {
  let c = s.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, " ");
  c = mask(mask(mask(mask(c, MUL_RE), TOTAL_RE), QTY_RE), PER_ANY);
  let lastVerb = -1;
  for (const m of c.matchAll(new RegExp(VERB_RE.source, "gi"))) lastVerb = (m.index ?? 0) + m[0].length;
  const after = lastVerb >= 0 ? c.slice(lastVerb) : c;
  const words = after.replace(/[()"“”:=+|;\-–]/g, " ").split(/\s+/).filter(Boolean);
  const name: string[] = [];
  for (const w0 of words) {
    const w = w0.replace(/[.,!?]+$/, "");
    if (!w) continue;
    if (/\d/.test(w) || STOP_RE.test(w) || CONT.has(w)) {
      if (name.length) break;
      continue;
    }
    if (!name.length && FILLER_RE.test(w)) continue;
    name.push(w);
    if (name.length >= 4) break;
  }
  while (name.length && FILLER_RE.test(name[name.length - 1])) name.pop();
  return name.length ? cap(name.join(" ")) : "";
}

function itemOf(piece: string, carry: string): CostItem | null {
  const mul = piece.match(MUL_RE);
  const rest0 = mul ? piece.replace(mul[0], " ") : piece;
  const tot = rest0.match(TOTAL_RE);
  const rest = tot ? rest0.replace(tot[0], " ") : rest0;
  const qm = rest.match(QTY_RE) ?? (mul ? null : carry.match(QTY_RE));
  const monies = moneyIn(qm && rest.includes(qm[0]) ? rest.replace(qm[0], " ") : rest);
  if (!mul && !tot && !monies.length) return null;
  const per = rest.match(PER_ANY) ?? (monies.length ? null : null);
  let qty = mul ? Number(mul[1].replace(",", ".")) : qm ? Number(qm[1].replace(",", ".")) : 1;
  if (!Number.isFinite(qty) || qty <= 0) qty = 1;
  let unit = (mul?.[2] || qm?.[2] || per?.[1] || "pcs").toLowerCase();
  if (unit === "warna" && per?.[1] && per[1].toLowerCase() !== "warna") unit = per[1].toLowerCase();
  if (unit === "kilo") unit = "kg";
  let total: number;
  if (tot) total = parseMoney(tot[1], tot[2]);
  else if (mul) total = qty * parseMoney(mul[3], mul[4]);
  else if (per) total = qty * monies[monies.length - 1].v;
  else total = monies[monies.length - 1].v;
  const name = nameOf(piece) || nameOf(carry) || "Bahan";
  return { name, qty: Math.round(qty * 1000) / 1000, unit, price: Math.round(total) };
}

/**
 * Baca cerita bahan & waktu kerja tanpa AI. Mengerti kalimat bebas maupun daftar singkat, mis.
 * "beli kain yelvo 4 lembar satunya tujuh rebu terus dakron enam rebu …",
 * "- kain yelvo 4x 7k = 28k / - flanel 3pcs @2k / waktu: 7j | hasil: 1 pcs",
 * "Modal 1 boneka (kerja 7 jam): kain (4 x 7.000) + dakron 6.000".
 */
/** Kata bahasa Inggris diubah ke kata kunci yang dipahami pembaca ini. */
const EN_SLANG: [RegExp, string][] = [
  [/(\d+(?:[.,]\d+)?)\s*(?:hours?|hrs?)\b/g, "$1 jam"],
  [/(\d+)\s*(?:minutes?|mins?)\b/g, "$1 menit"],
  [/\b(?:makes|yields|produces|result(?:s)?(?: in)?)\s*:?\s*(?:about\s+)?(\d+)/g, "jadi $1"],
  [/\bto make\s+(\d+)/g, "bikin $1"],
  [/\bthousand\b/g, "ribu"],
  [/\bmillion\b/g, "juta"],
  [/\b(?:and|then|plus)\b/g, "dan"],
  [/\beach\b/g, "@"],
  [/\b(?:working|work|labou?r)\b/g, "kerja"],
];

export function parseCostText(text: string): { items: CostItem[]; units: number; hoursPerUnit: number } {
  let t = text.toLowerCase();
  for (const [re, to] of EN_SLANG) t = t.replace(re, to);
  for (const [re, to] of SLANG) t = t.replace(re, to);
  t = normalizeNumbers(t);

  // jumlah hasil
  let units = 1;
  const UNIT_RES = [
    new RegExp(String.raw`\bhasil(?:nya)?\s*[:=]?\s*(?:cuma\s+|hanya\s+|jadi\s+|ada\s+)?(\d+)(?![\d.,])(?!\s*(?:jam|menit|rb|ribu|k|jt|juta)\b)`),
    new RegExp(String.raw`\b(?:jadi(?:nya)?|menghasilkan|dapat|dapet)\s*:?\s*(?:cuma\s+|hanya\s+)?(\d+)(?![\d.,])(?!\s*(?:${NO_UNIT_AFTER})\b)`),
    new RegExp(String.raw`\b(?:bikin|buat|membuat|modal|untuk)\s+(\d+)(?![\d.,])\s+(?!(?:${NO_UNIT_AFTER})\b)[a-z]+`),
  ];
  for (const re of UNIT_RES) {
    const m = t.match(re);
    if (m) {
      units = Math.max(1, Number(m[1]));
      t = t.replace(m[0], " ; ");
      break;
    }
  }
  // lama kerja
  let hours = 0;
  t = t.replace(/(\d+(?:[.,]\d+)?)\s*(?:jam|j)\b/g, (_, n: string) => ((hours += Number(n.replace(",", "."))), " ; "));
  t = t.replace(/(\d+)\s*(?:menit|mnt)\b/g, (_, n: string) => ((hours += Number(n) / 60), " ; "));

  // potong: pemisah keras (baris, +, |, :, akhir kalimat), lalu lunak (koma, dan, terus…), lalu batas harga
  const pieces: string[] = [];
  for (const hard of t.split(/\n|;|\+|\||:(?!\d)|(?<!rp)\.(?=\s|$)|[!?]/)) {
    for (const soft of hard.split(/,(?!\d)|\s(?:dan|sama|terus|trus|lalu|ditambah|tambah|plus|abis itu|habis itu|kemudian)\s/)) {
      for (const p of splitAtMoney(soft)) if (p.trim()) pieces.push(p);
    }
  }
  const items: CostItem[] = [];
  let carry = "";
  for (const p of pieces) {
    const it = itemOf(p, carry);
    if (it) {
      items.push(it);
      carry = "";
    } else carry = `${carry} ${p}`.slice(-200);
  }
  return { items, units, hoursPerUnit: hours ? Math.round((hours / units) * 100) / 100 : 0 };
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
