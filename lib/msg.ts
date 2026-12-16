/**
 * Terjemahan pesan tetap dari server (validasi zod di tingkat modul, akses ditolak, AI)
 * yang tidak bisa memakai t() langsung karena dibuat di luar fungsi.
 */
import type { Lang } from "./i18n";

const EN: Record<string, string> = {
  "Batas aman harus angka": "Safe level must be a number",
  "Deskripsi maksimal 600 huruf": "Description can be at most 600 characters",
  "Format email belum benar": "The email format isn't valid",
  "Harga bahan harus angka": "Material price must be a number",
  "Harga jual harus angka": "Selling price must be a number",
  "Harga tidak boleh minus": "Price can't be negative",
  "Isi nomor WhatsApp atau akun Instagram": "Enter a WhatsApp number or Instagram account",
  "Jumlah bahan harus angka": "Material amount must be a number",
  "Jumlah harus angka": "Quantity must be a number",
  "Jumlah harus bilangan bulat": "Quantity must be a whole number",
  "Jumlah maksimal 1000": "Quantity can be at most 1000",
  "Jumlah minimal 1": "Quantity must be at least 1",
  "Jumlah stok bahan harus angka": "Material stock must be a number",
  "Jumlah tiap bahan harus lebih dari 0": "Each material amount must be more than 0",
  "Kata sandi minimal 8 karakter": "Password must be at least 8 characters",
  "Nama bahan baru minimal 2 huruf": "New material name must be at least 2 characters",
  "Nama barang pesanan wajib diisi": "Order item name is required",
  "Nama minimal 2 huruf": "Name must be at least 2 characters",
  "Nama pemesan wajib diisi": "Customer name is required",
  "Nama produk maksimal 80 huruf": "Product name can be at most 80 characters",
  "Nama produk minimal 2 huruf": "Product name must be at least 2 characters",
  "Nama toko minimal 3 huruf": "Shop name must be at least 3 characters",
  "Pilih satuan bahan baru": "Choose a unit for the new material",
  "Stok bahan tidak boleh minus": "Material stock can't be negative",
  "Stok tidak boleh minus": "Stock can't be negative",
  "Kamu belum punya akses untuk ini. Minta pemilik toko membukanya di Kelola Pengguna.":
    "You don't have access to this yet. Ask the shop owner to open it in Manage Users.",
  "Kunci AI belum dipasang. Memakai Mode Hemat.": "The AI key isn't set up. Using Saver Mode.",
  "Kuota AI gratis sedang penuh. Memakai Mode Hemat dulu.": "The free AI quota is full right now. Using Saver Mode for now.",
  "AI sedang tidak bisa dihubungi. Memakai Mode Hemat dulu.": "AI can't be reached right now. Using Saver Mode for now.",
  "Jawaban AI tidak terbaca": "The AI answer couldn't be read",
};

const PATTERNS: [RegExp, string][] = [[/^Jatah AI hari ini \((\d+)x\) sudah terpakai\. Coba lagi besok\.$/, "Today's AI quota ($1x) has been used. Try again tomorrow."]];

/** Terjemahkan pesan tetap; pesan yang tidak dikenal dikembalikan apa adanya. */
export function trMsg(s: string, lang: Lang): string {
  if (lang !== "en" || !s) return s;
  if (EN[s]) return EN[s];
  for (const [re, rep] of PATTERNS) if (re.test(s)) return s.replace(re, rep);
  return s;
}
