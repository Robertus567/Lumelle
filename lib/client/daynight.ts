"use client";
/**
 * Mode waktu dunia 3D: "siang", "malam", atau "nyata" (langit mengikuti jam asli perangkat). Disimpan di perangkat, berlaku untuk ruang kerja,
 * jendela, kota, perjalanan, dan mall. Tidak menambah lampu berat: malam hanya mengganti warna langit,
 * meredupkan cahaya, dan menyalakan jendela/lampu lewat emissive.
 */
import { useSyncExternalStore } from "react";

export type TimeMode = "siang" | "malam" | "nyata";
const KEY = "lumelle_time";
const EVT = "lumelle-time";
const MODES: TimeMode[] = ["siang", "malam", "nyata"];

export function getTimeMode(): TimeMode {
  if (typeof window === "undefined") return "siang";
  const v = localStorage.getItem(KEY) as TimeMode | null;
  return v && MODES.includes(v) ? v : "siang";
}

export function setTimeMode(m: TimeMode) {
  localStorage.setItem(KEY, m);
  window.dispatchEvent(new Event(EVT));
}

/** Urutan tombol: siang -> malam -> waktu nyata -> siang. */
export function nextTimeMode(m: TimeMode): TimeMode {
  return MODES[(MODES.indexOf(m) + 1) % MODES.length];
}

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useTimeMode(): TimeMode {
  return useSyncExternalStore(subscribe, getTimeMode, () => "siang");
}

/* ---------- Waktu nyata: langit mengikuti jam perangkat ---------- */

/**
 * Jam lokal dalam bentuk desimal (17.5 = 17:30). Untuk demo/presentasi, jam bisa
 * dipaksa lewat alamat, misalnya `?jam=17.8` untuk melihat senja.
 */
export function clockHour(): number {
  if (typeof window !== "undefined") {
    const w = window as unknown as { __lumelleHour?: number };
    if (typeof w.__lumelleHour === "number") return w.__lumelleHour;
    const q = new URLSearchParams(window.location.search).get("jam");
    if (q !== null && q !== "" && !Number.isNaN(Number(q))) return ((Number(q) % 24) + 24) % 24;
  }
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

/** [jam, gelap 0..1, jingga 0..1]: fajar dan senja diberi warna hangat. */
const KEYS: [number, number, number][] = [
  [0, 1, 0],
  [4.6, 1, 0],
  [5.4, 0.68, 0.5],
  [6.1, 0.22, 0.8],
  [7.0, 0, 0.25],
  [8.0, 0, 0],
  [15.6, 0, 0],
  [16.8, 0.04, 0.45],
  [17.7, 0.28, 1],
  [18.3, 0.6, 0.75],
  [19.0, 0.9, 0.22],
  [19.6, 1, 0],
  [24, 1, 0],
];

function skyAt(h: number) {
  for (let i = 1; i < KEYS.length; i++) {
    const [h1, k1, w1] = KEYS[i];
    if (h <= h1) {
      const [h0, k0, w0] = KEYS[i - 1];
      const t = (h - h0) / (h1 - h0 || 1);
      const s = t * t * (3 - 2 * t);
      return { k: k0 + (k1 - k0) * s, warm: w0 + (w1 - w0) * s };
    }
  }
  return { k: 1, warm: 0 };
}

export function phaseLabel(h: number) {
  if (h < 4.5) return "Malam";
  if (h < 6.5) return "Fajar";
  if (h < 10.5) return "Pagi";
  if (h < 15) return "Siang";
  if (h < 17.4) return "Sore";
  if (h < 19) return "Senja";
  return "Malam";
}

export type Sky = {
  mode: TimeMode;
  /** 0 = siang penuh, 1 = malam penuh */
  k: number;
  /** 0..1, seberapa jingga langit (fajar/senja) */
  warm: number;
  /** lampu kota, jendela, dan bintang menyala */
  night: boolean;
  hour: number;
  label: string;
};

/** Langit hanya dihitung ulang tiap 2 menit agar tetap ringan di semua perangkat. */
const STEP = 1 / 30;
function skyKey(): string {
  const m = getTimeMode();
  if (m !== "nyata") return m;
  return "j" + Math.floor(clockHour() / STEP);
}
function subscribeSky(cb: () => void) {
  const off = subscribe(cb);
  const id = window.setInterval(cb, 20000);
  return () => {
    off();
    window.clearInterval(id);
  };
}

const skyCache = new Map<string, Sky>();
export function skyFromKey(key: string): Sky {
  const hit = skyCache.get(key);
  if (hit) return hit;
  let s: Sky;
  if (key === "malam") s = { mode: "malam", k: 1, warm: 0, night: true, hour: 21, label: "Malam" };
  else if (key === "siang") s = { mode: "siang", k: 0, warm: 0, night: false, hour: 12, label: "Siang" };
  else {
    const hour = Number(key.slice(1)) * STEP;
    const { k, warm } = skyAt(hour);
    s = { mode: "nyata", k, warm, night: k >= 0.5, hour, label: phaseLabel(hour) };
  }
  skyCache.set(key, s);
  return s;
}

export function useSky(): Sky {
  const key = useSyncExternalStore(subscribeSky, skyKey, () => "siang");
  return skyFromKey(key);
}

export function useNight() {
  return useSky().night;
}

/* ---------- Campuran warna & angka siang/malam ---------- */
function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lerp3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function toHex(c: [number, number, number]) {
  return "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}

/**
 * Warna antara siang dan malam sesuai langit, ditambah rona jingga saat fajar/senja.
 * `warmHex`/`warmAmt` mengatur seberapa kuat rona senja pada benda ini.
 */
export function skyColor(sky: Sky, day: string, night: string, warmHex = "#FF9E7A", warmAmt = 0.45): string {
  if (sky.k <= 0 && sky.warm <= 0) return day;
  if (sky.k >= 1 && sky.warm <= 0) return night;
  let c = lerp3(hex(day), hex(night), sky.k);
  if (sky.warm > 0) c = lerp3(c, hex(warmHex), sky.warm * warmAmt);
  return toHex(c);
}

export function skyNum(sky: Sky, day: number, night: number): number {
  return day + (night - day) * sky.k;
}

/* ---------- Mode Natal: dekorasi, salju, dan musik jazz Natal ---------- */
const XKEY = "lumelle_xmas";
const XEVT = "lumelle-xmas";

export function getXmas(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(XKEY) === "on";
}

export function setXmas(on: boolean) {
  localStorage.setItem(XKEY, on ? "on" : "off");
  window.dispatchEvent(new Event(XEVT));
}

function subscribeX(cb: () => void) {
  window.addEventListener(XEVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(XEVT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useXmas(): boolean {
  return useSyncExternalStore(subscribeX, getXmas, () => false);
}
