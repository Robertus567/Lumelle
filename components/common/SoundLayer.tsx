"use client";
import { useEffect } from "react";
import { play } from "@/lib/client/sfx";

const SEL = 'button, a[href], [role="button"], [role="tab"], [role="radio"], summary, select, label:has(input[type="checkbox"]), [data-sfx]';

/** Satu pendengar global: suara lembut saat kursor menyentuh tombol/tautan dan saat diklik. */
export function SoundLayer() {
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let last: Element | null = null;
    let lastT = 0;
    const over = (e: PointerEvent) => {
      if (!fine || e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.(SEL);
      if (!el || el === last) return;
      last = el;
      if ((el as HTMLButtonElement).disabled || el.closest("[data-sfx-off]")) return;
      const now = performance.now();
      if (now - lastT < 70) return;
      lastT = now;
      play("hover");
    };
    const out = (e: PointerEvent) => {
      const to = (e.relatedTarget as Element | null)?.closest?.(SEL);
      if (!to) last = null;
    };
    const click = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.(SEL);
      if (!el || (el as HTMLButtonElement).disabled || el.closest("[data-sfx-off]")) return;
      const custom = el.getAttribute("data-sfx");
      if (custom === "none") return;
      play((custom as Parameters<typeof play>[0]) || "click");
    };
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerout", out, { passive: true });
    document.addEventListener("click", click, { capture: true, passive: true });
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("click", click, { capture: true });
    };
  }, []);
  return null;
}
