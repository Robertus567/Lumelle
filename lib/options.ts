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
