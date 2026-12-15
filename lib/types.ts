import type { Block } from "./blocks";

export type Shop = {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  tagline: string;
  city: string;
  whatsapp: string;
  instagram: string;
  hours_per_day: number;
  days_per_week: number;
  hourly_wage: number;
  published: boolean;
  theme: string;
  site: Block[];
  easy_mode: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  shop_id: string;
  name: string;
  category: string;
  description: string;
  colors: string;
  tags: string;
  price: number;
  hpp: number;
  hours: number;
  stock: number;
  made_to_order: boolean;
  visible: boolean;
  image_id: string | null;
  created_at: string;
};

export type OrderStatus = "baru" | "dikerjakan" | "siap" | "selesai";

export type Order = {
  id: string;
  shop_id: string;
  customer_name: string;
  customer_contact: string;
  title: string;
  details: string;
  quantity: number;
  price_total: number;
  est_hours: number;
  due_date: string | null;
  status: OrderStatus;
  source: "web" | "manual" | "chat" | "kolektif";
  assigned?: number;
  paid: boolean;
  allocation_id: string | null;
  product_id: string | null;
  /** bahan sudah dipotong dari persediaan (pesanan selesai) */
  stock_used: boolean;
  /** yang benar-benar dipotong saat selesai: stok produk & bahan */
  group_id?: string | null;
  stock_log?: { p?: { id: string; n: number }; m: Record<string, number> } | null;
  created_at: string;
};

/** Satu baris resep: jumlah bahan untuk SATU buah produk. */
export type RecipeRow = { product_id: string; material_id: string; qty: number };

export type Material = {
  id: string;
  shop_id: string;
  name: string;
  color: string;
  unit: string;
  qty: number;
  min_qty: number;
  price_per_unit: number;
  kind: "bahan" | "alat";
};

export type Transaction = {
  id: string;
  shop_id: string;
  kind: "masuk" | "keluar";
  amount: number;
  note: string;
  category: string;
  tx_date: string;
  order_id: string | null;
};

/** Toko yang tampil di mal 3D (Jelajah & perjalanan dari ruang kerja). */
export type MallShop = {
  name: string;
  slug: string;
  tagline: string;
  city: string;
  theme: string;
  published: boolean;
  products: number;
  categories: string | null;
  own?: boolean;
};
