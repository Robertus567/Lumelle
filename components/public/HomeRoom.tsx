"use client";
import { useT } from "@/components/common/Lang";
import type { T } from "@/lib/i18n";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, MousePointerClick, RotateCcw, UserRound, BadgeCheck } from "lucide-react";
import { navList, navOf, type StationKey } from "@/components/studio/nav";
import { startDemo } from "@/lib/actions/auth";
import { YarnLoader, TimeToggle, XmasToggle, SkyClock, cx } from "@/components/ui";
import { play } from "@/lib/client/sfx";
import type { Insets, MoveInput } from "@/components/studio/room/Room3D";

const Room3D = dynamic(() => import("@/components/studio/room/Room3D"), {
  ssr: false,
  loading: () => <RoomLoading />,
});
function RoomLoading() {
  const t = useT();
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="flex flex-col items-center gap-3 text-berry">
        <YarnLoader size={36} />
        <p className="text-[0.95rem] font-medium text-ink-2">{t("Menata ruang kerja…", "Arranging the workspace…")}</p>
      </div>
    </div>
  );
}

/** Contoh singkat apa yang bisa dicoba di tiap benda (data toko contoh "Looma"). */
const TRY = (t: T): Record<StationKey, string> => ({
  ringkasan: t("Lihat pesanan, tugas, stok, dan uang hari ini dalam satu layar.", "See today's orders, tasks, stock, and money on one screen."),
  pesanan: t("Ada 6 pesanan contoh. Coba geser tahapnya atau tempel chat WhatsApp jadi pesanan.", "There are 6 sample orders. Try moving their stage or pasting a WhatsApp chat to turn it into an order."),
  produk: t("Rak berisi 6 karya. Coba tambah produk baru, AI bantu menulis deskripsinya.", "The shelf holds 6 pieces. Try adding a new product; AI helps write the description."),
  harga: t("Hitung harga Boneka Beruang: bahan, jam kerja, dan untung dihitung otomatis.", "Work out the price of the Teddy Bear: materials, work hours, and profit are calculated automatically."),
  persediaan: t("Ada bahan yang hampir habis. Coba catat pembelian, otomatis masuk Keuangan.", "Some materials are running low. Try recording a purchase; it goes straight into Finance."),
  keuangan: t("Riwayat uang setahun penuh. Coba filter 7 hari, 1 bulan, atau 1 tahun.", "A full year of money history. Try filtering 7 days, 1 month, or 1 year."),
  website: t("Ubah website toko dengan seret-lepas, lalu lihat hasilnya di HP dan laptop.", "Edit the shop website with drag and drop, then see it on phone and laptop."),
  tugas: t("Bagi pesanan 20 gantungan kunci ke Sari dan Dimas, lalu lihat rekapnya.", "Split an order of 20 keychains between Sari and Dimas, then see the summary."),
  pengguna: t("Buat akun karyawan dan centang fitur apa saja yang boleh mereka buka.", "Create staff accounts and tick which features they can open."),
  pengaturan: t("Ubah profil toko, jam kerja, ukuran huruf, dan suara.", "Change the shop profile, working hours, text size, and sound."),
});

