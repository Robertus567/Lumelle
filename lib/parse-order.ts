/**
 * Pembaca lokal chat pesanan (dipakai tombol "Isi tanpa AI" dan Mode Hemat).
 * Murni kode, tanpa AI. Dirancang untuk chat pembeli yang formatnya liar:
 * - salinan chat WhatsApp (iOS, Android, WhatsApp Web) dan Instagram, termasuk balasan penjual
 * - format daftar ("Nama: ...", "Jml: ...", "- warna : ...")
 * - singkatan (sy, aq, gw, a.n., u/, yg, pcs, bj, ganci)
 * - angka berupa kata (dua, selusin, setengah lusin, 2 kodi, x3, qty 3)
 * - banyak warna dengan jumlah per warna ("1 hitam 2 coklat")
 * - tanggal bebas (tgl 20, 20 Des, 20/12, 2026-12-20, besok, lusa, sabtu depan,
 *   2 minggu lagi, akhir bulan, sebelum natal)
 */
import { isoDate } from "./format";

export type ParsedOrder = {
  customer_name: string;
  title: string;
  quantity: number;
  colors: string;
  due_date: string | null;
  details: string;
};

/* ---------------- kamus ---------------- */

/** [kata di chat, nama produk yang ditampilkan]. Urutan tidak penting: yang dipakai adalah yang paling awal muncul. */
const PRODUCTS: [string, string][] = [
  ["gantungan kunci", "Gantungan kunci"], ["ganci", "Gantungan kunci"], ["keychain", "Gantungan kunci"], ["gantungan tas", "Gantungan tas"],
  ["boneka", "Boneka"], ["amigurumi", "Amigurumi"], ["doll", "Boneka"],
  ["tote bag", "Tote bag"], ["totebag", "Tote bag"], ["sling bag", "Sling bag"], ["slingbag", "Sling bag"], ["tas", "Tas"], ["pouch", "Pouch"],
  ["dompet", "Dompet"], ["topi", "Topi"], ["kupluk", "Kupluk"], ["beanie", "Beanie"], ["bucket hat", "Bucket hat"],
  ["syal", "Syal"], ["scarf", "Syal"], ["bandana", "Bandana"], ["tatakan gelas", "Tatakan gelas"], ["tatakan", "Tatakan"], ["coaster", "Tatakan gelas"],
  ["buket", "Buket"], ["bouquet", "Buket"], ["bunga", "Bunga"], ["kaos kaki", "Kaos kaki"], ["sarung hp", "Sarung HP"], ["phone case", "Sarung HP"],
  ["ikat rambut", "Ikat rambut"], ["scrunchie", "Scrunchie"], ["bros", "Bros"], ["jepit rambut", "Jepit rambut"], ["bando", "Bando"],
  ["cardigan", "Cardigan"], ["sweater", "Sweater"], ["rompi", "Rompi"], ["selimut", "Selimut"], ["taplak", "Taplak"],
  ["tempat pensil", "Tempat pensil"], ["tempat tisu", "Tempat tisu"], ["makrame", "Makrame"], ["macrame", "Makrame"], ["hiasan dinding", "Hiasan dinding"],
  ["lilin aroma", "Lilin aroma"], ["lilin", "Lilin"], ["candle", "Lilin"], ["sabun", "Sabun"], ["gelang", "Gelang"], ["kalung", "Kalung"], ["anting", "Anting"],
  ["cincin", "Cincin"], ["pot", "Pot"], ["mug", "Mug"], ["gerabah", "Gerabah"], ["batik", "Batik"], ["sulam", "Sulaman"], ["hampers", "Hampers"],
  ["souvenir", "Souvenir"], ["suvenir", "Souvenir"],
];

