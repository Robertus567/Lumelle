/** Pilihan bawaan + pilihan buatan pengguna (disimpan per toko di tabel shop_options). */

export type OptionKind = "kategori" | "satuan";

export const DEFAULT_CATEGORIES = ["boneka", "tas", "dompet", "gantungan", "topi", "syal", "tatakan", "bunga", "aksesori", "pakaian", "lainnya"];

export const DEFAULT_UNITS = ["gulung", "gram", "kg", "pcs", "pasang", "meter", "lembar", "set", "botol", "buah"];

export const INCOME_CATEGORIES = ["Penjualan", "Uang muka (DP)", "Titip jual", "Bazar", "Lainnya"];
export const EXPENSE_CATEGORIES = ["Bahan & alat", "Kemasan", "Ongkos kirim", "Gaji & upah", "Iklan & promosi", "Listrik & internet", "Lainnya"];

/** Huruf kecil, spasi rapi, tanpa simbol aneh. */
export function cleanOption(v: string) {
  return String(v ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9 &()\-/.]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30);
}

export const titleCase = (s: string) => s.replace(/(^|\s)\S/g, (c) => c.toUpperCase());

/** Gabungkan bawaan + buatan sendiri + yang sudah terpakai, tanpa dobel. */
export function mergeOptions(defaults: string[], custom: string[], used: string[] = []) {
  const seen = new Set<string>();
  const out: { name: string; custom: boolean }[] = [];
  for (const d of defaults) if (!seen.has(d)) (seen.add(d), out.push({ name: d, custom: false }));
  for (const c of [...custom, ...used]) {
    const n = cleanOption(c);
    if (n && !seen.has(n)) (seen.add(n), out.push({ name: n, custom: true }));
  }
  return out;
}

/** Terjemahan pilihan bawaan untuk tampilan bahasa Inggris (pilihan buatan sendiri tetap seperti diketik). */
const OPTION_EN: Record<string, string> = {
  semua: "all", boneka: "dolls", tas: "bags", dompet: "wallets", gantungan: "keychains", topi: "hats", syal: "scarves", tatakan: "coasters", bunga: "flowers",
  aksesori: "accessories", pakaian: "clothing", lainnya: "other", gulung: "skein", gram: "gram", pasang: "pair", meter: "meter", lembar: "sheet", botol: "bottle", buah: "piece",
  bahan: "material", alat: "tool", kemasan: "packaging", "aksesoris": "accessories",
  penjualan: "sales", "uang muka (dp)": "down payment", "titip jual": "consignment", bazar: "bazaar", "bahan & alat": "materials & tools",
  "ongkos kirim": "shipping", "gaji & upah": "salaries & wages", "iklan & promosi": "ads & promotion", "listrik & internet": "electricity & internet",
  pendapatan: "income", pengeluaran: "expense", "kulakan": "restock",
};
export function optLabel(v: string, lang: "id" | "en" = "id") {
  if (lang !== "en") return v;
  const en = OPTION_EN[String(v ?? "").toLowerCase()];
  if (!en) return v;
  return /^[A-Z]/.test(v) ? en.charAt(0).toUpperCase() + en.slice(1) : en;
}
