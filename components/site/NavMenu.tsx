"use client";
import { useT } from "@/components/common/Lang";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

export type NavLink = { id: string; label: string; href?: string; external: boolean; active: boolean };

/** Menu hamburger untuk layar sempit (HP & tablet). Tertutup otomatis saat menu dipilih, Esc, atau klik di luar. */
export function NavMenu({ links, chat }: { links: NavLink[]; chat?: React.ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const down = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", down);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", down);
    };
  }, [open]);
  if (!links.length && !chat) return null;
  return (
    <div ref={box} className="@5xl:hidden">
      <button
        type="button"
        className="grid h-11 w-11 place-items-center rounded-full border transition-colors"
        style={{ borderColor: "var(--s-line)", background: open ? "var(--s-soft)" : "transparent" }}
        aria-expanded={open}
        aria-label={open ? t("Tutup menu", "Close menu") : t("Buka menu", "Open menu")}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && (
        <div
          className="absolute inset-x-0 top-full z-30 border-b px-4 pt-2 pb-4 shadow-[0_24px_40px_-24px_rgba(0,0,0,.35)]"
          style={{ background: "var(--s-bg)", borderColor: "var(--s-line)" }}
        >
          <ul className="mx-auto grid max-w-6xl gap-1">
            {links.map((l) => (
              <li key={l.id}>
                <a
                  href={l.href}
                  target={l.external ? "_blank" : undefined}
                  rel={l.external ? "noopener noreferrer" : undefined}
                  onClick={() => setOpen(false)}
                  className="flex min-h-[48px] items-center justify-between gap-3 rounded-[12px] px-3 text-[1.05rem] font-semibold transition-colors"
                  style={l.active ? { background: "var(--s-soft)", color: "var(--s-accent)" } : undefined}
                >
                  <span className="min-w-0 truncate">{l.label}</span>
                  <span aria-hidden style={{ color: "var(--s-muted)" }}>
                    ›
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {chat && <div className="mx-auto mt-3 max-w-6xl">{chat}</div>}
        </div>
      )}
    </div>
  );
}