/** Warna, yang lebih panjang dicocokkan lebih dulu ("merah muda" sebelum "merah"). */
const COLORS: [string, string][] = [
  ["merah muda", "merah muda"], ["putih tulang", "broken white"], ["natural", "natural"], ["baby pink", "baby pink"], ["dusty pink", "dusty pink"], ["hot pink", "hot pink"], ["baby blue", "baby blue"],
  ["biru muda", "biru muda"], ["biru tua", "biru tua"], ["biru navy", "navy"], ["hijau sage", "sage"], ["hijau tua", "hijau tua"], ["hijau muda", "hijau muda"],
  ["hijau botol", "hijau botol"], ["abu-abu", "abu-abu"], ["abu abu", "abu-abu"], ["abu2", "abu-abu"], ["broken white", "broken white"], ["off white", "broken white"],
  ["merah", "merah"], ["biru", "biru"], ["hijau", "hijau"], ["kuning", "kuning"], ["putih", "putih"], ["hitam", "hitam"], ["pink", "pink"], ["ungu", "ungu"],
  ["coklat", "coklat"], ["cokelat", "coklat"], ["krem", "krem"], ["cream", "krem"], ["beige", "krem"], ["abu", "abu-abu"], ["oranye", "oranye"], ["orange", "oranye"],
  ["jingga", "oranye"], ["navy", "navy"], ["mint", "mint"], ["salem", "salem"], ["salmon", "salem"], ["maroon", "maroon"], ["marun", "maroon"], ["tosca", "tosca"],
  ["toska", "tosca"], ["sage", "sage"], ["olive", "olive"], ["army", "hijau army"], ["lilac", "lilac"], ["lavender", "lavender"], ["peach", "peach"], ["nude", "nude"],
  ["mustard", "mustard"], ["gold", "emas"], ["emas", "emas"], ["silver", "perak"], ["perak", "perak"], ["magenta", "magenta"], ["fuchsia", "fuchsia"], ["fuschia", "fuchsia"],
  ["terracotta", "terracotta"], ["terakota", "terracotta"], ["rainbow", "pelangi"], ["pelangi", "pelangi"],
  ["red", "merah"], ["blue", "biru"], ["green", "hijau"], ["yellow", "kuning"], ["white", "putih"], ["black", "hitam"], ["purple", "ungu"], ["brown", "coklat"],
  ["grey", "abu-abu"], ["gray", "abu-abu"],
].sort((a, b) => b[0].length - a[0].length) as [string, string][];

const NUM_WORDS: Record<string, number> = {
  satu: 1, sebiji: 1, sebuah: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
  sebelas: 11, "dua belas": 12, "tiga belas": 13, "lima belas": 15, "dua puluh": 20, "tiga puluh": 30, "lima puluh": 50, seratus: 100,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12,
};
const NUM_WORD_RE = Object.keys(NUM_WORDS).sort((a, b) => b.length - a.length).join("|");
const NUM = `(\\d+|${NUM_WORD_RE})`;
const UNIT = "(?:pcs|pc|pieces|biji|bj|buah|bh|unit|set|pasang|psg|item|ekor)";

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6, agu: 7, agt: 7, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, nop: 10, des: 11, dec: 11,
};
const MONTH_RE = "(jan|feb|mar|apr|mei|may|jun|jul|agu|agt|aug|sep|okt|oct|nov|nop|des|dec)[a-z]*";
const DAYS: Record<string, number> = { minggu: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, "jum'at": 5, sabtu: 6 };

/** Kata yang tampak seperti nama tapi bukan. */
const NOT_NAME = new Set([
  "kak", "kakak", "ka", "kk", "sis", "gan", "min", "admin", "mau", "pesan", "pesen", "order", "bisa", "ada", "yang", "yg", "mbak", "mba", "mas", "bu", "pak",
  "instagram", "ig", "shopee", "tokopedia", "tiktok", "whatsapp", "wa", "facebook", "fb", "website", "web", "sini", "sana",
  "halo", "hai", "hi", "hallo", "permisi", "selamat", "pagi", "siang", "sore", "malam", "tanya", "lagi", "juga", "udah", "sudah", "boleh", "you", "anda", "saya",
]);

