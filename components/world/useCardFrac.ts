"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Berapa bagian tinggi layar yang tertutup kartu bawah, supaya kamera menaikkan etalase. */
export function useCardFrac(extra = 28, container?: React.RefObject<HTMLElement | null>) {
  const [frac, setFrac] = useState(0.2);
  const ro = useRef<ResizeObserver | null>(null);
  const measure = useCallback(
    (el: HTMLElement) => {
      const h = el.getBoundingClientRect().height + extra;
      const H = container?.current?.getBoundingClientRect().height || window.innerHeight;
      setFrac(Math.min(0.42, Math.max(0.1, h / H)));
    },
    [extra, container]
  );
  const ref = useCallback(
    (el: HTMLDivElement | null) => {
      ro.current?.disconnect();
      if (!el) return;
      measure(el);
      ro.current = new ResizeObserver(() => measure(el));
      ro.current.observe(el);
    },
    [measure]
  );
  useEffect(() => () => ro.current?.disconnect(), []);
  return { ref, frac };
}
