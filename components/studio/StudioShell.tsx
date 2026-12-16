"use client";
import { NotificationBell } from "./Notifications";
import { LangToggle, useT } from "@/components/common/Lang";
import type { T } from "@/lib/i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Box,
  Square,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Home,
  Eye,
  Footprints,
  HelpCircle,
  ArrowLeft,
  ArrowRight,
  Lock,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Crown,
  Store,
  ScanEye,
  PersonStanding,
} from "lucide-react";
import { useCamView, setCamView } from "@/lib/client/camview";
import { navList, GROUPS, groupLabel, canEnter, stationFromPath, navOf as navOfId, type StationKey, type NavItem } from "./nav";
import { Logo, Segmented, ToastProvider, cx, YarnLoader, SoundToggle, MusicToggle, StudioMusic, TimeToggle, XmasToggle, SkyClock, Badge } from "@/components/ui";
import { AccessProvider, type ClientAccess } from "./access";
import { logout, leaveDemo } from "@/lib/actions/auth";
import { play } from "@/lib/client/sfx";
import type { Insets, MoveInput } from "./room/Room3D";

const TravelOverlay = dynamic(() => import("@/components/world/TravelOverlay"), { ssr: false });

const Room3D = dynamic(() => import("./room/Room3D"), {
  ssr: false,
  loading: () => <RoomLoading />,
});
function RoomLoading() {
  const t = useT();
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#F3E3DE] text-berry">
      <div className="flex flex-col items-center gap-4">
        <YarnLoader size={40} />
        <p className="font-medium text-ink-2">{t("Menyiapkan ruang kerja…", "Preparing your workspace…")}</p>
      </div>
    </div>
  );
}

export type ShellShop = { name: string; slug: string; published: boolean; easy_mode: boolean };
export type Badges = Partial<Record<StationKey, { text: string; tone: "berry" | "warn" | "teal" | "iris" }>>;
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

function useViewport() {
  const [vp, setVp] = useState({ w: 1440, h: 900, touch: false });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight, touch: window.matchMedia("(pointer: coarse)").matches });
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return vp;
}

