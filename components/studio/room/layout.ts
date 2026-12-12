import type { StationKey } from "../nav";

export type Vec = [number, number, number];

/** Ukuran ruangan (meter). Dinding depan sengaja terbuka; lantai & dinding samping memanjang ke depan
 *  supaya dari sudut pandang mana pun layar selalu terisi ruangan, tanpa ruang kosong. */
export const ROOM = { x: 8, zBack: -6.5, zFront: 6.4, h: 7, extend: 16 };

export type StationSpot = {
  /** kotak pembatas benda (min, max) untuk menghitung kamera agar benda pas di layar */
  box: [Vec, Vec];
  /** titik label di atas benda */
  label: Vec;
  /** arah kamera saat fokus (dari benda ke kamera), tidak harus ternormalisasi */
  dir: Vec;
  /** titik berdiri di mode jalan saat menuju benda */
  stand?: Vec;
  /** benda yang menghalangi jalan (lingkaran x, z, jari-jari) */
  block?: [number, number, number][];
};

export const SPOTS: Record<StationKey, StationSpot> = {
  website: { box: [[-6.3, 0, -6.3], [-3.7, 2.3, -5.0]], label: [-5, 2.65, -5.6], dir: [0.15, 0.35, 1], block: [[-5, -5.6, 1.25]] },
  ringkasan: { box: [[-2.75, 1.75, -6.5], [-1.05, 3.75, -6.25]], label: [-1.9, 4.1, -6.3], dir: [0.1, 0.12, 1] },
  pesanan: { box: [[-0.45, 1.35, -6.5], [2.35, 3.15, -6.25]], label: [0.95, 3.5, -6.3], dir: [0, 0.1, 1] },
  produk: { box: [[3.4, 0, -6.4], [5.8, 2.85, -5.35]], label: [4.6, 3.2, -5.9], dir: [-0.15, 0.25, 1], block: [[4.6, -5.9, 1.3]] },
  harga: { box: [[-7.9, 0, -3.5], [-6.3, 1.95, -1.3]], label: [-7.1, 2.35, -2.4], dir: [1, 0.55, 0.15], block: [[-7.1, -2.4, 1.2]] },
  keuangan: { box: [[-7.9, 0, 0.0], [-6.45, 1.55, 1.45]], label: [-7.15, 1.95, 0.7], dir: [1, 0.5, 0.1], block: [[-7.1, 0.7, 0.9]] },
  persediaan: { box: [[6.35, 0, -3.7], [7.95, 2.3, -1.2]], label: [7.15, 2.7, -2.45], dir: [-1, 0.45, 0.15], block: [[7.15, -2.45, 1.3]] },
  pengguna: { box: [[7.4, 0, -1.05], [8.0, 2.35, 0.35]], label: [7.7, 2.7, -0.35], dir: [-1, 0.3, 0.08], block: [[7.6, -0.35, 0.85]] },
  tugas: { box: [[-2.6, 0, -3.3], [0.4, 1.7, -0.7]], label: [-1.1, 2.05, -2.0], dir: [0.1, 0.9, 1], block: [[-1.1, -2.0, 1.45]] },
  pengaturan: { box: [[1.9, 0, -1.5], [4.1, 1.9, 0.6]], label: [3.0, 2.2, -0.45], dir: [0.15, 0.6, 1], block: [[3.0, -0.45, 1.0]] },
};

/** Semua titik sudut kotak (untuk menghitung jarak kamera). */
export function corners([a, b]: [Vec, Vec]): Vec[] {
  const out: Vec[] = [];
  for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) out.push([x, y, z]);
  return out;
}

export const center = ([a, b]: [Vec, Vec]): Vec => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

/** Pintu keluar: bukan fitur, tapi aksi "Pergi ke tokomu". */
export const DOOR = { center: [7.95, 1.2, 1.35] as Vec, label: [7.8, 2.75, 1.35] as Vec, box: [[7.7, 0, 0.75], [8.0, 2.45, 1.95]] as [Vec, Vec] };

/** Penghalang lain (sofa di depan) untuk mode jalan & rubah. */
export const EXTRA_BLOCKS: [number, number, number][] = [
  [-0.2, 5.55, 1.55],
  [-2.2, 5.55, 0.9],
  [1.8, 5.55, 0.9],
  [-0.2, 4.15, 0.65],
];