/** Sapaan di depan nama yang dibuang ("Bu Sri" menjadi "Sri"). */
const HONOR = new Set(["bu", "ibu", "pak", "bapak", "mbak", "mba", "mas", "kak", "kakak", "ka", "sdr", "sdri", "ny", "tn", "dr", "ci", "cik", "ko", "koh", "teh", "aa", "bang", "dek", "mrs", "mr", "ms", "miss"]);

/* ---------------- penolong ---------------- */

const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : NUM_WORDS[s] ?? NaN);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (w: string) => new RegExp(`(?<![a-z0-9])${esc(w)}(?![a-z0-9])`);
const titleCase = (s: string) => s.replace(/\b([a-z])/g, (m) => m.toUpperCase());

function cleanName(raw: string | undefined): string {
  if (!raw) return "";
  let words = raw.trim().replace(/[^A-Za-z' .-]/g, " ").split(/\s+/).filter(Boolean);
  while (words.length && HONOR.has(words[0].toLowerCase().replace(/\.$/, ""))) words = words.slice(1);
  words = words.slice(0, 3);
  // berhenti di kata yang jelas bukan bagian nama
  const out: string[] = [];
  for (const w of words) {
    if (NOT_NAME.has(w.toLowerCase().replace(/\.$/, ""))) break;
    out.push(w.replace(/\.$/, ""));
  }
  const name = out.join(" ").trim();
  if (name.length < 2 || /^\d/.test(name)) return "";
  return name === name.toLowerCase() ? titleCase(name) : name;
}

/** Ambil isi kolom gaya daftar: "Nama : Rina", "- jml: 3", "Warna = hitam". */
function fields(text: string) {
  const f: Record<string, string> = {};
  const keys: [RegExp, string][] = [
    [/^(nama( pemesan| lengkap| pembeli)?|name|pemesan|atas nama|a\.?n\.?)$/, "nama"],
    [/^(produk|pesanan|barang|item|order|jenis|model|varian|product)$/, "produk"],
    [/^(jumlah|jml|qty|quantity|banyak|total pcs|pcs)$/, "jumlah"],
    [/^(warna|color|colour|wrn)$/, "warna"],
    [/^(tanggal|tgl|deadline|dl|tenggat|dibutuhkan|butuh tanggal|untuk tanggal|kapan|due|tanggal ambil|tgl ambil|tanggal kirim|tgl kirim)$/, "tanggal"],
  ];
  for (const line of text.split(/\n/)) {
    const m = line.match(/^\s*(?:[-*•>\d.)]+\s*)?([A-Za-z][A-Za-z .]{0,24}?)\s*[:=]\s*(.+)$/);
    if (!m) continue;
    const key = m[1].trim().toLowerCase();
    for (const [re, name] of keys) if (re.test(key) && !f[name]) f[name] = m[2].trim();
  }
  return f;
}

/* ---------------- bagian chat ---------------- */

type Line = { sender: string; text: string };

/** Pecah salinan chat menjadi baris dengan pengirimnya (WhatsApp iOS/Android/Web). */
function splitChat(text: string): Line[] {
  const patterns = [
    // [16/12/26 14.03.22] Rina: ...   |  [14:03, 16/12/2026] Rina: ...
    /^\s*\[[^\]]{4,30}\]\s*([^:]{1,40}):\s?(.*)$/,
    // 16/12/26, 14.03 - Rina: ...   |  12/16/26, 2:03 PM - Rina: ...
    /^\s*\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s+\d{1,2}[.:]\d{2}(?:[.:]\d{2})?\s*(?:[AaPp][Mm])?\s*-\s*([^:]{1,40}):\s?(.*)$/,
  ];
  return text.split(/\r?\n/).map((raw) => {
    for (const re of patterns) {
      const m = raw.match(re);
      if (m) return { sender: m[1].trim(), text: m[2] };
    }
    return { sender: "", text: raw };
  });
}

const SELLER = /^(you|anda|kamu|saya|me|admin|toko|seller|penjual|cs|owner)$/i;

/* ---------------- tanggal ---------------- */

