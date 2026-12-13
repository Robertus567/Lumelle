import {
  LayoutDashboard,
  ClipboardList,
  Shapes,
  Scale,
  Archive,
  Wallet,
  Globe,
  ListChecks,
  Settings,
  KeyRound,
  type LucideIcon,
} from "lucide-react";
import { can, type Access, type Perm } from "@/lib/perms";

export type StationKey =
  | "ringkasan"
  | "pesanan"
  | "produk"
  | "harga"
  | "persediaan"
  | "keuangan"
  | "website"
  | "tugas"
  | "pengguna"
  | "pengaturan";

export type NavItem = {
  key: StationKey;
  href: string;
  label: string;
  object: string; // nama benda di ruangan 3D
  what: string; // satu kalimat: fitur ini untuk apa
  icon: LucideIcon;
  group: "Toko" | "Jual" | "Tim" | "Akun";
  /** Akses minimal supaya fitur muncul. null = semua orang, "owner" = khusus pemilik. */
  entry: Perm[] | null | "owner";
  accent: string; // warna aksen fitur
};

export const NAV: NavItem[] = [
  { key: "ringkasan", href: "/studio", label: "Ringkasan", object: "Kalender dinding", what: "Lihat keadaan toko hari ini dalam satu layar: pesanan, tugas, stok, dan uang.", icon: LayoutDashboard, group: "Toko", entry: null, accent: "#8A2B5C" },
  { key: "pesanan", href: "/studio/pesanan", label: "Pesanan", object: "Papan gabus", what: "Catat semua pesanan, pantau tenggat, dan pindahkan tahapnya dari baru sampai selesai.", icon: ClipboardList, group: "Toko", entry: ["pesanan.lihat"], accent: "#D9534F" },
  { key: "produk", href: "/studio/produk", label: "Produk", object: "Rak karya", what: "Simpan katalog karya. Unggah satu foto, AI bantu menulis nama dan deskripsinya.", icon: Shapes, group: "Toko", entry: ["produk.lihat"], accent: "#E46F8E" },
  { key: "harga", href: "/studio/harga", label: "Harga Adil", object: "Meja hitung", what: "Hitung harga jual yang tidak rugi: bahan, waktu pengerjaan, dan untung semuanya ikut dihitung.", icon: Scale, group: "Toko", entry: ["harga.pakai"], accent: "#E09A2D" },
  { key: "persediaan", href: "/studio/persediaan", label: "Persediaan", object: "Lemari bahan & alat", what: "Catat stok bahan baku, kemasan, aksesori, dan alat. Lumelle memberi tanda saat hampir habis.", icon: Archive, group: "Toko", entry: ["persediaan.lihat"], accent: "#2E8A7E" },
  { key: "keuangan", href: "/studio/keuangan", label: "Keuangan", object: "Celengan & kasir", what: "Lihat uang masuk dan keluar per hari, minggu, bulan, atau rentang tanggal pilihanmu.", icon: Wallet, group: "Toko", entry: ["keuangan.lihat"], accent: "#3C7D4E" },
  { key: "website", href: "/studio/website", label: "Website Toko", object: "Komputer etalase", what: "Buat dan terbitkan website toko sendiri lewat editor seret-lepas, tanpa koding.", icon: Globe, group: "Jual", entry: ["website.ubah"], accent: "#3E63B8" },
  { key: "tugas", href: "/studio/tugas", label: "Tim & Tugas", object: "Meja kerja tim", what: "Bagi pesanan ke anggota tim, pantau tenggat, dan tandai tugas yang sudah selesai.", icon: ListChecks, group: "Tim", entry: ["tugas.daftar", "tugas.atur"], accent: "#6A4FB0" },
  { key: "pengguna", href: "/studio/pengguna", label: "Kelola Pengguna", object: "Loker tim", what: "Buat akun karyawan dan atur fitur apa saja yang boleh mereka buka.", icon: KeyRound, group: "Tim", entry: "owner", accent: "#B5653A" },
  { key: "pengaturan", href: "/studio/pengaturan", label: "Pengaturan", object: "Kursi santai", what: "Ubah profil toko, jam kerja, kata sandi, dan ukuran huruf.", icon: Settings, group: "Akun", entry: null, accent: "#5B5870" },
];

export const GROUPS = ["Toko", "Jual", "Tim", "Akun"] as const;

export function canEnter(item: NavItem, a: Access) {
  if (item.entry === null) return true;
  if (item.entry === "owner") return a.role === "owner";
  return item.entry.some((p) => can(a, p));
}

export function stationFromPath(path: string): StationKey {
  const seg = path.split("/")[2] as StationKey | undefined;
  return NAV.find((n) => n.key === seg)?.key ?? "ringkasan";
}

export const navOf = (k: StationKey) => NAV.find((n) => n.key === k)!;