export function StudioShell({
  shop,
  access,
  badges,
  notes,
  initialView,
  demo = false,
  children,
}: {
  shop: ShellShop;
  access: ClientAccess;
  badges: Badges;
  notes: number;
  initialView: View | null;
  demo?: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  const [view, setView] = useState<View>(initialView ?? "2d");
  const pathname = usePathname();
  const station = stationFromPath(pathname);

  useEffect(() => {
    if (initialView) return;
    const wide = window.matchMedia("(min-width: 768px)").matches;
    const v: View = wide && webglOk() ? "3d" : "2d";
    setView(v);
    setViewCookie(v);
  }, [initialView]);

  useEffect(() => {
    if (localStorage.getItem("lumelle_easy") === "1" || shop.easy_mode) document.documentElement.dataset.easy = "true";
  }, [shop.easy_mode]);

  const changeView = useCallback((v: View) => {
    if (v === "3d" && !webglOk()) {
      alert(t("Perangkat ini belum mendukung tampilan 3D. Tetap memakai tampilan 2D.", "This device doesn't support the 3D view yet. Staying in the 2D view."));
      return;
    }
    play("toggle");
    setView(v);
    setViewCookie(v);
  }, []);

  const lang = t.lang;
  const items = useMemo(() => navList(lang).filter((n) => canEnter(n, access)), [access, lang]);
  const locked = useMemo(() => navList(lang).filter((n) => !canEnter(n, access)).map((n) => n.key), [access, lang]);
  const [travel, setTravel] = useState(false);
  const startTravel = useCallback(() => setTravel(true), []);
  const editorHref = items.some((n) => n.key === "website") ? "/studio/website" : undefined;

  return (
    <AccessProvider value={access}>
      <ToastProvider>
        <StudioMusic />
        {view === "3d" ? (
          <Shell3D shop={shop} access={access} station={station} items={items} locked={locked} badges={badges} notes={notes} onView={changeView} onTravel={startTravel} traveling={travel}>
            {children}
          </Shell3D>
        ) : (
          <Shell2D shop={shop} access={access} station={station} items={items} badges={badges} onView={changeView} onTravel={startTravel}>
            {children}
          </Shell2D>
        )}
        {demo && <DemoBar staff={access.role !== "owner"} top={view === "3d"} />}
        {travel && <TravelOverlay onClose={() => setTravel(false)} editorHref={editorHref} />}
      </ToastProvider>
    </AccessProvider>
  );
}

/* ---------- Penanda "ruang coba" + jalan pulang ke beranda ---------- */
function DemoBar({ staff, top }: { staff: boolean; top?: boolean }) {
  const t = useT();
  const [min, setMin] = useState(false);
  const [topPx, setTopPx] = useState<number | null>(null);
  useEffect(() => setMin(sessionStorage.getItem("lumelle_demobar") === "min" || top === true), [top]);
  // Di ruang 3D penanda diletakkan tepat di bawah kontrol kanan atas (tingginya diukur),
  // jadi tidak pernah menimpa tombol di ukuran layar apa pun.
  useEffect(() => {
    if (!top) return;
    let ro: ResizeObserver | null = null;
    let raf = 0;
    const measure = () => {
      const el = document.querySelector<HTMLElement>("[data-room-top]");
      if (!el) return;
      if (!ro) {
        ro = new ResizeObserver(measure);
        ro.observe(el);
      }
      const r = el.getBoundingClientRect();
      setTopPx(r.height > 0 ? Math.round(r.bottom + 8) : null);
    };
    const tick = () => {
      measure();
      if (!ro) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [top]);
  // Beri ruang di bawah halaman supaya penanda tidak menutupi isi paling bawah.
  useEffect(() => {
    document.body.style.paddingBottom = top ? "" : min ? "64px" : "92px";
    return () => {
      document.body.style.paddingBottom = "";
    };
  }, [min, top]);
  const toggle = (v: boolean) => {
    setMin(v);
    sessionStorage.setItem("lumelle_demobar", v ? "min" : "");
  };
  return (
    <div
      className={cx(
        "pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-3",
        top ? "demo-top top-[76px] justify-end pr-3" : min ? "bottom-3 justify-end pr-3 sm:bottom-4 sm:pr-5" : "bottom-3 sm:bottom-4 md:justify-start md:pl-6"
      )}
      style={top && topPx !== null ? { top: topPx } : undefined}
    >
      {min ? (
        <button
          onClick={() => toggle(false)}
          className="pointer-events-auto flex items-center gap-2 rounded-full bg-ink/90 py-2 pr-4 pl-2.5 text-[0.85rem] font-semibold text-white shadow-[var(--shadow-3)] backdrop-blur"
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-grad text-[0.7rem]">✦</span>{t(" Mode coba", " Trial mode")}
        </button>
      ) : (
        <div className="pointer-events-auto flex max-w-[560px] items-center gap-3 rounded-[20px] bg-ink/92 p-2 pl-4 text-white shadow-[var(--shadow-3)] backdrop-blur">
          <div className="min-w-0 py-0.5">
            <p className="text-[0.88rem] leading-tight font-semibold">{t("Kamu sedang mencoba ", "You're trying Lumelle ")}{staff ? t("sebagai karyawan", "as a staff member") : t("sebagai pemilik", "as the owner")}</p>
            <p className="text-[0.78rem] leading-snug text-white/70">{t("Data toko contoh milikmu sendiri. Bebas diubah.", "This sample shop data is yours alone. Feel free to change it.")}</p>
          </div>
          <form action={leaveDemo} className="shrink-0">
            <button className="btn btn-sm bg-white text-ink hover:bg-paper" data-sfx="click">
              <Home size={16} /> <span className="hidden sm:inline">{t("Kembali ke", "Back to")}</span>{t(" Beranda", " Home")}
            </button>
          </form>
          <button onClick={() => toggle(true)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white" aria-label={t("Kecilkan penanda mode coba", "Minimise the trial-mode banner")} title={t("Kecilkan", "Minimise")}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- Tombol 3D/2D ---------- */
function ViewToggle({ view, onView, size = "md" }: { view: View; onView: (v: View) => void; size?: "sm" | "md" }) {
  const t = useT();
  return (
    <Segmented
      label={t("Tampilan", "View")}
      size={size}
      value={view}
      onChange={onView}
      options={[
        { value: "3d", label: <><Box size={15} />3D</>, title: t("Ruang kerja 3D", "3D workspace") },
        { value: "2d", label: <><Square size={14} />2D</>, title: t("Tampilan biasa", "Standard view") },
      ]}
    />
  );
}

function RoleChip({ access }: { access: ClientAccess }) {
  const t = useT();
  return access.role === "owner" ? (
    <Badge tone="marigold"><Crown size={13} />{t(" Pemilik", " Owner")}</Badge>
  ) : (
    <Badge tone="iris">{access.title || t("Anggota tim", "Team member")}</Badge>
  );
}

/* ---------- Navigasi daftar fitur (2D & menu HP) ---------- */
function SideNav({
  station,
  items,
  badges,
  onPick,
}: {
  station: StationKey;
  items: NavItem[];
  badges: Badges;
  onPick?: (k: StationKey, e: React.MouseEvent) => void;
}) {
  const t = useT();
  return (
    <nav aria-label={t("Menu studio", "Studio menu")} className="flex flex-col gap-5">
      {GROUPS.map((g) => {
        const list = items.filter((n) => n.group === g);
        if (!list.length) return null;
        return (
          <div key={g}>
            <p className="eyebrow mb-1.5 px-3 text-[0.72rem] text-ink-3">{groupLabel(g, t.lang)}</p>
            <ul className="grid gap-0.5">
              {list.map((n) => {
                const active = n.key === station;
                const b = badges[n.key];
                return (
                  <li key={n.key}>
                    <Link
                      href={n.href}
                      onClick={(e) => onPick?.(n.key, e)}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "group relative flex min-h-[44px] items-center gap-3 rounded-[13px] px-3 py-1.5 transition-colors duration-200",
                        active ? "text-white" : "text-ink-2 hover:bg-ink/[.05] hover:text-ink"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 rounded-[13px] bg-ink shadow-[0_10px_24px_-14px_rgba(36,27,47,.8)]"
                          transition={{ type: "spring", stiffness: 420, damping: 36 }}
                        />
                      )}
                      <span
                        className="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-[10px] transition-transform duration-300 group-hover:scale-105"
                        style={{ background: active ? "rgba(255,255,255,.14)" : `${n.accent}1A`, color: active ? "#fff" : n.accent }}
                      >
                        <n.icon size={17} />
                      </span>
                      <span className="relative z-10 flex-1 truncate text-[0.98rem] font-semibold">{n.label}</span>
                      {b && (
                        <span className={cx("relative z-10 rounded-full px-2 py-0.5 text-[0.75rem] font-bold", active ? "bg-white/20 text-white" : "bg-berry-soft text-berry-deep")}>
                          {b.text.split(" ")[0]}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function ShopCard({ shop, access, onTravel }: { shop: ShellShop; access: ClientAccess; onTravel?: () => void }) {
  const t = useT();
  return (
    <div className="rounded-[16px] border border-line bg-grad-soft p-3.5">
      <p className="truncate font-display text-[1.15rem] leading-tight">{shop.name}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <span className="truncate text-[0.88rem] text-ink-2">{access.name}</span>
        <RoleChip access={access} />
      </div>
      <div className="mt-2.5">
        {shop.published ? (
          <Link href={`/s/${shop.slug}`} target="_blank" className="link-stitch inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-teal">
            <span className="h-2 w-2 rounded-full bg-ok" />{t(" Website terbit ", " Website published ")}<ExternalLink size={13} />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-ink-3">
            <span className="h-2 w-2 rounded-full bg-line-2" />{t(" Website belum terbit", " Website not published")}
          </span>
        )}
      </div>
      {onTravel && (
        <button
          type="button"
          onClick={() => {
            play("whoosh");
            onTravel();
          }}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-[12px] bg-marigold px-3 py-2 text-[0.9rem] font-semibold text-ink transition hover:brightness-105"
        >
          <Store size={16} />{t(" Pergi ke tokomu", " Go to your shop")}
        </button>
      )}
    </div>
  );
}

function LogoutButton({ compact }: { compact?: boolean }) {
  const t = useT();
  return (
    <form action={logout}>
      <button className={cx("flex min-h-[44px] w-full items-center gap-3 rounded-[13px] px-3 text-ink-2 transition-colors hover:bg-bad-soft hover:text-bad", compact && "justify-center px-0")} title={t("Keluar", "Log out")}>
        <LogOut size={19} /> {!compact && <span className="font-semibold">{t("Keluar", "Log out")}</span>}
      </button>
    </form>
  );
}

/* ---------- Panduan pertama kali ---------- */
const TOUR_3D = (t: T) => [
  { t: t("Selamat datang di ruang kerjamu", "Welcome to your workspace"), d: t("Setiap benda di ruangan ini adalah satu fitur. Papan gabus untuk pesanan, rak untuk produk, celengan untuk keuangan, dan seterusnya.", "Every object in this room is a feature. The cork board is for orders, the shelf for products, the piggy bank for finance, and so on.") },
  { t: t("Klik benda, lalu tekan Buka", "Click an object, then press Open"), d: t("Klik benda atau namanya di menu kiri. Kamera mendekat dan muncul kartu penjelasan. Tekan tombol Buka untuk mulai bekerja dengan layar lebar.", "Click an object or its name in the left menu. The camera moves closer and an info card appears. Press Open to start working full-screen.") },
  { t: t("Mau jalan-jalan?", "Want to walk around?"), d: t("Pilih Mode Jalan di pojok kanan atas. Di laptop pakai W A S D atau tombol panah, seret mouse untuk menoleh. Di HP ada tombol arah di layar.", "Choose Walk mode in the top-right corner. On a laptop use W A S D or the arrow keys, and drag the mouse to look around. On a phone there are arrow buttons on screen.") },
  { t: t("Benda bergembok", "Locked objects"), d: t("Benda dengan gembok adalah fitur yang belum dibuka aksesnya untukmu. Pemilik toko bisa membukanya di Kelola Pengguna.", "Objects with a padlock are features you don't have access to yet. The shop owner can unlock them in Manage Users.") },
  { t: t("Lebih suka tampilan biasa?", "Prefer the standard view?"), d: t("Tekan 2D kapan saja. Semua fitur sama persis, hanya tampilannya berupa menu dan halaman biasa.", "Press 2D any time. All features are exactly the same, just shown as a regular menu and pages.") },
];
const TOUR_2D = (t: T) => [
  { t: t("Selamat datang di Lumelle", "Welcome to Lumelle"), d: t("Menu di kiri berisi semua fitur yang boleh kamu buka. Mulai dari Ringkasan untuk melihat keadaan toko hari ini.", "The menu on the left holds every feature you can open. Start with Overview to see how your shop is doing today.") },
  { t: t("Petunjuk di setiap halaman", "Tips on every page"), d: t("Setiap fitur punya kotak \"Cara pakai\" berisi langkah singkat. Bisa dilipat kalau sudah paham.", "Every feature has a \"How to use\" box with short steps. Fold it away once you know your way around.") },
  { t: t("Coba ruang kerja 3D", "Try the 3D workspace"), d: t("Tekan 3D di kanan atas untuk masuk ke ruang kerja. Benda-bendanya mewakili fitur yang sama.", "Press 3D in the top right to enter the workspace. Its objects stand for the same features.") },
];

function Tour({ kind, open, onClose }: { kind: View; open: boolean; onClose: () => void }) {
  const t = useT();
  const steps = kind === "3d" ? TOUR_3D(t) : TOUR_2D(t);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (open) setI(0);
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[85] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/45 backdrop-blur-[3px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label={t("Panduan singkat", "Quick guide")}
            initial={{ y: 20, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            className="relative w-full max-w-[460px] overflow-hidden rounded-[26px] bg-white shadow-[var(--shadow-3)]"
          >
            <div className="bg-grad px-6 pt-6 pb-5 text-white">
              <p className="eyebrow text-white/80">{t("Panduan ", "Guide ")}{i + 1}{t(" dari ", " of ")}{steps.length}</p>
              <h2 className="mt-1.5 font-display text-[1.7rem] leading-tight">{steps[i].t}</h2>
            </div>
            <div className="px-6 py-5">
              <p className="text-[1.02rem] leading-relaxed text-ink-2">{steps[i].d}</p>
              <div className="mt-5 flex items-center gap-1.5">
                {steps.map((_, k) => (
                  <span key={k} className={cx("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-berry" : "w-1.5 bg-line-2")} />
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between gap-3">
                <button className="btn btn-ghost btn-sm" onClick={onClose}>{t("Lewati", "Skip")}</button>
                <div className="flex gap-2">
                  {i > 0 && (
                    <button className="btn btn-soft btn-sm btn-icon" onClick={() => setI(i - 1)} aria-label={t("Sebelumnya", "Previous")}>
                      <ArrowLeft size={17} />
                    </button>
                  )}
                  {i < steps.length - 1 ? (
                    <button className="btn btn-primary btn-sm" onClick={() => setI(i + 1)} data-autofocus>
                      {t("Lanjut ", "Next ")}<ArrowRight size={16} />
                    </button>
                  ) : (
                    <button className="btn btn-primary btn-sm" onClick={onClose}>{t("Mulai", "Start")}</button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Mode jalan: pilih kamera orang ketiga (karakter terlihat) atau orang pertama (POV). */
function CamViewToggle({ label, className }: { label?: boolean; className?: string }) {
  const t = useT();
  const v = useCamView();
  const pov = v === "pertama";
  return (
    <button
      type="button"
      data-sfx="none"
      onClick={() => {
        setCamView(pov ? "ketiga" : "pertama");
        play("toggle");
      }}
      aria-label={pov ? t("Kamera: orang pertama (POV). Ganti ke orang ketiga", "Camera: first person (POV). Switch to third person") : t("Kamera: orang ketiga. Ganti ke orang pertama (POV)", "Camera: third person. Switch to first person (POV)")}
      title={pov ? t("Sudut pandang mata sendiri (POV). Ketuk atau tekan V untuk melihat karakter", "Your own point of view (POV). Tap or press V to see your character") : t("Karakter terlihat dari belakang. Ketuk atau tekan V untuk sudut pandang mata sendiri (POV)", "Character seen from behind. Tap or press V for your own point of view (POV)")}
      className={cx("btn btn-ghost btn-sm border-transparent bg-transparent", label ? "gap-1.5" : "btn-icon", className)}
    >
      {pov ? <ScanEye size={17} /> : <PersonStanding size={17} />}
      {label && <span>{pov ? "POV" : t("Orang ketiga", "Third person")}</span>}
    </button>
  );
}

function useTour(kind: View) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = `lumelle_tour_${kind}`;
    if (!localStorage.getItem(key)) {
      // 3D: tunggu adegan karakter masuk lewat pintu selesai dulu
      const t = setTimeout(() => setOpen(true), kind === "3d" ? 6900 : 700);
      return () => clearTimeout(t);
    }
  }, [kind]);
  const close = () => {
    localStorage.setItem(`lumelle_tour_${kind}`, "1");
    setOpen(false);
  };
  return { open, show: () => setOpen(true), close };
}

/* ================= Tampilan 2D ================= */
function Shell2D({
  shop,
  access,
  station,
  items,
  badges,
  onView,
  onTravel,
  children,
}: {
  shop: ShellShop;
  access: ClientAccess;
  station: StationKey;
  items: NavItem[];
  badges: Badges;
  onView: (v: View) => void;
  onTravel: () => void;
  children: React.ReactNode;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const current = navOfId(station, t.lang);
  const tour = useTour("2d");
  const sidebar = (
    <div className="flex h-full flex-col gap-5 p-4">
      <Link href="/" className="px-2 pt-1.5"><Logo /></Link>
      <ShopCard shop={shop} access={access} onTravel={onTravel} />
      <div className="scroll-soft -mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <SideNav station={station} items={items} badges={badges} onPick={() => setOpen(false)} />
      </div>
      <LogoutButton />
    </div>
  );
  return (
    <div className="bg-aurora min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r border-line bg-white/70 backdrop-blur lg:block">{sidebar}</aside>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/35" onClick={() => setOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[min(300px,86vw)] bg-white shadow-[var(--shadow-3)]"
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
        <div className="sticky top-0 z-30 flex h-[64px] items-center justify-between gap-2 border-b border-line/70 bg-paper/85 px-3 backdrop-blur-md sm:gap-3 sm:px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button className="btn btn-soft btn-icon btn-sm lg:hidden" onClick={() => setOpen(true)} aria-label={t("Buka menu", "Open menu")}>
              <Menu size={19} />
            </button>
            <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-[10px] min-[400px]:grid" style={{ background: `${current.accent}1A`, color: current.accent }}>
              <current.icon size={17} />
            </span>
            <p className="truncate font-semibold text-ink">{current.label}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <NotificationBell />
            <LangToggle compact />
            <ViewToggle view="2d" onView={onView} size="sm" />
            <XmasToggle className="hidden sm:inline-flex" />
            <MusicToggle />
            <SoundToggle className="hidden sm:inline-flex" />
            <button className="btn btn-ghost btn-sm btn-icon" onClick={tour.show} title={t("Panduan singkat", "Quick guide")} aria-label={t("Panduan singkat", "Quick guide")}>
              <HelpCircle size={18} />
            </button>
          </div>
        </div>
        <main className="@container mx-auto w-full max-w-[1240px] px-4 py-7 sm:px-6 md:px-8 md:py-10">{children}</main>
      </div>
      <Tour kind="2d" open={tour.open} onClose={tour.close} />
    </div>
  );
}

/* ================= Tampilan 3D ================= */
function Shell3D({
  shop,
  access,
  station,
  items,
  locked,
  badges,
  notes,
  onView,
  onTravel,
  traveling,
  children,
}: {
  shop: ShellShop;
  access: ClientAccess;
  station: StationKey;
  items: NavItem[];
  locked: StationKey[];
  badges: Badges;
  notes: number;
  onView: (v: View) => void;
  onTravel: () => void;
  traveling: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  const router = useRouter();
  const vp = useViewport();
  // HP miring (landscape): layar lebar tapi pendek. Pakai tata letak HP + navigasi fitur di bawah.
  const phoneLand = vp.touch && vp.h < 560 && vp.w > vp.h;
  const mobile = vp.w < 768 || phoneLand;
  const tour = useTour("3d");
  // pergi ke mall dari tombol di luar ruangan: karakter keluar lewat pintu dulu
  const [exitReq, setExitReq] = useState(0);
  const goShop = useCallback(() => setExitReq((n) => n + 1), []);
  // pulang dari mall: karakter masuk lagi lewat pintu
  const [homeCount, setHomeCount] = useState(0);
  const wasTraveling = useRef(traveling);
  useEffect(() => {
    if (wasTraveling.current && !traveling) setHomeCount((n) => n + 1);
    wasTraveling.current = traveling;
  }, [traveling]);
  // Saat halaman dibuka langsung lewat alamat (mis. /studio/pesanan), panel langsung terbuka.
  const [open, setOpen] = useState(station !== "ringkasan");
  const [card, setCard] = useState<StationKey | null>(null);
  const [lockedCard, setLockedCard] = useState<StationKey | null>(null);
  const [mode, setMode] = useState<"lihat" | "jalan">("lihat");
  const [menu, setMenu] = useState(false);
  const [railHover, setRailHover] = useState(false);
  const flyNext = useRef(false);
  const move = useRef<MoveInput>({ f: 0, s: 0 });
  const quality: "low" | "high" = mobile || vp.w * vp.h < 900_000 ? "low" : "high";
  const lastStation = useRef(station);

  useEffect(() => {
    if (lastStation.current === station) return;
    lastStation.current = station;
    if (flyNext.current) {
      flyNext.current = false;
      setOpen(false);
      setCard(station);
    }
  }, [station]);

  const goStation = (k: StationKey) => {
    setLockedCard(null);
    setMenu(false);
    if (locked.includes(k)) {
      setLockedCard(k);
      setCard(null);
      return;
    }
    if (k === station) {
      setOpen(false);
      setCard(k);
      return;
    }
    flyNext.current = true;
    router.push(navOfId(k).href);
  };

  const openPanel = () => {
    play("open");
    setOpen(true);
    setCard(null);
  };
  const closePanel = () => {
    play("close");
    setOpen(false);
    setCard(station);
  };
  const backToRoom = () => {
    setCard(null);
    setLockedCard(null);
    if (station !== "ringkasan") {
      lastStation.current = "ringkasan";
      router.push("/studio");
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector('[role="dialog"]')) return;
      if (open) closePanel();
      else if (card || lockedCard) backToRoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const railW = 76;
  const showCard = !open && (card || lockedCard);
  const cardKey = (lockedCard ?? card) as StationKey | null;
  const insets: Insets = useMemo(() => {
    if (mode === "jalan") return { top: 0, right: 0, bottom: 0, left: 0 };
    if (phoneLand) return { top: 60, right: showCard ? Math.min(360, vp.w * 0.45) : 8, bottom: showCard ? 8 : 70, left: 8 };
    if (mobile) return { top: 64, right: 8, bottom: showCard ? Math.min(330, vp.h * 0.45) : 92, left: 8 };
    return { top: 76, right: showCard ? 420 : 20, bottom: 70, left: railW + 24 };
  }, [mode, mobile, phoneLand, showCard, vp.h, vp.w]);

  const focus: StationKey | null = open ? station : card ?? (station === "ringkasan" ? null : station);
  useEffect(() => {
    document.body.dataset.panel = open ? "1" : "";
    return () => void (document.body.dataset.panel = "");
  }, [open]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#F3E3DE]">
      <Room3D
        focus={mode === "jalan" ? null : focus}
        mode={mode}
        locked={locked}
        onPick={goStation}
        paused={open || traveling}
        replayIntro={homeCount}
        exitRequest={exitReq}
        insets={insets}
        onTravel={onTravel}
        move={move}
        notes={notes}
        quality={quality}
      />

      {/* Rel navigasi kiri (desktop): ramping, melebar saat disentuh kursor */}
      {!mobile && (
        <aside
          onMouseEnter={() => setRailHover(true)}
          onMouseLeave={() => setRailHover(false)}
          className={cx(
            "absolute top-3 bottom-3 left-3 z-40 flex flex-col overflow-hidden rounded-[24px] border border-white/70 bg-white/80 py-3 shadow-[var(--shadow-3)] backdrop-blur-xl transition-[width] duration-300 ease-[cubic-bezier(.22,1,.36,1)]",
            railHover ? "w-[264px]" : "w-[76px]"
          )}
        >
          <Link href="/" className="flex h-11 shrink-0 items-center gap-3 px-[19px]" title={t("Beranda Lumelle", "Lumelle home")}>
            <Logo size={38} withText={railHover} />
          </Link>
          <div className={cx("mx-3 mt-2 overflow-hidden rounded-[14px] bg-grad-soft transition-all duration-300", railHover ? "max-h-40 p-3 opacity-100" : "max-h-0 p-0 opacity-0")}>
            <p className="truncate font-display text-[1.05rem]">{shop.name}</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="truncate text-[0.85rem] text-ink-2">{access.name}</span>
              <RoleChip access={access} />
            </div>
          </div>
          <nav aria-label={t("Menu studio", "Studio menu")} className="no-scrollbar mt-2 flex-1 overflow-y-auto px-3">
            <ul className="grid gap-1">
              {items.map((n) => {
                const active = n.key === station && (open || card === n.key);
                const b = badges[n.key];
                return (
                  <li key={n.key}>
                    <button
                      onClick={() => goStation(n.key)}
                      title={railHover ? undefined : n.label}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "group relative flex h-[46px] w-full items-center gap-3 rounded-[14px] px-[7px] text-left transition-colors",
                        active ? "bg-ink text-white" : "text-ink-2 hover:bg-ink/[.06] hover:text-ink"
                      )}
                    >
                      <span
                        className="relative grid h-9 w-9 shrink-0 place-items-center rounded-[11px]"
                        style={{ background: active ? "rgba(255,255,255,.15)" : `${n.accent}1F`, color: active ? "#fff" : n.accent }}
                      >
                        <n.icon size={18} />
                        {b && !railHover && <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-berry" />}
                      </span>
                      <span className={cx("min-w-0 flex-1 transition-opacity duration-200", railHover ? "opacity-100" : "opacity-0")}>
                        <span className="block truncate text-[0.95rem] font-semibold leading-tight">{n.label}</span>
                        <span className={cx("block truncate text-[0.78rem]", active ? "text-white/65" : "text-ink-3")}>{n.object}</span>
                      </span>
                      {b && railHover && <span className={cx("rounded-full px-2 py-0.5 text-[0.72rem] font-bold", active ? "bg-white/20" : "bg-berry-soft text-berry-deep")}>{b.text.split(" ")[0]}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="px-3 pt-2">
            <LogoutButton compact={!railHover} />
          </div>
        </aside>
      )}

      {/* Kontrol kanan atas */}
      {!open && (
        <div data-room-top className={cx("absolute z-30 flex items-center gap-2", mobile ? "top-3 right-3 left-3 justify-between" : "top-3 right-3")}>
          {mobile && (
            <button className="btn btn-ghost btn-sm shrink-0 border-white/70 bg-white/85 shadow-[var(--shadow-2)] backdrop-blur-xl max-[389px]:px-2.5" onClick={() => setMenu(true)} aria-label={t("Menu", "Menu")}>
              <Menu size={18} />
              <span className="max-[389px]:hidden">{t("Menu", "Menu")}</span>
            </button>
          )}
          <div className="flex min-w-0 items-center gap-1 rounded-[18px] border border-white/70 bg-white/80 p-1.5 shadow-[var(--shadow-2)] backdrop-blur-xl sm:gap-1.5">
            <Segmented
              label={t("Mode ruangan", "Room mode")}
              size="sm"
              className="shrink-0 flex-nowrap!"
              value={mode}
              onChange={(m) => {
                play("toggle");
                setMode(m);
                setCard(null);
                setLockedCard(null);
              }}
              options={[
                { value: "lihat", label: <><Eye size={15} />{!mobile && t("Lihat semua", "See everything")}</>, title: t("Lihat semua benda dari atas", "See all objects from above") },
                { value: "jalan", label: <><Footprints size={15} />{!mobile && t("Mode jalan", "Walk mode")}</>, title: t("Masuk dan berjalan di ruangan", "Go in and walk around the room") },
              ]}
            />
            {mode === "jalan" && !mobile && <CamViewToggle label />}
            {!mobile && <ViewToggle view="3d" onView={onView} size="sm" />}
            {!mobile && <TimeToggle className="border-transparent bg-transparent" />}
            {!mobile && <XmasToggle className="border-transparent bg-transparent" />}
            <MusicToggle className="border-transparent bg-transparent" />
            {!mobile && <SoundToggle className="border-transparent bg-transparent" />}
            <NotificationBell className="border-transparent bg-transparent" />
            <LangToggle compact className="border-transparent bg-transparent" />
            <button className="btn btn-ghost btn-sm btn-icon border-transparent bg-transparent" onClick={tour.show} title={t("Panduan singkat", "Quick guide")} aria-label={t("Panduan singkat", "Quick guide")}>
              <HelpCircle size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Jam waktu nyata (hanya saat mode waktu nyata) */}
      {!open && !showCard && <SkyClock className={cx("absolute z-20", mobile ? "top-[78px] left-3" : "top-4 left-[100px]")} />}

      {/* HP miring: navigasi fitur di bawah layar */}
      {phoneLand && !open && !showCard && (
        <nav
          aria-label={t("Menu studio", "Studio menu")}
          className={cx(
            "no-scrollbar absolute right-2 bottom-2 z-30 flex gap-1 overflow-x-auto rounded-[18px] border border-white/70 bg-white/85 p-1.5 shadow-[var(--shadow-2)] backdrop-blur-xl",
            mode === "jalan" ? "left-[188px]" : "left-2"
          )}
        >
          {items.map((n) => (
            <button
              key={n.key}
              onClick={() => goStation(n.key)}
              className="relative flex shrink-0 items-center gap-1.5 rounded-[12px] px-2.5 py-1.5 text-[0.82rem] font-semibold text-ink-2 hover:bg-ink/[.06]"
            >
              <span className="grid h-7 w-7 place-items-center rounded-[9px]" style={{ background: `${n.accent}1F`, color: n.accent }}>
                <n.icon size={15} />
              </span>
              {n.label}
              {badges[n.key] && <span className="absolute top-1 left-7 h-2 w-2 rounded-full bg-berry" />}
            </button>
          ))}
        </nav>
      )}

      {/* Petunjuk bawah */}
      <AnimatePresence>
        {!open && !showCard && !phoneLand && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className={cx("pointer-events-none absolute z-30 flex justify-center", mobile ? "right-3 bottom-3 left-3" : "right-4 bottom-4")}
            style={mobile ? undefined : { left: railW + 28 }}
          >
            {mode === "lihat" ? (
              <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-[18px] border border-white/70 bg-white/85 py-2 pr-2 pl-4 shadow-[var(--shadow-2)] backdrop-blur-xl">
                <span className="text-[0.92rem] font-medium text-ink-2">{t("Klik benda untuk mulai.", "Click an object to start.")}</span>
                <button className="btn btn-dark btn-sm" onClick={() => goStation("ringkasan")}>
                  {t("Ringkasan toko ", "Shop overview ")}<ArrowRight size={15} />
                </button>
              </div>
            ) : mobile || vp.touch ? null : (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-[18px] bg-ink/85 px-4 py-2.5 text-[0.9rem] text-white backdrop-blur">
                <span className="flex items-center gap-1.5">
                  {["W", "A", "S", "D"].map((k) => <kbd key={k} className="rounded-md bg-white/15 px-1.5 text-[0.8rem] font-bold">{k}</kbd>)}
                  {t("atau panah: berjalan", "or arrows: walk")}
                </span>
                <span>{t("Seret mouse: menoleh", "Drag mouse: look around")}</span>
                <span className="flex items-center gap-1.5"><kbd className="rounded-md bg-white/15 px-1.5 text-[0.8rem] font-bold">V</kbd>{t(" ganti kamera", " switch camera")}</span>
                <span>{t("Klik benda: buka fitur", "Click an object: open feature")}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tombol arah untuk HP/tablet di mode jalan */}
      {mode === "jalan" && !open && !showCard && (
        <DPad move={move} touch={mobile || vp.touch} compact={phoneLand} raised={!phoneLand && mobile} />
      )}
      {mode === "jalan" && mobile && !open && !showCard && (
        <CamViewToggle
          label
          className={cx(
            "absolute right-3 z-30 !min-h-0 h-10 rounded-full !border-white/80 !bg-white/90 px-3.5 shadow-[var(--shadow-2)] backdrop-blur",
            phoneLand ? "bottom-[68px]" : "bottom-[76px]"
          )}
        />
      )}

      {/* Kartu fitur setelah benda diklik */}
      <AnimatePresence>
        {showCard && cardKey && (
          <FocusCard
            key={cardKey}
            item={navOfId(cardKey, t.lang)}
            locked={!!lockedCard}
            badge={badges[cardKey]}
            mobile={mobile}
            onOpen={openPanel}
            onBack={backToRoom}
          />
        )}
      </AnimatePresence>

      {/* Panel fitur: lebar, menutupi ruangan (ruangan dijeda supaya ringan) */}
      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            aria-label={navOfId(station, t.lang).label}
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.985 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className={cx(
              "absolute z-30 flex flex-col overflow-hidden bg-paper shadow-[var(--shadow-3)]",
              mobile ? "inset-0" : "top-3 right-3 bottom-3 rounded-[26px] border border-white/70"
            )}
            style={mobile ? undefined : { left: railW + 24 }}
          >
            <PanelHeader station={station} items={items} onClose={closePanel} onView={onView} mobile={mobile} onMenu={() => setMenu(true)} />
            <div className="scroll-soft bg-aurora flex-1 overflow-y-auto">
              <motion.div
                key={station}
                className="@container mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-7 md:py-8"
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

      {/* Menu HP */}
      <AnimatePresence>
        {menu && (
          <motion.div className="fixed inset-0 z-[60]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/40" onClick={() => setMenu(false)} />
            <motion.div
              className="absolute inset-x-0 bottom-0 max-h-[86dvh] overflow-y-auto rounded-t-[26px] bg-white p-4 shadow-[var(--shadow-3)]"
              initial={{ y: 60 }}
              animate={{ y: 0 }}
              exit={{ y: 60 }}
            >
              <div className="mb-3 flex items-center justify-between">
                <Logo size={30} />
                <button className="btn btn-soft btn-sm btn-icon" onClick={() => setMenu(false)} aria-label={t("Tutup menu", "Close menu")}>
                  <X size={18} />
                </button>
              </div>
              <ShopCard
                shop={shop}
                access={access}
                onTravel={() => {
                  setMenu(false);
                  goShop();
                }}
              />
              <div className="my-4 flex flex-wrap items-center gap-2">
                <ViewToggle view="3d" onView={onView} size="sm" />
                <SoundToggle />
                <MusicToggle />
                <TimeToggle withLabel />
                <XmasToggle withLabel />
              </div>
              <ul className="grid grid-cols-2 gap-2">
                {items.map((n) => (
                  <li key={n.key}>
                    <button onClick={() => goStation(n.key)} className="flex w-full items-center gap-2.5 rounded-[14px] border border-line bg-paper p-2.5 text-left">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={{ background: `${n.accent}1F`, color: n.accent }}>
                        <n.icon size={18} />
                      </span>
                      <span className="min-w-0 text-[0.92rem] font-semibold leading-tight">{n.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3">
                <LogoutButton />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Tour kind="3d" open={tour.open} onClose={tour.close} />
    </div>
  );
}

function PanelHeader({
  station,
  items,
  onClose,
  onView,
  mobile,
  onMenu,
}: {
  station: StationKey;
  items: NavItem[];
  onClose: () => void;
  onView: (v: View) => void;
  mobile: boolean;
  onMenu: () => void;
}) {
  const t = useT();
  const cur = navOfId(station, t.lang);
  return (
    <div className="flex min-h-[60px] items-center gap-2 border-b border-line bg-white/85 px-3 py-2 backdrop-blur sm:px-5">
      <button className="btn btn-ghost btn-sm shrink-0" onClick={onClose} title={t("Kembali ke ruangan (Esc)", "Back to the room (Esc)")}>
        <ArrowLeft size={17} /> <span className="hidden sm:inline">{t("Ruangan", "Room")}</span>
      </button>
      <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px]" style={{ background: `${cur.accent}1A`, color: cur.accent }}>
        <cur.icon size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold leading-tight">{cur.label}</p>
        <p className="hidden truncate text-[0.8rem] text-ink-3 sm:block">{cur.object}</p>
      </div>
      {!mobile && (
        <nav aria-label={t("Pindah fitur", "Switch feature")} className="no-scrollbar hidden max-w-[52%] items-center gap-1 overflow-x-auto xl:flex">
          {items
            .filter((n) => n.key !== station)
            .map((n) => (
              <Link key={n.key} href={n.href} title={n.label} className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-ink-3 transition-colors hover:bg-paper-2" style={{ color: n.accent }}>
                <n.icon size={17} />
              </Link>
            ))}
        </nav>
      )}
      {mobile ? (
        <button className="btn btn-soft btn-sm btn-icon" onClick={onMenu} aria-label={t("Menu", "Menu")}>
          <Menu size={18} />
        </button>
      ) : (
        <ViewToggle view="3d" onView={onView} size="sm" />
      )}
    </div>
  );
}

function FocusCard({
  item,
  locked,
  badge,
  mobile,
  onOpen,
  onBack,
}: {
  item: NavItem;
  locked: boolean;
  badge?: { text: string; tone: "berry" | "warn" | "teal" | "iris" };
  mobile: boolean;
  onOpen: () => void;
  onBack: () => void;
}) {
  const t = useT();
  return (
    <motion.div
      role="dialog"
      aria-label={item.label}
      initial={mobile ? { y: 80, opacity: 0 } : { x: 40, opacity: 0 }}
      animate={mobile ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }}
      exit={mobile ? { y: 60, opacity: 0 } : { x: 30, opacity: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className={cx(
        "absolute z-30 overflow-hidden bg-white shadow-[var(--shadow-3)]",
        mobile ? "inset-x-2 bottom-2 rounded-[24px]" : "top-1/2 right-4 w-[380px] rounded-[26px]"
      )}
      style={mobile ? undefined : { translate: "0 -50%" }}
    >
      <div className="relative px-5 pt-5 pb-4" style={{ background: `linear-gradient(135deg, ${item.accent}22, ${item.accent}08)` }}>
        <div className="flex items-start gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[15px] text-white shadow-[0_10px_20px_-10px_rgba(0,0,0,.4)]" style={{ background: locked ? "#8c8699" : item.accent }}>
            {locked ? <Lock size={22} /> : <item.icon size={22} />}
          </span>
          <div className="min-w-0">
            <p className="eyebrow text-[0.7rem] text-ink-3">{item.object}</p>
            <h2 className="font-display text-[1.65rem] leading-tight">{item.label}</h2>
          </div>
        </div>
      </div>
      <div className="px-5 pt-3 pb-5">
        {locked ? (
          <p className="text-[0.98rem] leading-relaxed text-ink-2">
            {t("Fitur ini ", "This feature is ")}<b>{t("terkunci", "locked")}</b>{t(" untuk akunmu. Minta pemilik toko membuka aksesnya di ", " for your account. Ask the shop owner to unlock it in ")}<b>{t("Kelola Pengguna", "Manage Users")}</b>.
          </p>
        ) : (
          <>
            <p className="text-[0.98rem] leading-relaxed text-ink-2">{item.what}</p>
            {badge && <Badge tone={badge.tone} className="mt-3">{badge.text}</Badge>}
          </>
        )}
        <div className="mt-5 flex gap-2">
          <button className="btn btn-ghost flex-1" onClick={onBack}>
            <ArrowLeft size={17} />{t(" Kembali", " Back")}
          </button>
          {!locked && (
            <button className="btn btn-primary flex-[1.4]" onClick={onOpen} data-sfx="none" autoFocus>
              <Maximize2 size={17} />{t(" Buka ", " Open ")}{item.label}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function DPad({ move, touch, compact, raised }: { move: React.RefObject<MoveInput>; touch: boolean; compact?: boolean; raised?: boolean }) {
  const t = useT();
  const [hint, setHint] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setHint(false), 5000);
    return () => window.clearTimeout(t);
  }, []);
  if (!touch) return null;
  const bind = (f: number, s: number) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      move.current.f = f || move.current.f;
      move.current.s = s || move.current.s;
    },
    onPointerUp: () => {
      if (f) move.current.f = 0;
      if (s) move.current.s = 0;
    },
    onPointerCancel: () => {
      move.current.f = 0;
      move.current.s = 0;
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  const btn = cx(
    "grid place-items-center rounded-[16px] bg-white/85 text-ink shadow-[var(--shadow-2)] backdrop-blur active:scale-95 active:bg-ink active:text-white select-none touch-none",
    compact ? "h-12 w-12" : "h-14 w-14"
  );
  return (
    <div className={cx("absolute left-3 z-30 select-none", compact ? "bottom-2" : raised ? "bottom-[76px]" : "bottom-5")} data-sfx-off>
      {hint && (
        <p className={cx("mb-2 w-max max-w-[200px] rounded-full bg-ink/75 px-3 py-1 text-[0.8rem] text-white transition-opacity", compact && "absolute bottom-full left-0")}>{t("Seret layar untuk menoleh", "Drag the screen to look around")}</p>
      )}
      <div className="grid grid-cols-3 grid-rows-3 gap-1.5">
        <span />
        <button aria-label={t("Maju", "Forward")} className={btn} {...bind(1, 0)}><ChevronUp size={26} /></button>
        <span />
        <button aria-label={t("Ke kiri", "Left")} className={btn} {...bind(0, -1)}><ChevronLeft size={26} /></button>
        <span />
        <button aria-label={t("Ke kanan", "Right")} className={btn} {...bind(0, 1)}><ChevronRight size={26} /></button>
        <span />
        <button aria-label={t("Mundur", "Back")} className={btn} {...bind(-1, 0)}><ChevronDown size={26} /></button>
        <span />
      </div>
    </div>
  );
}