function dueFrom(s: string, today: Date): Date | null {
  const t = s.toLowerCase();
  const day = (y: number, m: number, d: number) => new Date(y, m, d);
  const plus = (n: number) => day(today.getFullYear(), today.getMonth(), today.getDate() + n);
  const future = (d: Date, bump: (d: Date) => Date) => (d < today ? bump(d) : d);
  let m: RegExpMatchArray | null;

  // ISO 2026-12-20
  if ((m = t.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/))) return day(+m[1], +m[2] - 1, +m[3]);
  // 20 desember 2026 / tgl 20 des / 20des
  if ((m = t.match(new RegExp(`\\b(\\d{1,2})\\s*${MONTH_RE}(?:\\s*(20\\d{2}|\\d{2})\\b)?`)))) {
    const mon = MONTHS[m[2]];
    const dd = +m[1];
    if (m[3]) return day(m[3].length === 2 ? 2000 + +m[3] : +m[3], mon, dd);
    return future(day(today.getFullYear(), mon, dd), (d) => day(d.getFullYear() + 1, mon, dd));
  }
  // des 20 / december 20th
  if ((m = t.match(new RegExp(`\\b${MONTH_RE}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`)))) {
    const mon = MONTHS[m[1]];
    const dd = +m[2];
    return future(day(today.getFullYear(), mon, dd), (d) => day(d.getFullYear() + 1, mon, dd));
  }
  // 20/12, 20-12-2026, 20.12.26 (bukan jam 14.03)
  if ((m = t.match(/(?<![\d.:])(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?(?![\d:])/)) && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31 && (m[0].includes("/") || m[3] || m[0].includes("-"))) {
    if (m[3]) return day(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
    return future(day(today.getFullYear(), +m[2] - 1, +m[1]), (d) => day(d.getFullYear() + 1, d.getMonth(), d.getDate()));
  }
  // tgl 20 / tanggal 20an
  if ((m = t.match(/\b(?:tanggal|tgl|tgal|tg)\.?\s*(\d{1,2})(?!\d)/))) {
    const d = +m[1];
    return future(day(today.getFullYear(), today.getMonth(), d), () => day(today.getFullYear(), today.getMonth() + 1, d));
  }
  // H-3 tidak berarti tanggal; lewati. "3 hari lagi", "dua minggu lagi", "sebulan lagi", "dalam 5 hari"
  if ((m = t.match(new RegExp(`(?:dalam\\s+)?${NUM}\\s*(hari|hr|minggu|mgg|pekan|bulan|bln)\\s*(?:lagi|lg|ke\\s?depan|dari sekarang)?`))) && /lagi|\blg\b|depan|sekarang|dalam/.test(m[0])) {
    const n = num(m[1]);
    if (n > 0) return /^h/.test(m[2]) ? plus(n) : /^(m|p)/.test(m[2]) ? plus(7 * n) : day(today.getFullYear(), today.getMonth() + n, today.getDate());
  }
  if (/\bseminggu lagi\b/.test(t)) return plus(7);
  if (/\bsebulan lagi\b/.test(t)) return day(today.getFullYear(), today.getMonth() + 1, today.getDate());
  // hari: sabtu ini, jumat depan, hari minggu
  if ((m = t.match(/\b(?:hari\s+)?(senin|selasa|rabu|kamis|jum'?at|sabtu|minggu)\s*(ini|depan|besok)?\b/)) && (m[1] !== "minggu" || /hari\s+minggu|minggu\s+(ini|besok)/.test(m[0]))) {
    const target = DAYS[m[1].replace("'", "")] ?? DAYS[m[1]];
    let diff = (target - today.getDay() + 7) % 7;
    if (diff === 0) diff = 7;
    if (m[2] === "depan" && diff < 7) diff += 7;
    return plus(diff);
  }
  if (/\b(minggu depan|pekan depan|next week)\b/.test(t)) return plus(7);
  if (/\b(bulan depan|next month)\b/.test(t)) return day(today.getFullYear(), today.getMonth() + 1, today.getDate());
  if (/\b(weekend|akhir pekan|akhir minggu)\b/.test(t)) return plus(((6 - today.getDay() + 7) % 7) || 7);
  if (/\bakhir bulan\b/.test(t)) return day(today.getFullYear(), today.getMonth() + 1, 0);
  if (/\bawal bulan\b/.test(t)) return day(today.getFullYear(), today.getMonth() + 1, 1);
  if (/\b(natal|christmas|xmas)\b/.test(t)) return future(day(today.getFullYear(), 11, 25), (d) => day(d.getFullYear() + 1, 11, 25));
  if (/\b(tahun baru|new year|taun baru)\b/.test(t)) return day(today.getFullYear() + 1, 0, 1);
  if (/\bvalentine/.test(t)) return future(day(today.getFullYear(), 1, 14), (d) => day(d.getFullYear() + 1, 1, 14));
  if (/\b(hari ini|today|hr ini)\b/.test(t)) return today;
  if (/\b(lusa)\b/.test(t)) return plus(2);
  if (/\b(besok|besuk|bsk|tomorrow)\b/.test(t)) return plus(1);
  return null;
}

/* ---------------- utama ---------------- */

export function parseOrderText(text: string, now: Date = new Date()): ParsedOrder {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const chat = splitChat(text.replace(/‎|‏/g, ""));
  const buyerSender = chat.find((l) => l.sender && !SELLER.test(l.sender))?.sender ?? "";
  // Hanya pesan pembeli yang dibaca (balasan penjual dilewati), kecuali chat tidak punya pengirim.
  const buyerLines = chat.filter((l) => !l.sender || !SELLER.test(l.sender)).map((l) => l.text);
  const body = buyerLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const lower = body.toLowerCase().replace(/[’`]/g, "'");
  const f = fields(body);

  /* nama */
  const NAME_CAP = "([A-Z][a-zA-Z']+(?:\\s+[A-Z][a-zA-Z']+){0,2})";
  // Chat yang ditulis huruf kapital semua dibaca sebagai huruf biasa supaya nama tetap ketemu.
  const letters = body.replace(/[^A-Za-z]/g, "");
  const shouting = letters.length > 8 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.7;
  const nb = shouting ? titleCase(lower) : body;
  const nameM =
    nb.match(new RegExp(`(?:[Aa]tas [Nn]ama|(?<![a-z])[Aa]\\.\\s?[Nn]\\.?|(?<![a-z])[Aa][Nn]\\.)\\s*:?\\s*([A-Za-z][a-zA-Z']+(?:\\s+[A-Z][a-zA-Z']+){0,2})`)) ||
    nb.match(new RegExp(`(?:[Nn]ama\\s*(?:saya|aku|sy|aq|ku)?\\s*:?|[Nn]amaku|[Mm]y name is|I'?m|(?<![a-z])(?:[Ss]aya|[Aa]ku|[Ss]y|[Aa]q|[Gg]ue|[Gg]w|[Ii]ni)(?:\\s+(?:dengan|dgn|kak|ka|mbak|mba|mas|bu|pak))?)\\s+${NAME_CAP}`)) ||
    nb.match(new RegExp(`(?<![a-z])[Dd]ari\\s+(?:[Kk]ak\\s+)?${NAME_CAP}`)) ||
    nb.match(new RegExp(`(?:[Bb]u|[Pp]ak|[Mm]bak|[Mm]as|[Ii]bu|[Bb]apak)\\s+${NAME_CAP}\\b`)) ||
    nb.match(new RegExp(`(?:^|\\n)\\s*(?:-\\s*)?${NAME_CAP}\\s*(?:\\n|$)`)) ||
    nb.match(new RegExp(`(?:[-~]|[Ss]alam,?|[Tt]hanks,?|[Tt]erima kasih,?|[Mm]akasih,?|[Tt]td\\.?)\\s*${NAME_CAP}\\s*[.!]?\\s*$`));
  // username Instagram di baris pertama: "rina.wulandari" menjadi "Rina Wulandari"
  const userM = body.match(/^\s*@?([a-z][a-z]*\d*(?:[._][a-z]+\d*)+)\s*(?:\n|$)/);
  const fromUser = userM ? titleCase(userM[1].replace(/\d+/g, "").replace(/[._]+/g, " ").trim()) : "";
  let customer = cleanName(f.nama) || cleanName(nameM?.[1]) || cleanName(fromUser) || cleanName(buyerSender);
  if (/^(Me|You|Anda)$/i.test(customer)) customer = "";

  /* produk */
  const prodSource = (f.produk ? f.produk.toLowerCase() + "\n" : "") + lower;
  let product: { word: string; label: string; at: number } | null = null;
  for (const [w, label] of PRODUCTS) {
    const m = wordRe(w).exec(prodSource);
    if (m && (!product || m.index < product.at || (m.index === product.at && w.length > product.word.length))) product = { word: w, label, at: m.index };
  }

  /* warna (dari kolom warna dulu, lalu seluruh chat), tanpa dobel */
  const colorSource = f.warna ? f.warna.toLowerCase() : lower;
  const found: { label: string; at: number }[] = [];
  let rest = ` ${colorSource} `;
  for (const [w, label] of COLORS) {
    const re = new RegExp(`(?<![a-z])${esc(w)}(?![a-z])`, "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(rest))) found.push({ label, at: m.index });
    rest = rest.replace(re, (x) => " ".repeat(x.length));
  }
  const colors: string[] = [];
  for (const c of found.sort((a, b) => a.at - b.at)) if (!colors.includes(c.label)) colors.push(c.label);

  /* jumlah */
  let quantity = NaN;
  const q = (s: string | undefined) => (s ? num(s) : NaN);
  const src = lower;
  const NOT_QTY_AFTER = `(?![\\d/:]|[.,]\\d)(?!\\s*(?:x\\s*\\d|\\*\\s*\\d|hari|hr|minggu|mgg|pekan|bulan|bln|jam|menit|tahun|thn|th\\b|cm|mm|meter|m\\b|inch|rb|ribu|k\\b|jt|juta|%|an\\b|${MONTH_RE}))`;
  const NOT_QTY_BEFORE = `(?<![a-z\\d/.:,x*-])(?<!(?:ukuran|uk|size|tgl\\.?|tanggal|tgal|jam|harga|rp\\.?|no\\.?|nomor|tahun|umur|usia|lebar|panjang|tinggi|diameter|ongkir|dp)\\s{0,2})`;
  const pick = (...cands: (number | undefined)[]) => cands.find((v) => v !== undefined && Number.isFinite(v) && v > 0);
  // kolom jumlah
  if (f.jumlah) {
    const fm = f.jumlah.toLowerCase().match(new RegExp(NUM));
    const mul = /lusin|dozen/.test(f.jumlah.toLowerCase()) ? 12 : /kodi/.test(f.jumlah.toLowerCase()) ? 20 : 1;
    if (fm) quantity = q(fm[1]) * mul;
  }
  if (!Number.isFinite(quantity)) {
    const pairs = [...src.matchAll(new RegExp(`(?<![\\d/.:-])(\\d+)\\s*(?:${UNIT}\\s*)?(?:warna\\s+|yg\\s+|yang\\s+)?(${COLORS.map((c) => esc(c[0])).join("|")})(?![a-z])`, "g"))];
    const setengahLusin = /setengah\s+lusin|1\/2\s*lusin|½\s*lusin/.test(src) ? 6 : undefined;
    const lusin = src.match(new RegExp(`${NUM}\\s*lusin`));
    const kodi = src.match(new RegExp(`${NUM}\\s*kodi`));
    const unit = src.match(new RegExp(`${NOT_QTY_BEFORE}${NUM}\\s*${UNIT}(?![a-z])`));
    const xForm = src.match(/(?:\bx\s?(\d+)\b|\b(\d+)\s?x\b(?!\s*\d))/);
    const label = src.match(new RegExp(`\\b(?:qty|jml|jumlah|jumlahnya|sebanyak|banyaknya|total)\\s*:?\\s*${NUM}`));
    const before = product ? src.match(new RegExp(`${NOT_QTY_BEFORE}${NUM}\\s*(?:${UNIT}\\s*)?(?:[a-z]+\\s+){0,2}?(?:${esc(product.word)})`)) : null;
    const afterTail = product ? src.slice(src.search(wordRe(product.word))) : "";
    const after = product
      ? afterTail.match(new RegExp(`^${esc(product.word)}(?:\\s+(?!hari|minggu|bulan|tgl|tanggal|ukuran|uk|size|harga|jam)[a-z']+){0,4}?\\s*:?\\s+${NUM}${NOT_QTY_AFTER}`))
      : null;
    // angka pertama setelah nama produk yang bukan ukuran, harga, jam, atau tanggal ("aku ambil 3", "dua aja kak")
    const later = product ? afterTail.slice(product.word.length).match(new RegExp(`${NOT_QTY_BEFORE}${NUM}${NOT_QTY_AFTER}`)) : null;
    const sumPairs = pairs.length >= 2 ? pairs.reduce((s, m) => s + Number(m[1]), 0) : undefined;
    quantity =
      pick(
        label ? q(label[1]) : undefined,
        setengahLusin,
        lusin ? q(lusin[1]) * 12 : /\bselusin\b/.test(src) ? 12 : undefined,
        kodi ? q(kodi[1]) * 20 : /\bsekodi\b/.test(src) ? 20 : undefined,
        unit ? q(unit[1]) : undefined,
        sumPairs,
        before ? q(before[1]) : undefined,
        after ? q(after[1]) : undefined,
        xForm ? Number(xForm[1] ?? xForm[2]) : undefined,
        later ? q(later[1]) : undefined,
      ) ?? NaN;
  }
  quantity = Number.isFinite(quantity) ? Math.max(1, Math.min(9999, Math.round(quantity))) : 1;

  /* tenggat: kolom tanggal dulu, lalu seluruh chat */
  const due = (f.tanggal && dueFrom(f.tanggal, today)) || dueFrom(lower, today);

  /* beberapa produk sekaligus: "2 boneka + 3 ganci", "1. Boneka - 2 / 2. Gantungan kunci - 10" */
  const multi = new Map<string, { n: number; at: number }>();
  const taken: [number, number][] = [];
  for (const [w, lbl] of [...PRODUCTS].sort((x, y) => y[0].length - x[0].length)) {
    const re = new RegExp(
      `(?<![a-z\\d/.:,-])${NUM}\\s*(?:${UNIT}\\s*)?(?:[a-z]+\\s+){0,1}?${esc(w)}(?![a-z])|(?<![a-z])${esc(w)}(?:\\s+[a-z]+){0,2}?\\s*[-:=x]\\s*${NUM}(?![\\d/:a-z]|[.,]\\d)`,
      "g",
    );
    for (const m of lower.matchAll(re)) {
      const at = (m.index ?? 0) + m[0].indexOf(w);
      if (taken.some(([s0, e0]) => at < e0 && at + w.length > s0)) continue;
      taken.push([at, at + w.length]);
      const n = num(m[1] ?? m[2]);
      if (n > 0 && !multi.has(lbl)) multi.set(lbl, { n, at });
    }
  }
  const multiLabels = [...multi.keys()].sort((a2, b2) => multi.get(a2)!.at - multi.get(b2)!.at);
  if (multiLabels.length >= 2 && !f.jumlah) quantity = Math.min(9999, multiLabels.reduce((s2, k) => s2 + multi.get(k)!.n, 0));

  const label = multiLabels.length >= 2 && !f.jumlah ? multiLabels.slice(0, 3).join(" + ") : product?.label ?? (f.produk ? f.produk.split(/[,(]/)[0].trim().slice(0, 40) : "");
  const title = label ? label.charAt(0).toUpperCase() + label.slice(1) + (colors.length ? ` ${colors.slice(0, 3).join(" & ")}` : "") : "Pesanan custom";
  return {
    customer_name: customer,
    title,
    quantity,
    colors: colors.join(", "),
    due_date: due ? isoDate(due) : null,
    details: body.slice(0, 600),
  };
}
