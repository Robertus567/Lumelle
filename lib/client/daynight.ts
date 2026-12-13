"use client";
/**
 * Mode waktu dunia 3D: "siang" atau "malam". Disimpan di perangkat, berlaku untuk ruang kerja,
 * jendela, kota, perjalanan, dan mall. Tidak menambah lampu berat: malam hanya mengganti warna langit,
 * meredupkan cahaya, dan menyalakan jendela/lampu lewat emissive.
 */
import { useSyncExternalStore } from "react";

export type TimeMode = "siang" | "malam";
const KEY = "lumelle_time";
const EVT = "lumelle-time";

export function getTimeMode(): TimeMode {
  if (typeof window === "undefined") return "siang";
  return localStorage.getItem(KEY) === "malam" ? "malam" : "siang";
}

export function setTimeMode(m: TimeMode) {
  localStorage.setItem(KEY, m);
  window.dispatchEvent(new Event(EVT));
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

export function useNight() {
  return useTimeMode() === "malam";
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
