"use client";
import { useEffect, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Box, Square, ExternalLink, LogOut, Menu, X, Type, Eye } from "lucide-react";
import { NAV, stationFromPath, type StationKey } from "./nav";
import { Logo, Segmented, ToastProvider, cx, YarnLoader } from "@/components/ui";
import { logout } from "@/lib/actions/auth";
import { setEasyMode } from "@/lib/actions/studio";

const Room3D = dynamic(() => import("./Room3D"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 grid place-items-center bg-paper text-coral">
      <div className="flex flex-col items-center gap-4">
        <YarnLoader size={40} />
        <p className="font-medium text-ink-2">Menyiapkan ruang kerja…</p>
      </div>
    </div>
  ),
});

type ShellShop = { name: string; slug: string; published: boolean; easy_mode: boolean; ownerName: string };
type View = "3d" | "2d";

function setViewCookie(v: View) {
  document.cookie = `lumelle_view=${v}; path=/; max-age=31536000; samesite=lax`;
}

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function StudioShell({
  shop,
  initialView,
  children,
}: {
  shop: ShellShop;
  initialView: View | null;
  children: React.ReactNode;
}) {
  const [view, setView] = useState<View>(initialView ?? "2d");
  const [easy, setEasy] = useState(shop.easy_mode);
  const [, start] = useTransition();
  const pathname = usePathname();
  const station = stationFromPath(pathname);

  useEffect(() => {
    if (initialView) return;
    const wide = window.matchMedia("(min-width: 1100px)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v: View = wide && !calm && webglOk() ? "3d" : "2d";
    setView(v);
    setViewCookie(v);
  }, [initialView]);

  useEffect(() => {
    document.documentElement.dataset.easy = String(easy);
  }, [easy]);

  const changeView = (v: View) => {
    if (v === "3d" && !webglOk()) {
      alert("Perangkat ini belum mendukung tampilan 3D. Tetap memakai tampilan 2D.");
      return;
    }
    setView(v);
    setViewCookie(v);
  };
  const toggleEasy = () => {
    const next = !easy;
    setEasy(next);
    start(() => void setEasyMode(next));
  };

  const controls = (
    <div className="flex items-center gap-2.5">
      <Segmented
        label="Tampilan"
        value={view}
        onChange={changeView}
        options={[
          { value: "3d", label: <><Box size={16} />3D</> },
          { value: "2d", label: <><Square size={15} />2D</> },
        ]}
      />
      <button
        onClick={toggleEasy}
        aria-pressed={easy}
        title="Mode Mudah: huruf dan tombol lebih besar"
        className={cx("btn btn-sm", easy ? "btn-dark" : "btn-ghost")}
      >
        <Type size={17} />
        <span className="hidden xl:inline">Mode Mudah</span>
      </button>
    </div>
  );

  return (
    <ToastProvider>
      {view === "3d" ? (
        <Shell3D shop={shop} station={station} controls={controls}>
          {children}
        </Shell3D>
      ) : (
        <Shell2D shop={shop} station={station} controls={controls}>
          {children}
        </Shell2D>
      )}
    </ToastProvider>
  );
}

/* ---------- Navigasi samping (dipakai 2D & 3D) ---------- */
function SideNav({ station, glass, onNavigate, show3dHints }: { station: StationKey; glass?: boolean; onNavigate?: () => void; show3dHints?: boolean }) {
  const groups = ["Kelola", "Jual & bareng", "Akun"] as const;
  return (
    <nav aria-label="Menu studio" className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g}>
          <p className={cx("mb-2 px-3 text-[0.8125rem] font-bold uppercase tracking-[0.14em]", glass ? "text-ink-3" : "text-ink-3")}>{g}</p>
          <ul className="grid gap-1">
            {NAV.filter((n) => n.group === g).map((n) => {
              const active = n.key === station;
              return (
                <li key={n.key}>
                  <Link
                    href={n.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "group relative flex min-h-[46px] items-center gap-3 rounded-2xl px-3 py-1.5 transition-colors duration-300",
                      active ? "text-paper" : "text-ink-2 hover:bg-ink/[.05] hover:text-ink"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={glass ? "nav-pill-3d" : "nav-pill-2d"}
                        className="absolute inset-0 rounded-2xl bg-ink shadow-[0_10px_24px_-14px_rgba(30,36,51,.8)]"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <n.icon size={20} className="relative z-10 shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <span className="relative z-10 flex flex-col leading-tight">
                      <span className="text-[1rem] font-semibold">{n.label}</span>
                      {show3dHints && (
                        <span className={cx("text-[0.8125rem] font-medium", active ? "text-paper/70" : "text-ink-3")}>{n.hint}</span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function ShopCard({ shop }: { shop: ShellShop }) {
  return (
    <div className="rounded-2xl border border-line bg-paper-2/70 p-4">
      <p className="truncate font-display text-[1.15rem] font-semibold">{shop.name}</p>
      <p className="mt-0.5 truncate text-[0.9375rem] text-ink-2">{shop.ownerName}</p>
      <div className="mt-3 flex items-center gap-2">
        {shop.published ? (
          <Link href={`/s/${shop.slug}`} target="_blank" className="link-stitch inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-sea">
            <span className="h-2 w-2 rounded-full bg-ok" /> Website terbit <ExternalLink size={14} />
          </Link>
        ) : (
          <Link href="/studio/website" className="link-stitch inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-ink-2">
            <span className="h-2 w-2 rounded-full bg-line-2" /> Website belum terbit
          </Link>
        )}
      </div>
    </div>
  );
}

/* ---------- Tampilan 2D ---------- */
function Shell2D({
  shop,
  station,
  controls,
  children,
}: {
  shop: ShellShop;
  station: StationKey;
  controls: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const current = NAV.find((n) => n.key === station)!;
  const sidebar = (
    <div className="flex h-full flex-col gap-7 p-5">
      <Link href="/" className="px-2 pt-1"><Logo /></Link>
      <ShopCard shop={shop} />
      <div className="scroll-soft -mx-1 flex-1 overflow-y-auto px-1">
        <SideNav station={station} onNavigate={() => setOpen(false)} />
      </div>
      <form action={logout}>
        <button className="flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3 text-ink-2 transition-colors hover:bg-bad-soft hover:text-bad">
          <LogOut size={20} /> <span className="font-semibold">Keluar</span>
        </button>
      </form>
    </div>
  );
  return (
    <div className="paper-grain min-h-dvh lg:grid lg:grid-cols-[288px_1fr]">
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-card/70 backdrop-blur lg:block">{sidebar}</aside>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/30" onClick={() => setOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[300px] bg-card shadow-[var(--shadow-3)]"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
            >
              {sidebar}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-line/70 bg-paper/85 px-5 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <button className="btn btn-soft btn-icon lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
              <Menu size={20} />
            </button>
            <p className="font-semibold text-ink-2">
              Studio <span className="mx-1.5 text-ink-3">/</span> <span className="text-ink">{current.label}</span>
            </p>
          </div>
          <div className="hidden sm:block">{controls}</div>
        </div>
        <main className="@container mx-auto w-full max-w-6xl px-5 py-10 md:px-8 md:py-12">
          <div className="mb-8 sm:hidden">{controls}</div>
          {children}
        </main>
      </div>
    </div>
  );
}

/* ---------- Tampilan 3D ---------- */
function Shell3D({
  shop,
  station,
  controls,
  children,
}: {
  shop: ShellShop;
  station: StationKey;
  controls: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const current = NAV.find((n) => n.key === station)!;
  const [panelOpen, setPanelOpen] = useState(true);
  const [vw, setVw] = useState(1440);
  useEffect(() => setPanelOpen(true), [station]);
  useEffect(() => {
    const on = () => setVw(window.innerWidth);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && panelOpen && !document.querySelector('[role="dialog"]')) setPanelOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const sidebarW = 296;
  const panelW = current.wide ? Math.max(560, vw - sidebarW - 48) : Math.min(720, Math.max(520, vw * 0.46));
  const showPanel = panelOpen;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[radial-gradient(120%_80%_at_70%_20%,#fbf6ee_0%,#efe5d5_60%,#e6d8c3_100%)]">
      <Room3D
        focus={station}
        onSelect={(k) => router.push(NAV.find((n) => n.key === k)!.href)}
        leftInset={sidebarW + 16}
        rightInset={showPanel ? panelW + 24 : 24}
      />

      {/* Sidebar mengambang */}
      <aside className="absolute top-4 bottom-4 left-4 z-20 flex w-[280px] flex-col gap-4 rounded-[28px] border border-white/60 bg-paper/80 p-4 shadow-[var(--shadow-3)] backdrop-blur-xl">
        <Link href="/" className="px-2 pt-1"><Logo /></Link>
        <ShopCard shop={shop} />
        <div className="scroll-soft -mx-1 flex-1 overflow-y-auto px-1">
          <SideNav station={station} glass show3dHints />
        </div>
        <form action={logout}>
          <button className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3 text-ink-2 transition-colors hover:bg-bad-soft hover:text-bad">
            <LogOut size={19} /> <span className="font-semibold">Keluar</span>
          </button>
        </form>
      </aside>

      {/* Kontrol atas: mengambang di ruang kosong, atau masuk ke kepala panel saat panel lebar */}
      {!(showPanel && current.wide) && (
        <div className="absolute top-4 z-20 flex items-center gap-3" style={{ left: sidebarW + 16 }}>
          <div className="rounded-full border border-white/60 bg-paper/80 p-1.5 shadow-[var(--shadow-2)] backdrop-blur-xl">{controls}</div>
        </div>
      )}

      {!showPanel && (
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => setPanelOpen(true)}
          className="btn btn-dark absolute right-6 bottom-6 z-20 shadow-[var(--shadow-3)]"
        >
          <Eye size={18} /> Buka panel {current.label}
        </motion.button>
      )}

      {/* Panel fitur */}
      <AnimatePresence>
        {showPanel && (
          <motion.section
            key="panel"
            aria-label={current.label}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ type: "spring", stiffness: 260, damping: 32, delay: 0.12 }}
            className="absolute top-4 right-4 bottom-4 z-30 flex flex-col overflow-hidden rounded-[28px] border border-white/60 bg-paper/[.94] shadow-[var(--shadow-3)] backdrop-blur-xl"
            style={{ width: panelW }}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line/80 px-6 py-3.5">
              <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink-2">
                <current.icon size={18} className="text-coral" />
                Ruang kerja <span className="text-ink-3">/</span> <span className="text-ink">{current.label}</span>
              </p>
              {current.wide && <div className="ml-auto">{controls}</div>}
              <button className="btn btn-ghost btn-sm" onClick={() => setPanelOpen(false)} title="Sembunyikan panel (Esc)">
                <X size={17} /> Lihat ruangan
              </button>
            </div>
            <div className="scroll-soft flex-1 overflow-y-auto px-6 py-8 md:px-8">
              <motion.div
                key={station}
                className="@container"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                {children}
              </motion.div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
