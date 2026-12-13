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

/* ---------- Ruangan tambahan (hanya di mode jalan) ---------- */
/** Kotak ruangan: x0..x1, z0..z1 (meter). Pintu = celah di dinding yang menyambung ke ruang tamu. */
export type SideRoom = {
  key: "kamar" | "mandi" | "dapur";
  name: string;
  box: [number, number, number, number];
  /** pintu: dinding x tetap ("x") atau z tetap ("z"), posisi dinding, dan rentang celah */
  door: { axis: "x" | "z"; at: number; from: number; to: number };
};
export const ROOM_H2 = 3.4; // plafon ruangan tambahan
export const DOOR_H = 2.5;
export const SIDE_ROOMS: SideRoom[] = [
  { key: "kamar", name: "Kamar tidur", box: [-14, -8, 0.8, 6.4], door: { axis: "x", at: -8, from: 3.4, to: 5.0 } },
  { key: "mandi", name: "Kamar mandi", box: [8, 12, 2.2, 6.4], door: { axis: "x", at: 8, from: 3.6, to: 5.0 } },
  { key: "dapur", name: "Dapur", box: [2.6, 11, 6.4, 11.4], door: { axis: "z", at: 6.4, from: 5.9, to: 7.3 } },
];

/** Area yang boleh dilewati kamera saat berjalan (x0, x1, z0, z1), sudah termasuk jarak aman dari dinding. */
export const WALK_ZONES: [number, number, number, number][] = (() => {
  const m = 0.45;
  const z: [number, number, number, number][] = [[-ROOM.x + 0.55, ROOM.x - 0.55, ROOM.zBack + 0.6, ROOM.zFront - 0.3]];
  for (const r of SIDE_ROOMS) {
    const [x0, x1, z0, z1] = r.box;
    z.push([x0 + m, x1 - m, z0 + m, z1 - m]);
    const d = r.door;
    if (d.axis === "x") z.push([d.at - 0.9, d.at + 0.9, d.from + 0.32, d.to - 0.32]);
    else z.push([d.from + 0.32, d.to - 0.32, d.at - 0.9, d.at + 0.9]);
  }
  return z;
})();

/** Perabot di ruangan tambahan yang tidak boleh ditembus (x, z, jari-jari). */
export const SIDE_BLOCKS: [number, number, number][] = [
  [-12.6, 3.1, 1.2], // ranjang
  [-12.6, 4.1, 1.2],
  [-9.8, 1.2, 0.85], // lemari
  [-8.65, 6.0, 0.4], // tanaman
  [10.95, 2.95, 0.95], // pancuran
  [11.45, 5.6, 0.55], // kloset
  [9.2, 2.5, 0.6], // wastafel
  [8.55, 6.0, 0.35],
  [3.6, 11.1, 0.75], // kitchen set
  [5.4, 11.1, 0.75],
  [7.2, 11.1, 0.75],
  [9.0, 11.1, 0.75],
  [10.2, 11.1, 0.75],
  [10.5, 7.4, 0.7], // kulkas
  [6.8, 8.6, 1.35], // meja makan
  [3.15, 7.0, 0.4],
];

/** Ranjang kamar tidur: titik samping ranjang, posisi berbaring (kaki karakter), tinggi badan saat berbaring, dan letak tombol. */
export const BED = {
  side: [-12.15, 5.1] as [number, number],
  lie: [-12.1, 4.05] as [number, number],
  y: 0.98,
  label: [-12.4, 1.7, 4.05] as Vec,
  look: [-12.5, 0.95, 4.0] as Vec,
};