function webglOk() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function HomeRoom({ fallback }: { fallback: React.ReactNode }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [gl, setGl] = useState<boolean | null>(null);
  const [focus, setFocus] = useState<StationKey | null>(null);
  const [size, setSize] = useState({ w: 1000, h: 560 });
  const [going, setGoing] = useState<string | null>(null);
  const move = useRef<MoveInput>({ f: 0, s: 0 });

  useEffect(() => {
    setGl(webglOk());
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setOnScreen(e.isIntersecting);
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: "300px 0px" }
    );
    io.observe(el);
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  const wide = size.w >= 760;
  const insets: Insets = useMemo(
    () =>
      focus
        ? wide
          ? { top: 24, right: 380, bottom: 24, left: 24 }
          : { top: 16, right: 12, bottom: 236, left: 12 }
        : { top: wide ? 30 : 56, right: 12, bottom: wide ? 70 : 96, left: 12 },
    [focus, wide]
  );

  const item = focus ? navOf(focus, t.lang) : null;

  return (
    <div
      ref={box}
      className="relative h-[560px] overflow-hidden rounded-[30px] bg-[#F3E3DE] shadow-[0_40px_80px_-40px_rgba(20,10,30,.7)] ring-1 ring-white/20 sm:h-[600px] lg:h-[640px]"
    >
      {gl === false ? (
        <div className="grid h-full place-items-center p-6">{fallback}</div>
      ) : (
        near && (
          <Room3D
            focus={focus}
            mode="lihat"
            locked={[]}
            onPick={(k) => setFocus((f) => (f === k ? f : k))}
            paused={!onScreen}
            insets={insets}
            move={move}
            notes={4}
            quality="low"
            embed
          />
        )
      )}

      {gl !== false && (
        <div className="absolute top-3 left-3 z-30 flex items-center gap-2">
          <TimeToggle className="!min-h-0 h-10 w-10 rounded-full border-white/80 bg-white/90 shadow-[var(--shadow-2)] backdrop-blur" />
          <XmasToggle className="!min-h-0 h-10 w-10 rounded-full border-white/80 bg-white/90 shadow-[var(--shadow-2)] backdrop-blur" />
          <SkyClock />
        </div>
      )}

      {/* Petunjuk saat belum memilih */}
      <AnimatePresence>
        {!focus && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="pointer-events-none absolute inset-x-0 top-16 z-20 flex justify-center px-3 lg:top-3"
          >
            <p className="flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-[0.9rem] font-semibold text-ink shadow-[var(--shadow-2)]">
              <MousePointerClick size={16} className="text-berry" />{t(" Klik benda mana saja untuk mencobanya", " Click any object to try it")}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {!focus && (
        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-center gap-2 bg-gradient-to-t from-[#2a1830]/55 to-transparent p-4 pt-10">
          <DemoButton next="/studio" as="o" going={going} setGoing={setGoing} className="btn-primary">
            {t("Masuk ke ruang coba ", "Enter the trial room ")}<ArrowRight size={18} />
          </DemoButton>
          <DemoButton next="/studio" as="m" going={going} setGoing={setGoing} className="border border-white/60 bg-white/15 text-white backdrop-blur hover:bg-white/25">
            <UserRound size={17} />{t(" Coba sebagai karyawan", " Try as a staff member")}
          </DemoButton>
        </div>
      )}

      {/* Kartu fitur terpilih */}
      <AnimatePresence>
        {item && (
          <motion.aside
            key={item.key}
            initial={wide ? { opacity: 0, x: 24 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={wide ? { opacity: 0, x: 24 } : { opacity: 0, y: 24 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={cx(
              "absolute z-30 rounded-[24px] bg-white text-ink shadow-[var(--shadow-3)]", wide ? "p-5" : "p-4",
              wide ? "top-1/2 right-5 w-[340px] -translate-y-1/2" : "inset-x-3 bottom-3"
            )}
          >
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] text-white" style={{ background: item.accent }}>
                <item.icon size={21} />
              </span>
              <div className="min-w-0">
                <p className="text-[0.8rem] font-semibold tracking-wide text-ink-3 uppercase">{item.object}</p>
                <h3 className="font-display text-[1.45rem] leading-tight">{item.label}</h3>
              </div>
            </div>
            {wide && <p className="mt-3 text-[0.98rem] leading-relaxed text-ink-2">{item.what}</p>}
            <p className="mt-3 flex gap-2 rounded-[14px] bg-paper-2 p-3 text-[0.9rem] leading-snug text-ink-2">
              <BadgeCheck size={17} className="mt-0.5 shrink-0 text-teal" />
              <span>{TRY(t)[item.key]}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <DemoButton next={item.href} as="o" going={going} setGoing={setGoing} className="btn-primary flex-1">
                {t("Coba ", "Try ")}{item.label} <ArrowRight size={17} />
              </DemoButton>
              <button
                className="btn btn-ghost btn-icon"
                onClick={() => {
                  play("close");
                  setFocus(null);
                }}
                aria-label={t("Lihat seluruh ruangan", "See the whole room")}
                title={t("Lihat seluruh ruangan", "See the whole room")}
              >
                <RotateCcw size={18} />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-9 gap-1">
              {navList(t.lang).filter((n) => n.key !== item.key)
                .slice(0, 9)
                .map((n) => (
                  <button
                    key={n.key}
                    onClick={() => {
                      play("focus");
                      setFocus(n.key);
                    }}
                    className="grid aspect-square w-full place-items-center rounded-[9px] transition-transform hover:scale-110"
                    style={{ background: `${n.accent}1A`, color: n.accent }}
                    title={n.label}
                    aria-label={t(`Lihat ${n.label}`, `See ${n.label}`)}
                  >
                    <n.icon size={16} />
                  </button>
                ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {going && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-[#2a1830]/55 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 rounded-[22px] bg-white px-7 py-6 text-center shadow-[var(--shadow-3)]">
            <YarnLoader size={34} className="text-berry" />
            <p className="font-semibold">{t("Menyiapkan toko contoh untukmu…", "Setting up a sample shop for you…")}</p>
            <p className="max-w-[260px] text-[0.88rem] text-ink-2">{t("Semua data milikmu sendiri, bebas diubah. Ada tombol untuk kembali ke Beranda.", "All the data is yours alone, change it freely. There's a button to go back Home.")}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function DemoButton({
  next,
  as,
  going,
  setGoing,
  className,
  children,
}: {
  next: string;
  as: "o" | "m";
  going: string | null;
  setGoing: (v: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={startDemo} onSubmit={() => setGoing(next)} className={cx("flex", className?.includes("flex-1") && "flex-1")}>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="as" value={as} />
      <button className={cx("btn w-full", className)} disabled={!!going} data-sfx="click">
        {children}
      </button>
    </form>
  );
}
