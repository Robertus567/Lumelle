import {
  LayoutDashboard,
  ClipboardList,
  Shapes,
  Scale,
  PackageOpen,
  Wallet,
  Globe,
  Users,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type StationKey =
  | "ringkasan"
  | "pesanan"
  | "produk"
  | "harga"
  | "gudang"
  | "keuangan"
  | "website"
  | "kolektif"
  | "pengaturan";

export type NavItem = {
  key: StationKey;
  href: string;
  label: string;
  hint: string; // nama benda di ruangan 3D
  icon: LucideIcon;
  group: "Kelola" | "Jual & bareng" | "Akun";
  wide?: boolean;
};

export const NAV: NavItem[] = [
  { key: "ringkasan", href: "/studio", label: "Ringkasan", hint: "Seluruh ruangan", icon: LayoutDashboard, group: "Kelola" },
  { key: "pesanan", href: "/studio/pesanan", label: "Pesanan", hint: "Papan gabus", icon: ClipboardList, group: "Kelola", wide: true },
  { key: "produk", href: "/studio/produk", label: "Produk", hint: "Rak karya", icon: Shapes, group: "Kelola" },
  { key: "harga", href: "/studio/harga", label: "Harga Adil", hint: "Meja hitung", icon: Scale, group: "Kelola" },
  { key: "gudang", href: "/studio/gudang", label: "Gudang Benang", hint: "Keranjang benang", icon: PackageOpen, group: "Kelola" },
  { key: "keuangan", href: "/studio/keuangan", label: "Keuangan", hint: "Celengan", icon: Wallet, group: "Kelola" },
  { key: "website", href: "/studio/website", label: "Website Toko", hint: "Jendela etalase", icon: Globe, group: "Jual & bareng", wide: true },
  { key: "kolektif", href: "/studio/kolektif", label: "Kolektif", hint: "Meja rajut bersama", icon: Users, group: "Jual & bareng" },
  { key: "pengaturan", href: "/studio/pengaturan", label: "Pengaturan", hint: "Kursi santai", icon: Settings, group: "Akun" },
];

export function stationFromPath(path: string): StationKey {
  const seg = path.split("/")[2] as StationKey | undefined;
  return NAV.find((n) => n.key === seg)?.key ?? "ringkasan";
}
