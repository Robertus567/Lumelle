"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, X, Sparkles, Leaf, Archive } from "lucide-react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/* ---------- Logo: simpul benang (SVG buatan sendiri) ---------- */
export function Logo({ size = 34, withText = true, className }: { size?: number; withText?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
        <circle cx="20" cy="20" r="18" fill="#C4523A" />
        <path d="M8 21c4-7 10-9 15-5s7 9 2 12-10-1-8-6 9-8 15-4" fill="none" stroke="#F7F2EA" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M11 13c5-3 12-3 17 1" fill="none" stroke="#F7F2EA" strokeOpacity=".55" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      {withText && <span className="font-display text-[1.45rem] font-semibold tracking-tight text-ink">Lumelle</span>}
    </span>
  );
}

/* ---------- Gulungan benang pemuat ---------- */
export function YarnLoader({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={cx("yarn-spin", className)} aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2.5" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M6 9c3 1 7 1 12-1M5.5 14c4 1 9 1 13-1" fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.4" />
    </svg>
  );
}

/* ---------- Header halaman ---------- */
export function PageHeader({
  eyebrow,
  title,
  desc,
  action,
}: {
  eyebrow?: string;
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-2xl">
        {eyebrow && <p className="mb-2 text-sm font-semibold uppercase tracking-[0.12em] text-coral">{eyebrow}</p>}
        <h1 className="font-display text-[2.1rem] leading-[1.08] font-semibold text-ink md:text-[2.5rem]">{title}</h1>
        {desc && <p className="mt-3 text-[1.0625rem] leading-relaxed text-ink-2">{desc}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-3">{action}</div>}
    </header>
  );
}

/* ---------- Angka ringkas ---------- */
export function Stat({
  label,
  value,
  hint,
  tone = "plain",
  icon,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  tone?: "plain" | "coral" | "sea" | "warn";
  icon?: React.ReactNode;
}) {
  const tones = {
    plain: "bg-card",
    coral: "bg-coral-soft/70",
    sea: "bg-sea-soft/80",
    warn: "bg-warn-soft/80",
  };
  return (
    <div className={cx("card p-5", tones[tone])}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.9375rem] font-semibold text-ink-2">{label}</p>
        {icon && <span className="text-ink-3">{icon}</span>}
      </div>
      <p className="mt-2 font-display text-[2rem] leading-none font-semibold text-ink tabular">{value}</p>
      {hint && <p className="mt-2 text-[0.9375rem] text-ink-2">{hint}</p>}
    </div>
  );
}

export function Badge({ tone = "plain", children }: { tone?: "plain" | "coral" | "sea" | "ok" | "warn" | "bad"; children: React.ReactNode }) {
  const t = {
    plain: "bg-paper-2 text-ink-2",
    coral: "bg-coral-soft text-coral-deep",
    sea: "bg-sea-soft text-sea-deep",
    ok: "bg-ok-soft text-ok",
    warn: "bg-warn-soft text-warn",
    bad: "bg-bad-soft text-bad",
  };
  return <span className={cx("chip", t[tone])}>{children}</span>;
}

/* ---------- Penanda sumber jawaban AI (transparansi) ---------- */
export function AiSource({ source, note }: { source: "ai" | "cache" | "hemat"; note?: string }) {
  const map = {
    ai: { icon: <Sparkles size={15} />, text: "Dibantu AI Gemini", tone: "sea" as const },
    cache: { icon: <Archive size={15} />, text: "Dari simpanan, tanpa memakai kuota AI", tone: "plain" as const },
    hemat: { icon: <Leaf size={15} />, text: "Mode Hemat (tanpa AI)", tone: "warn" as const },
  }[source];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={map.tone}>
        {map.icon}
        {map.text}
      </Badge>
      {note && <span className="text-[0.9375rem] text-ink-3">{note}</span>}
    </div>
  );
}

/* ---------- Keadaan kosong yang menuntun ---------- */
export function Empty({ title, desc, action, art }: { title: string; desc: string; action?: React.ReactNode; art?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-5 text-coral">
        {art ?? (
          <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden>
            <circle cx="32" cy="32" r="22" fill="#F6DFD6" />
            <path d="M14 34c8-10 18-12 26-6s4 14-4 12-4-14 14-14" fill="none" stroke="#C4523A" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        )}
      </div>
      <h3 className="font-display text-[1.5rem] font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-ink-2">{desc}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ---------- Field ---------- */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint block">{hint}</span>}
    </label>
  );
}

/* ---------- Modal ---------- */
export function Modal({
  open,
  onClose,
  title,
  desc,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.activeElement as HTMLElement | null;
    setTimeout(() => panel.current?.querySelector<HTMLElement>("input,textarea,select,button")?.focus(), 60);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink/35 backdrop-blur-[3px]" onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cx(
              "scroll-soft relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-card p-6 shadow-[var(--shadow-3)] sm:rounded-[28px] sm:p-8",
              wide ? "sm:max-w-3xl" : "sm:max-w-xl"
            )}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-[1.6rem] leading-tight font-semibold">{title}</h2>
                {desc && <p className="mt-1.5 text-ink-2">{desc}</p>}
              </div>
              <button onClick={onClose} className="btn btn-soft btn-icon shrink-0" aria-label="Tutup">
                <X size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ---------- Toast ---------- */
type Toast = { id: number; tone: "ok" | "bad"; text: string };
const ToastCtx = createContext<(text: string, tone?: "ok" | "bad") => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: "ok" | "bad" = "ok") => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, tone, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3600);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-[90] flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink py-3 pr-5 pl-4 text-[0.98rem] font-medium text-paper shadow-[var(--shadow-3)]"
            >
              {t.tone === "ok" ? <CheckCircle2 size={20} className="text-[#9fd8b4]" /> : <AlertTriangle size={20} className="text-[#f3b2a5]" />}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Segmented control ---------- */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-line bg-paper-2 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              "relative min-h-[38px] rounded-full px-4 text-[0.9375rem] font-semibold transition-colors",
              active ? "text-paper" : "text-ink-2 hover:text-ink"
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${label}`}
                className="absolute inset-0 rounded-full bg-ink"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
