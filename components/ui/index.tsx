"use client";
import { useT } from "@/components/common/Lang";
import { optLabel } from "@/lib/options";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, isValidElement } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, X, Sparkles, Leaf, Archive, Volume2, VolumeX, Music2, Sun, Moon, TreePine, HelpCircle, ChevronDown, Plus, Check, Trash2 } from "lucide-react";
import { play, sfxEnabled, setSfxEnabled } from "@/lib/client/sfx";
import { musicEnabled, setMusicEnabled, startMusic, stopMusic } from "@/lib/client/music";
import { useTimeMode, setTimeMode, nextTimeMode, useSky, skyColor, clockHour, useXmas, setXmas, type Sky } from "@/lib/client/daynight";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/* ---------- Logo: lingkaran cahaya + benang (SVG buatan sendiri) ---------- */
/** Satu tusukan rantai (chain stitch) crochet. */
const STITCH = "M0 -4.1C2.9 -2.3 2.9 2.3 0 4.1C-2.9 2.3 -2.9 -2.3 0 -4.1Z";
const CHAIN: [number, number, number][] = [
  [14.6, 8.6, 0],
  [14.6, 15.2, 0],
  [14.6, 21.8, 0],
  [16.4, 27.6, -45],
  [22.4, 29.6, 90],
  [29, 29.6, 90],
];

/**
 * Logo Lumelle: huruf "L" dari rantai tusukan crochet (simpul pertama dalam kerajinan tangan),
 * ujung benangnya melengkung naik menjadi kilau cahaya ("lume" = cahaya).
 */
