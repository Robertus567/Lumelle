"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Hand } from "lucide-react";
import { cx } from "@/components/ui";
import type { CraftVariant } from "./Craft3D";

const Craft3D = dynamic(() => import("./Craft3D"), { ssr: false, loading: () => null });

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Bingkai untuk objek 3D halaman profil: baru dimuat saat mendekati layar,
 * berhenti menggambar saat keluar layar (hemat baterai), dan diam saja kalau WebGL tidak ada.
 */
export function Showpiece({ variant, hint, className }: { variant: CraftVariant; hint?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [vis, setVis] = useState(false);
  const [gl, setGl] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const timer = useRef(0);

  useEffect(() => {
    setGl(webglOk());
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setVis(e.isIntersecting);
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pick = (n: string) => {
    setLabel(n);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLabel(null), 1800);
  };

  return (
    <div ref={box} className={cx("relative", className)}>
      {gl && near && <Craft3D variant={variant} onPick={pick} active={vis} />}
      <AnimatePresence>
        {label && (
          <motion.p
            key={label}
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-4 py-1.5 text-[0.9rem] font-semibold whitespace-nowrap text-ink shadow-[var(--shadow-2)]"
          >
            {label}
          </motion.p>
        )}
      </AnimatePresence>
      {hint && gl && (
        <p className="pointer-events-none absolute bottom-2 left-1/2 flex w-max -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/75 px-3 py-1 text-[0.8rem] font-medium whitespace-nowrap text-ink-2 backdrop-blur">
          <Hand size={13} /> {hint}
        </p>
      )}
    </div>
  );
}
