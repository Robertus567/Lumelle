/**
 * Hak akses per fitur. Dipakai di server (penjaga aksi) dan di klien (menyembunyikan menu/tombol).
 * Pemilik workspace selalu punya semua akses. Karyawan hanya punya yang dicentang pemilik.
 */

export type Perm =
  | "pesanan.lihat"
  | "pesanan.kelola"
  | "pesanan.hapus"
  | "pesanan.bayar"
  | "produk.lihat"
  | "produk.kelola"
  | "produk.hapus"
  | "produk.modal"
  | "harga.pakai"
  | "harga.terapkan"
  | "persediaan.lihat"
  | "persediaan.pakai"
  | "persediaan.kelola"
  | "persediaan.kulakan"
  | "keuangan.lihat"
  | "keuangan.catat"
  | "website.ubah"
  | "website.terbit"
  | "tugas.daftar"
  | "tugas.atur"
  | "pengaturan.toko";

export type PermDef = { key: Perm; label: string; hint?: string; needs?: Perm };

export type FeatureDef = { key: string; label: string; desc: string; perms: PermDef[] };

export const FEATURE_PERMS: FeatureDef[] = [
  {
    key: "pesanan",
    label: "Pesanan",
    desc: "Daftar pesanan dari website, chat, dan catatan manual.",
    perms: [
      { key: "pesanan.lihat", label: "Melihat daftar pesanan" },
      { key: "pesanan.kelola", label: "Menambah, mengubah, dan memindah tahap pesanan", needs: "pesanan.lihat" },
      { key: "pesanan.bayar", label: "Melihat harga pesanan dan menandai lunas", hint: "Tanda lunas otomatis tercatat di Keuangan", needs: "pesanan.lihat" },
      { key: "pesanan.hapus", label: "Menghapus pesanan", needs: "pesanan.kelola" },
    ],
  },
  {
    key: "produk",
    label: "Produk",
    desc: "Katalog karya yang tampil di website toko.",
    perms: [
      { key: "produk.lihat", label: "Melihat katalog produk" },
      { key: "produk.kelola", label: "Menambah dan mengubah produk (termasuk isi otomatis AI)", needs: "produk.lihat" },
      { key: "produk.hapus", label: "Menghapus produk", needs: "produk.kelola" },
      { key: "produk.modal", label: "Melihat harga pokok (modal) produk", needs: "produk.lihat" },
    ],
  },
  {
    key: "harga",
    label: "Harga Adil",
    desc: "Kalkulator harga jual dari bahan, waktu kerja, dan untung.",
    perms: [
      { key: "harga.pakai", label: "Memakai kalkulator Harga Adil" },
      { key: "harga.terapkan", label: "Menyimpan hasil hitungan ke produk", needs: "harga.pakai" },
    ],
  },
  {
    key: "persediaan",
    label: "Persediaan",
    desc: "Stok bahan dan alat kerja.",
    perms: [
      { key: "persediaan.lihat", label: "Melihat stok bahan dan alat" },
      { key: "persediaan.pakai", label: "Mengurangi atau menambah jumlah stok", hint: "Misal setelah memakai 2 meter kain", needs: "persediaan.lihat" },
      { key: "persediaan.kelola", label: "Menambah, mengubah, dan menghapus barang", needs: "persediaan.lihat" },
      { key: "persediaan.kulakan", label: "Mencatat kulakan (otomatis jadi pengeluaran)", needs: "persediaan.lihat" },
    ],
  },
  {
    key: "keuangan",
    label: "Keuangan",
    desc: "Uang masuk dan keluar beserta grafiknya.",
    perms: [
      { key: "keuangan.lihat", label: "Melihat laporan uang masuk dan keluar" },
      { key: "keuangan.catat", label: "Mencatat dan menghapus transaksi", needs: "keuangan.lihat" },
    ],
  },
  {
    key: "website",
    label: "Website Toko",
    desc: "Halaman toko online milikmu.",
    perms: [
      { key: "website.ubah", label: "Mengubah tampilan website di editor" },
      { key: "website.terbit", label: "Menerbitkan, menyembunyikan, dan mengganti alamat website", needs: "website.ubah" },
    ],
  },
  {
    key: "tugas",
    label: "Tim & Tugas",
    desc: "Pembagian pesanan untuk dikerjakan tim.",
    perms: [
      { key: "tugas.daftar", label: "Melihat tugas sendiri dan menandai selesai" },
      { key: "tugas.atur", label: "Membagi tugas ke tim dan melihat riwayat kerja semua orang", hint: "Seperti wakil pemilik" },
    ],
  },
  {
    key: "pengaturan",
    label: "Pengaturan",
    desc: "Profil toko dan jam kerja.",
    perms: [{ key: "pengaturan.toko", label: "Mengubah profil toko, kontak, dan jam kerja" }],
  },
];

export const ALL_PERMS: Perm[] = FEATURE_PERMS.flatMap((f) => f.perms.map((p) => p.key));

export const DEFAULT_STAFF_PERMS: Perm[] = [
  "pesanan.lihat",
  "produk.lihat",
  "persediaan.lihat",
  "persediaan.pakai",
  "tugas.daftar",
];

/** Bersihkan & lengkapi ketergantungan (mis. "kelola" otomatis butuh "lihat"). */
export function normalizePerms(raw: unknown): Perm[] {
  // data lama bisa tersimpan sebagai teks JSON
  let input = raw;
  for (let i = 0; i < 3 && typeof input === "string"; i++) {
    try {
      input = JSON.parse(input);
    } catch {
      break;
    }
  }
  const set = new Set<Perm>();
  if (Array.isArray(input)) for (const p of input) if (ALL_PERMS.includes(p as Perm)) set.add(p as Perm);
  const defs = FEATURE_PERMS.flatMap((f) => f.perms);
  let changed = true;
  while (changed) {
    changed = false;
    for (const d of defs) {
      if (set.has(d.key) && d.needs && !set.has(d.needs)) {
        set.add(d.needs);
        changed = true;
      }
    }
  }
  return ALL_PERMS.filter((p) => set.has(p));
}

export type Role = "owner" | "staff";

export type Access = { role: Role; perms: Perm[] };

export function can(a: Access, p: Perm) {
  return a.role === "owner" || a.perms.includes(p);
}
