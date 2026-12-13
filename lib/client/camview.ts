"use client";
import { useSyncExternalStore } from "react";

/* ---------- Pilihan kamera mode jalan: orang ketiga (karakter terlihat) atau orang pertama (POV) ---------- */
export type CamView = "ketiga" | "pertama";
const CKEY = "lumelle_cam";
const CEVT = "lumelle-cam";
export function getCamView(): CamView {
  if (typeof window === "undefined") return "ketiga";
  return localStorage.getItem(CKEY) === "pertama" ? "pertama" : "ketiga";
}
export function setCamView(v: CamView) {
  localStorage.setItem(CKEY, v);
  window.dispatchEvent(new Event(CEVT));
}
function subCam(cb: () => void) {
  window.addEventListener(CEVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CEVT, cb);
    window.removeEventListener("storage", cb);
  };
}
export function useCamView(): CamView {
  return useSyncExternalStore(subCam, getCamView, () => "ketiga");
}

