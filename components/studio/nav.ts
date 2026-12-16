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
export const GROUP_EN: Record<(typeof GROUPS)[number], string> = { Toko: "Shop", Jual: "Sell", Tim: "Team", Akun: "Account" };
export const groupLabel = (g: (typeof GROUPS)[number], lang: "id" | "en") => (lang === "en" ? GROUP_EN[g] : g);

const NAV_EN: Record<StationKey, { label: string; object: string; what: string }> = {
  ringkasan: { label: "Overview", object: "Wall calendar", what: "See your shop's day on one screen: orders, tasks, stock, and money." },
  pesanan: { label: "Orders", object: "Cork board", what: "Record every order, watch deadlines, and move it from new to done." },
  produk: { label: "Products", object: "Craft shelf", what: "Keep your product catalogue. Upload one photo and AI helps write the name and description." },
  harga: { label: "Fair Price", object: "Calculation desk", what: "Work out a selling price that doesn't lose money: materials, work time, and profit all counted." },
  persediaan: { label: "Inventory", object: "Materials & tools cupboard", what: "Track stock of materials, packaging, accessories, and tools. Lumelle warns you when it runs low." },
  keuangan: { label: "Finance", object: "Piggy bank & till", what: "See money in and out per day, week, month, or a date range you choose." },
  website: { label: "Shop Website", object: "Display computer", what: "Build and publish your own shop website with a drag-and-drop editor, no coding." },
  tugas: { label: "Team & Tasks", object: "Team desk", what: "Assign orders to team members, watch deadlines, and mark tasks as done." },
  pengguna: { label: "Manage Users", object: "Team lockers", what: "Create staff accounts and choose which features they can open." },
  pengaturan: { label: "Settings", object: "Lounge chair", what: "Change the shop profile, working hours, password, and text size." },
};

/** Daftar menu dalam bahasa yang dipilih. */
export function navList(lang: "id" | "en"): NavItem[] {
  return lang === "en" ? NAV.map((n) => ({ ...n, ...NAV_EN[n.key] })) : NAV;
}

export function canEnter(item: NavItem, a: Access) {
  if (item.entry === null) return true;
  if (item.entry === "owner") return a.role === "owner";
  return item.entry.some((p) => can(a, p));
}

export function stationFromPath(path: string): StationKey {
  const seg = path.split("/")[2] as StationKey | undefined;
  return NAV.find((n) => n.key === seg)?.key ?? "ringkasan";
}

export const navOf = (k: StationKey, lang: "id" | "en" = "id") => navList(lang).find((n) => n.key === k)!;