export function LogoMark({ size = 34, className }: { size?: number; className?: string }) {
  const gid = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className={className}>
      <defs>
        <linearGradient id={`lg${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8E2457" />
          <stop offset=".55" stopColor="#D94F7A" />
          <stop offset="1" stopColor="#F2A93B" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill={`url(#lg${gid})`} />
      {CHAIN.map(([x, y, r]) => (
        <path key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`} d={STITCH} fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
      ))}
      <path d="M33.1 29.6C36.2 29.2 36.6 24.5 34.4 21.2C33.2 19.4 31.6 18.2 30 17.2" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M28.4 6.6 29.5 9.9 32.8 11 29.5 12.1 28.4 15.4 27.3 12.1 24 11 27.3 9.9Z" fill="#FFE2A3" />
    </svg>
  );
}

export function Logo({ size = 34, withText = true, className, light }: { size?: number; withText?: boolean; className?: string; light?: boolean }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      {withText && (
        <span className={cx("font-display text-[1.5rem] leading-none tracking-tight", light ? "text-white" : "text-ink")}>
          Lumelle
        </span>
      )}
    </span>
  );
}

/* ---------- Gulungan benang pemuat ---------- */
export function YarnLoader({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={cx("yarn-spin", className)} aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2.5" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- Header halaman ---------- */
export function PageHeader({
  eyebrow,
  title,
  desc,
  action,
  accent = "#9B2C5E",
}: {
  eyebrow?: string;
  title: string;
  desc?: string;
  action?: React.ReactNode;
  accent?: string;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        {eyebrow && (
          <p className="eyebrow mb-2 flex items-center gap-2" style={{ color: accent }}>
            <span className="h-1.5 w-5 rounded-full" style={{ background: accent }} />
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[2rem] leading-[1.05] text-ink sm:text-[2.4rem]">{title}</h1>
        {desc && <p className="mt-2.5 max-w-xl text-[1rem] leading-relaxed text-ink-2">{desc}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5">{action}</div>}
    </header>
  );
}

/* ---------- Petunjuk "cara pakai" yang bisa dilipat ---------- */
export function HowTo({ id, steps, title: title0 }: { id: string; steps: React.ReactNode[]; title?: string }) {
  const tt = useT();
  const title = title0 ?? tt("Cara pakai fitur ini", "How to use this");
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (localStorage.getItem(`howto:${id}`) === "closed") setOpen(false);
  }, [id]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    localStorage.setItem(`howto:${id}`, next ? "open" : "closed");
  };
  // langkah yang tidak relevan untuk akses pengguna dikirim sebagai false dan disaring di sini
  const list = steps.filter((s) => s !== false && s !== null && s !== undefined);
  if (!list.length) return null;
  return (
    <section className="mb-6 overflow-hidden rounded-[18px] border border-iris/15 bg-grad-cool-soft">
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-2.5 px-4 py-3 text-left font-semibold text-iris-deep">
        <HelpCircle size={18} />
        <span className="flex-1">{title}</span>
        <ChevronDown size={18} className={cx("transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="grid gap-2 px-4 pb-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {list.map((s, i) => (
              <li key={i} className="flex gap-3 rounded-[14px] bg-white/75 p-3 text-[0.95rem] leading-snug text-ink-2">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-iris text-[0.8rem] font-bold text-white">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </motion.ol>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ---------- Angka ringkas ---------- */
const STAT_TONES = {
  plain: "bg-card",
  berry: "bg-berry-soft/70 border-berry/10",
  teal: "bg-teal-soft/80 border-teal/10",
  iris: "bg-iris-soft/80 border-iris/10",
  marigold: "bg-marigold-soft border-marigold/20",
  rose: "bg-rose-soft border-rose/15",
  sky: "bg-sky-soft border-sky/15",
  warn: "bg-warn-soft border-warn/15",
  coral: "bg-berry-soft/70 border-berry/10",
  sea: "bg-teal-soft/80 border-teal/10",
} as const;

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
  tone?: keyof typeof STAT_TONES;
  icon?: React.ReactNode;
}) {
  return (
    <div className={cx("card min-w-0 p-5", STAT_TONES[tone])}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.92rem] font-semibold text-ink-2">{label}</p>
        {icon && <span className="text-ink-3">{icon}</span>}
      </div>
      <p className="mt-2 truncate font-display text-[1.9rem] leading-none text-ink tabular">{value}</p>
      {hint && <p className="mt-2 text-[0.9rem] text-ink-2">{hint}</p>}
    </div>
  );
}

const BADGE_TONES = {
  plain: "bg-paper-2 text-ink-2",
  berry: "bg-berry-soft text-berry-deep",
  coral: "bg-berry-soft text-berry-deep",
  rose: "bg-rose-soft text-[#a33d5c]",
  teal: "bg-teal-soft text-teal-deep",
  sea: "bg-teal-soft text-teal-deep",
  iris: "bg-iris-soft text-iris-deep",
  marigold: "bg-marigold-soft text-marigold-deep",
  sky: "bg-sky-soft text-[#2a5f9c]",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
} as const;
export type Tone = keyof typeof BADGE_TONES;

export function Badge({ tone = "plain", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return <span className={cx("chip", BADGE_TONES[tone], className)}>{children}</span>;
}

/* ---------- Penanda sumber jawaban AI ---------- */
export function AiSource({ source, note }: { source: "ai" | "cache" | "hemat"; note?: string }) {
  const t = useT();
  const map = {
    ai: { icon: <Sparkles size={14} />, text: t("Ditulis AI", "Written by AI"), tone: "iris" as const },
    cache: { icon: <Archive size={14} />, text: t("Ditulis AI (tersimpan)", "Written by AI (saved)"), tone: "plain" as const },
    hemat: { icon: <Leaf size={14} />, text: t("Dibantu asisten otomatis", "Helped by the built-in assistant"), tone: "marigold" as const },
  }[source];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={map.tone}>
        {map.icon}
        {map.text}
      </Badge>
      {note && <span className="text-[0.875rem] text-ink-3">{note}</span>}
    </div>
  );
}

/* ---------- Keadaan kosong ---------- */
export function Empty({ title, desc, action, art }: { title: string; desc: string; action?: React.ReactNode; art?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-5">
        {art ?? (
          <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
            <defs>
              <linearGradient id="emp" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#F7E3EC" />
                <stop offset="1" stopColor="#FDF0D6" />
              </linearGradient>
            </defs>
            <circle cx="36" cy="36" r="30" fill="url(#emp)" />
            <path d="M18 38c8-11 19-13 27-7s4 15-4 13-4-15 14-15" fill="none" stroke="#9B2C5E" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        )}
      </div>
      <h3 className="font-display text-[1.5rem]">{title}</h3>
      <p className="mt-2 max-w-md text-ink-2">{desc}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ---------- Field ---------- */
export function Field({ label, hint, children, className, required }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string; required?: boolean }) {
  const id = useId();
  const head = (
    <span className="field-label" id={`${id}-l`}>
      {label}
      {required && <span className="ml-0.5 text-berry">*</span>}
    </span>
  );
  const tail = hint && <span className="field-hint block">{hint}</span>;
  // <label> hanya untuk satu kolom isian biasa. Kumpulan tombol (pilihan, chip) memakai grup bernama,
  // supaya setiap tombol tetap punya nama sendiri bagi pembaca layar.
  const native = isValidElement(children) && typeof children.type === "string" && /^(input|textarea|select)$/.test(children.type);
  if (native)
    return (
      <label className={cx("block min-w-0", className)}>
        {head}
        {children}
        {tail}
      </label>
    );
  return (
    <div role="group" aria-labelledby={`${id}-l`} className={cx("block min-w-0", className)}>
      {head}
      {children}
      {tail}
    </div>
  );
}

/* ---------- Modal / laci bawah di HP ---------- */
export function Modal({
  open,
  onClose,
  title,
  desc,
  children,
  wide,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  children: React.ReactNode;
  wide?: boolean | "xl";
  footer?: React.ReactNode;
}) {
  const t = useT();
  const [mounted, setMounted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    play("open");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("[data-autofocus],input:not([type=hidden]):not([type=file]),textarea,select")?.focus(), 80);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open]);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-[4px]" onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cx(
              "relative flex max-h-[94dvh] w-full flex-col overflow-clip rounded-t-[26px] bg-card shadow-[var(--shadow-3)] sm:rounded-[26px]",
              wide === "xl" ? "sm:max-w-5xl" : wide ? "sm:max-w-3xl" : "sm:max-w-xl"
            )}
            initial={{ y: 40, opacity: 0, scale: 0.985 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.985 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 pt-5 pb-4 sm:px-7">
              <div className="min-w-0">
                <h2 className="font-display text-[1.6rem] leading-tight">{title}</h2>
                {desc && <p className="mt-1 text-[0.95rem] text-ink-2">{desc}</p>}
              </div>
              <button onClick={onClose} className="btn btn-soft btn-icon btn-sm shrink-0" aria-label={t("Tutup", "Close")} data-sfx="close">
                <X size={19} />
              </button>
            </div>
            <div className="scroll-soft flex-1 overflow-y-auto px-5 py-5 sm:px-7">{children}</div>
            {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line bg-paper/60 px-5 py-3.5 sm:px-7">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ---------- Konfirmasi hapus ---------- */
export function useConfirm() {
  const t = useT();
  const [state, setState] = useState<{ text: string; ok?: string; resolve: (v: boolean) => void } | null>(null);
  /** ok: teks tombol setuju (bawaan "Ya, hapus"). */
  const ask = useCallback((text: string, ok?: string) => new Promise<boolean>((resolve) => setState({ text, ok, resolve })), []);
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  const node = (
    <Modal
      open={!!state}
      onClose={() => close(false)}
      title={t("Yakin?", "Are you sure?")}
      footer={
        <>
          <button className="btn btn-ghost btn-sm" onClick={() => close(false)}>{t("Batal", "Cancel")}</button>
          {state?.ok ? (
            <button className="btn btn-dark btn-sm" onClick={() => close(true)} data-autofocus>
              <Check size={16} /> {state.ok}
            </button>
          ) : (
            <button className="btn btn-sm bg-bad text-white hover:brightness-110" onClick={() => close(true)} data-autofocus>
              <Trash2 size={16} />{t(" Ya, hapus", " Yes, delete")}
            </button>
          )}
        </>
      }
    >
      <p className="text-ink-2">{state?.text}</p>
    </Modal>
  );
  return [ask, node] as const;
}

/* ---------- Toast ---------- */
type Toast = { id: number; tone: "ok" | "bad"; text: string };
const ToastCtx = createContext<(text: string, tone?: "ok" | "bad") => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: "ok" | "bad" = "ok") => {
    const id = Date.now() + Math.random();
    play(tone === "ok" ? "success" : "error");
    setList((l) => [...l.slice(-2), { id, tone, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[95] flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              className="pointer-events-auto flex max-w-[min(92vw,520px)] items-center gap-3 rounded-2xl bg-ink py-3 pr-5 pl-4 text-[0.96rem] font-medium text-white shadow-[var(--shadow-3)]"
            >
              {t.tone === "ok" ? <CheckCircle2 size={20} className="shrink-0 text-[#9fe0bb]" /> : <AlertTriangle size={20} className="shrink-0 text-[#f6b0b7]" />}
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
  size = "md",
  className,
}: {
  value: T;
  options: { value: T; label: React.ReactNode; title?: string }[];
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const lid = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cx("flex w-fit max-w-full flex-wrap gap-0.5 rounded-[14px] border border-line bg-paper-2 p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cx(
              "relative grow rounded-[10px] font-semibold transition-colors",
              size === "sm" ? "min-h-[32px] px-3 text-[0.875rem]" : "min-h-[38px] px-3.5 text-[0.92rem]",
              active ? "text-white" : "text-ink-2 hover:text-ink"
            )}
          >
            {active && (
              <motion.span layoutId={`seg-${lid}`} className="absolute inset-0 rounded-[10px] bg-ink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Tombol suara ---------- */
export function SoundToggle({ className }: { className?: string }) {
  const t = useT();
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(sfxEnabled());
    const f = () => setOn(sfxEnabled());
    window.addEventListener("lumelle-sfx", f);
    return () => window.removeEventListener("lumelle-sfx", f);
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        setSfxEnabled(!on);
        if (!on) setTimeout(() => play("toggle"), 10);
      }}
      data-sfx="none"
      aria-pressed={on}
      title={on ? t("Matikan efek suara", "Turn off sound effects") : t("Nyalakan efek suara", "Turn on sound effects")}
      className={cx("btn btn-ghost btn-sm btn-icon", className)}
    >
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}

/* ---------- Musik lofi ruang kerja ---------- */
/**
 * Pasang sekali di ruang kerja: musik mulai setelah sentuhan/klik pertama (aturan autoplay browser),
 * berhenti saat keluar dari ruang kerja, dan jeda saat tab disembunyikan.
 */
export function StudioMusic() {
  useEffect(() => {
    let armed = true;
    const go = () => {
      if (!armed) return;
      armed = false;
      startMusic();
    };
    const vis = () => (document.hidden ? stopMusic(0.3) : musicEnabled() && !armed && startMusic());
    const pref = () => (musicEnabled() ? ((armed = false), startMusic()) : stopMusic());
    // ganti lagu saat mode Natal dinyalakan/dimatikan
    let swap = 0;
    const xmas = () => {
      if (!musicEnabled() || armed) return;
      stopMusic(0.4);
      window.clearTimeout(swap);
      swap = window.setTimeout(startMusic, 550);
    };
    window.addEventListener("lumelle-xmas", xmas);
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    // halaman sudah pernah disentuh (mis. pindah dari halaman lain): langsung mulai
    if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) go();
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("lumelle-music", pref);
    return () => {
      window.removeEventListener("pointerdown", go);
      window.removeEventListener("keydown", go);
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("lumelle-music", pref);
      window.removeEventListener("lumelle-xmas", xmas);
      window.clearTimeout(swap);
      stopMusic(0.6);
    };
  }, []);
  return null;
}

export function MusicToggle({ className }: { className?: string }) {
  const t = useT();
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(musicEnabled());
    const f = () => setOn(musicEnabled());
    window.addEventListener("lumelle-music", f);
    return () => window.removeEventListener("lumelle-music", f);
  }, []);
  return (
    <button
      type="button"
      onClick={() => setMusicEnabled(!on)}
      data-sfx="toggle"
      aria-pressed={on}
      aria-label={on ? t("Matikan musik", "Turn off music") : t("Nyalakan musik", "Turn on music")}
      title={on ? t("Matikan musik lofi", "Turn off lofi music") : t("Nyalakan musik lofi", "Turn on lofi music")}
      className={cx("btn btn-ghost btn-sm btn-icon relative", className)}
    >
      <Music2 size={17} />
      {!on && <span aria-hidden className="pointer-events-none absolute h-[2px] w-5 rotate-45 rounded-full bg-current" />}
    </button>
  );
}

/* ---------- Mode siang / malam untuk dunia 3D ---------- */
/** Detik berjalan untuk jarum jam; hanya aktif saat jam terlihat. */
function useClockNow() {
  const [h, setH] = useState(() => clockHour());
  useEffect(() => {
    const tick = () => setH(clockHour());
    tick();
    const id = window.setInterval(tick, 10000);
    return () => window.clearInterval(id);
  }, []);
  return h;
}

export function fmtClock(h: number) {
  const t = Math.floor(h * 60 + 1e-6);
  const hh = Math.floor(t / 60) % 24;
  const mm = t % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

/** Gambar jam analog: wajah jam berwarna langit saat ini (biru siang, jingga senja, biru tua malam). */
export function ClockFace({ size = 18, hour, sky }: { size?: number; hour: number; sky: Sky }) {
  const face = skyColor(sky, "#BFE4FF", "#1E2550", "#FFB27F", 0.75);
  const dark = sky.k > 0.5;
  const ink = dark ? "#F4F1FF" : "#2A2235";
  const hA = ((hour % 12) / 12) * 360;
  const mA = ((hour * 60) % 60) / 60 * 360;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <circle cx="20" cy="20" r="18.2" fill={face} stroke={ink} strokeWidth="2.6" />
      {dark ? (
        <path d="M27.5 9.2a5 5 0 1 0 3.6 6.6 4 4 0 1 1-3.6-6.6z" fill="#FFE9A8" opacity=".95" />
      ) : (
        <circle cx="29" cy="11.5" r="3.4" fill={sky.warm > 0.3 ? "#FF7A45" : "#FFC83D"} />
      )}
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1="20"
          y1={i % 3 ? "5.4" : "4.6"}
          x2="20"
          y2={i % 3 ? "7" : "8.4"}
          stroke={ink}
          strokeWidth={i % 3 ? 1.2 : 2}
          strokeLinecap="round"
          opacity={i % 3 ? 0.55 : 0.9}
          transform={`rotate(${i * 30} 20 20)`}
        />
      ))}
      <line x1="20" y1="20" x2="20" y2="11.2" stroke={ink} strokeWidth="3" strokeLinecap="round" transform={`rotate(${hA} 20 20)`} />
      <line x1="20" y1="20" x2="20" y2="7.6" stroke="#E8708F" strokeWidth="2" strokeLinecap="round" transform={`rotate(${mA} 20 20)`} />
      <circle cx="20" cy="20" r="2.2" fill={ink} />
    </svg>
  );
}

function RealClockIcon({ size }: { size: number }) {
  const sky = useSky();
  const h = useClockNow();
  return <ClockFace size={size} hour={h} sky={sky} />;
}

const TIME_LABELS = { id: { siang: "Siang", malam: "Malam", nyata: "Waktu nyata" }, en: { siang: "Day", malam: "Night", nyata: "Real time" } } as const;
const TIME_NEXT_HINTS = {
  id: { siang: "ketuk untuk malam", malam: "ketuk untuk waktu nyata", nyata: "ketuk untuk siang" },
  en: { siang: "tap for night", malam: "tap for real time", nyata: "tap for day" },
} as const;
const SKY_EN: Record<string, string> = { Malam: "Night", Fajar: "Dawn", Pagi: "Morning", Siang: "Day", Sore: "Afternoon", Senja: "Dusk" };
const skyLabel = (l: string, lang: "id" | "en") => (lang === "en" ? SKY_EN[l] ?? l : l);

/**
 * Tombol mode waktu: siang -> malam -> waktu nyata (langit mengikuti jam perangkat).
 * `showTime` menampilkan jam digital di sebelah gambar jam saat mode waktu nyata.
 */
export function TimeToggle({ className, withLabel, showTime }: { className?: string; withLabel?: boolean; showTime?: boolean }) {
  const mode = useTimeMode();
  const sky = useSky();
  const real = mode === "nyata";
  const wide = withLabel || (real && showTime);
  const t = useT();
  const TIME_LABEL = TIME_LABELS[t.lang];
  const TIME_NEXT_HINT = TIME_NEXT_HINTS[t.lang];
  const skyL = skyLabel(sky.label, t.lang);
  return (
    <button
      type="button"
      onClick={() => {
        setTimeMode(nextTimeMode(mode));
        play("toggle");
      }}
      data-sfx="none"
      aria-label={t(`Mode waktu: ${TIME_LABEL[mode]}${real ? ` (${skyL})` : ""}. Ganti mode`, `Time mode: ${TIME_LABEL[mode]}${real ? ` (${skyL})` : ""}. Change mode`)}
      title={
        real
          ? t(`Waktu nyata: langit mengikuti jam perangkatmu, sekarang ${skyL.toLowerCase()} (${TIME_NEXT_HINT[mode]})`, `Real time: the sky follows your device clock, now ${skyL.toLowerCase()} (${TIME_NEXT_HINT[mode]})`)
          : t(`Mode ${TIME_LABEL[mode].toLowerCase()} (${TIME_NEXT_HINT[mode]})`, `${TIME_LABEL[mode]} mode (${TIME_NEXT_HINT[mode]})`)
      }
      className={cx("btn btn-ghost btn-sm", wide ? "gap-1.5" : "btn-icon", className)}
    >
      {real ? <RealClockIcon size={wide ? 19 : 20} /> : mode === "malam" ? <Moon size={17} /> : <Sun size={17} />}
      {real && showTime && !withLabel && <RealTimeText />}
      {withLabel && (
        <span>
          {TIME_LABEL[mode]}
          {real && (
            <>
              {" "}
              · <RealTimeText />
            </>
          )}
        </span>
      )}
    </button>
  );
}

function RealTimeText() {
  const h = useClockNow();
  return <span className="tabular-nums">{fmtClock(h)}</span>;
}

/** Kartu jam kecil yang mengambang di dunia 3D saat mode waktu nyata. */
export function SkyClock({ className }: { className?: string }) {
  const mode = useTimeMode();
  const sky = useSky();
  const h = useClockNow();
  const t = useT();
  if (mode !== "nyata") return null;
  return (
    <div
      className={cx(
        "pointer-events-none inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/90 py-1 pr-3 pl-1 shadow-[var(--shadow-2)] backdrop-blur",
        className
      )}
      role="status"
      aria-label={t(`Waktu nyata ${fmtClock(h)}, ${sky.label}`, `Real time ${fmtClock(h)}, ${skyLabel(sky.label, "en")}`)}
    >
      <ClockFace size={30} hour={h} sky={sky} />
      <span className="leading-tight">
        <span className="block text-[0.85rem] font-bold tabular-nums text-ink">{fmtClock(h)}</span>
        <span className="block text-[0.68rem] font-semibold text-ink-2">{skyLabel(sky.label, t.lang)}</span>
      </span>
    </div>
  );
}

/* ---------- Mode Natal ---------- */
export function XmasToggle({ className, withLabel }: { className?: string; withLabel?: boolean }) {
  const t = useT();
  const on = useXmas();
  return (
    <button
      type="button"
      onClick={() => {
        setXmas(!on);
        play(on ? "toggle" : "chime");
      }}
      data-sfx="none"
      aria-pressed={on}
      aria-label={on ? t("Matikan mode Natal", "Turn off Christmas mode") : t("Nyalakan mode Natal", "Turn on Christmas mode")}
      title={on ? t("Mode Natal menyala (ketuk untuk mematikan)", "Christmas mode is on (tap to turn off)") : t("Nyalakan mode Natal: dekorasi, salju, dan musik jazz Natal", "Turn on Christmas mode: decorations, snow, and Christmas jazz")}
      className={cx("btn btn-ghost btn-sm", withLabel ? "gap-1.5" : "btn-icon", on && "!text-[#C8323F]", className)}
    >
      <TreePine size={17} />
      {withLabel && <span>{on ? t("Natal: nyala", "Christmas: on") : t("Mode Natal", "Christmas mode")}</span>}
    </button>
  );
}

/* ---------- Pilihan dengan "tambah sendiri" (kategori, satuan, dll.) ---------- */
export function OptionSelect({
  value,
  onChange,
  options,
  onAdd,
  onDelete,
  placeholder: placeholder0,
  addLabel: addLabel0,
  name,
  format: format0 = (s: string) => s,
  canAdd = true,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { name: string; custom?: boolean; saved?: boolean }[];
  onAdd?: (name: string) => Promise<string | null>;
  onDelete?: (name: string) => Promise<boolean>;
  placeholder?: string;
  addLabel?: string;
  name?: string;
  format?: (s: string) => string;
  canAdd?: boolean;
}) {
  const t = useT();
  const placeholder = placeholder0 ?? t("Pilih…", "Choose…");
  const addLabel = addLabel0 ?? t("Tambah pilihan baru", "Add a new option");
  const format = (s: string) => format0(optLabel(s, t.lang));
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const f = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) {
        setOpen(false);
        setAdding(false);
      }
    };
    document.addEventListener("pointerdown", f);
    return () => document.removeEventListener("pointerdown", f);
  }, [open]);
  const list = options.some((o) => o.name === value) || !value ? options : [...options, { name: value, custom: true }];
  const submit = async () => {
    const t = text.trim();
    if (t.length < 2 || !onAdd) return;
    setBusy(true);
    const r = await onAdd(t);
    setBusy(false);
    if (r) {
      onChange(r);
      setText("");
      setAdding(false);
      setOpen(false);
    }
  };
  return (
    <div ref={box} className="relative">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="input flex items-center justify-between gap-2 text-left"
      >
        <span className={cx("truncate", !value && "text-[#a29bab]")}>{value ? format(value) : placeholder}</span>
        <ChevronDown size={16} className={cx("shrink-0 text-ink-2 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-x-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-[14px] border border-line bg-white shadow-[var(--shadow-3)]"
          >
            <ul role="listbox" className="scroll-soft max-h-[240px] overflow-y-auto p-1.5">
              {list.map((o) => (
                <li key={o.name} className="group flex items-center">
                  <button
                    type="button"
                    role="option"
                    aria-selected={o.name === value}
                    onClick={() => {
                      onChange(o.name);
                      setOpen(false);
                    }}
                    className={cx(
                      "flex min-h-[40px] flex-1 items-center gap-2 rounded-[10px] px-3 text-left text-[0.96rem]",
                      o.name === value ? "bg-iris-soft font-semibold text-iris-deep" : "hover:bg-paper-2"
                    )}
                  >
                    <span className="w-4">{o.name === value && <Check size={15} />}</span>
                    <span className="flex-1 truncate">{format(o.name)}</span>
                    {o.custom && <span className="text-[0.75rem] font-semibold text-ink-3">{t("buatanmu", "yours")}</span>}
                  </button>
                  {o.saved && onDelete && o.name !== value && (
                    <button
                      type="button"
                      title={t(`Hapus "${format(o.name)}" dari daftar`, `Remove "${format(o.name)}" from the list`)}
                      onClick={async () => {
                        await onDelete(o.name);
                      }}
                      className="ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-ink-3 opacity-60 hover:bg-bad-soft hover:text-bad hover:opacity-100"
                    >
                      <X size={15} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {onAdd && canAdd && (
              <div className="border-t border-line p-2">
                {adding ? (
                  <div className="flex gap-2">
                    <input
                      autoFocus
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void submit();
                        }
                        if (e.key === "Escape") setAdding(false);
                      }}
                      maxLength={30}
                      placeholder={t("Ketik nama baru", "Type a new name")}
                      className="input min-h-[40px] py-1.5"
                    />
                    <button type="button" onClick={submit} disabled={busy || text.trim().length < 2} className="btn btn-dark btn-sm shrink-0">
                      {busy ? <YarnLoader size={16} /> : t("Simpan", "Save")}
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setAdding(true)} className="flex min-h-[40px] w-full items-center gap-2 rounded-[10px] px-3 font-semibold text-berry hover:bg-berry-soft">
                    <Plus size={16} /> {addLabel}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Kotak centang yang nyaman diklik ---------- */
export function Check2({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; hint?: React.ReactNode; disabled?: boolean }) {
  return (
    <label className={cx("relative flex cursor-pointer items-start gap-3 rounded-[12px] px-2 py-2 transition-colors hover:bg-paper-2", disabled && "cursor-not-allowed opacity-50")}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={cx(
          "mt-0.5 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-iris",
          checked ? "border-iris bg-iris text-white" : "border-line-2 bg-white"
        )}
      >
        {checked && <Check size={14} strokeWidth={3.2} />}
      </span>
      <span className="min-w-0">
        <span className="block text-[0.96rem] font-medium leading-snug text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.85rem] text-ink-3">{hint}</span>}
      </span>
    </label>
  );
}

/**
 * Kolom angka yang selalu bisa dikosongkan. Teks yang diketik disimpan apa adanya (mis. "", "1.", "0,5"),
 * nilai angkanya dikirim lewat onChange (null bila kosong). Saat kolom ditinggalkan dan kosong,
 * nilai `fallback` (jika ada) dipakai lagi.
 */
export function NumInput({
  value,
  onChange,
  decimal,
  fallback,
  className,
  ...rest
}: {
  value: number | null | undefined;
  onChange: (n: number | null) => void;
  decimal?: boolean;
  fallback?: number;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">) {
  const show = (n: number | null | undefined) => (n === null || n === undefined || !Number.isFinite(n) ? "" : String(n));
  const [text, setText] = useState(show(value));
  const parse = (t: string) => (t.trim() === "" ? null : Number(t.replace(",", ".")));
  // sinkron bila nilai diubah dari luar (mis. dihitung otomatis), tanpa merusak ketikan yang sedang berjalan
  useEffect(() => {
    const cur = parse(text);
    if ((value ?? null) !== (cur !== null && Number.isFinite(cur) ? cur : null)) setText(show(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      {...rest}
      className={cx("input tabular", className)}
      inputMode={decimal ? "decimal" : "numeric"}
      value={text}
      onChange={(e) => {
        let t = e.target.value.replace(decimal ? /[^0-9.,]/g : /[^0-9]/g, "");
        if (decimal) t = t.replace(/([.,].*)[.,]/g, "$1");
        setText(t);
        const n = parse(t);
        onChange(n !== null && Number.isFinite(n) ? n : null);
      }}
      onBlur={(e) => {
        if (text.trim() === "" && fallback !== undefined) {
          setText(String(fallback));
          onChange(fallback);
        }
        rest.onBlur?.(e);
      }}
    />
  );
}
