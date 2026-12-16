"use client";
import { useT } from "@/components/common/Lang";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ArrowLeft, FastForward, Loader2 } from "lucide-react";
import type { MallShop } from "@/lib/types";
import { getMyMall } from "@/lib/actions/mall";
import { play } from "@/lib/client/sfx";
import { useSky, skyColor, skyNum } from "@/lib/client/daynight";
import { Town, MALL_Z, HOME } from "./Town";
import { ShopCard, Arrows } from "./MallHud";
import { useCardFrac } from "./useCardFrac";

const MallStage = dynamic(() => import("./MallStage"), { ssr: false });

const FLIGHT = 3.6; // detik: singkat & ceria
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Kamera terbang: naik dari atap rumah → lewat perumahan & kota → menukik ke pintu mal. */
function Flight({ onDone, reverse }: { onDone: () => void; reverse?: boolean }) {
  const { camera } = useThree();
  const start = useRef(0);
  const done = useRef(false);
  const cues = useRef([0, 0, 0]);
  const path = useMemo(
    () => ({
      pos: new THREE.CatmullRomCurve3(
        [
          [HOME[0] + 3, 7, HOME[2] + 10],
          [HOME[0] + 2, 32, HOME[2] + 26],
          [6, 62, 0],
          [0, 64, -30],
          [0, 44, -40],
          [0, 24, MALL_Z + 100],
        ].map((p) => new THREE.Vector3(...p)),
        false,
        "centripetal"
      ),
      look: new THREE.CatmullRomCurve3(
        [
          [HOME[0] - 1, 3, HOME[2]],
          [HOME[0], 0, HOME[2] - 4],
          [0, 0, -40],
          [0, 6, -110],
          [0, 13, MALL_Z + 4],
          [0, 12, MALL_Z - 6],
        ].map((p) => new THREE.Vector3(...p)),
        false,
        "centripetal"
      ),
    }),
    []
  );
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    // pakai jam asli: di perangkat lambat, frame dilewati, durasi tetap singkat
    const now = performance.now();
    if (!start.current) start.current = now;
    const u = THREE.MathUtils.clamp((now - start.current) / 1000 / FLIGHT, 0, 1);
    // dua "dorongan" ala sinematik: cepat naik, melayang, lalu menukik (dibalik saat pulang)
    const k = reverse ? 1 - smooth(u) : smooth(u);
    camera.position.copy(path.pos.getPoint(k));
    camera.lookAt(path.look.getPoint(k, tmp));
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = 50 + Math.sin(Math.PI * u) * 12;
    cam.updateProjectionMatrix();
    // suara perjalanan: lepas landas → angin di atas kota → menukik
    if (!cues.current[0]) {
      cues.current[0] = 1;
      play("takeoff");
    }
    if (u > 0.28 && !cues.current[1]) {
      cues.current[1] = 1;
      play("fly");
    }
    if (u > 0.74 && !cues.current[2]) {
      cues.current[2] = 1;
      play("whoosh");
    }
    if (u >= 1 && !done.current) {
      done.current = true;
      onDone();
    }
  });
  return null;
}

export default function TravelOverlay({ onClose, editorHref }: { onClose: () => void; editorHref?: string }) {
  const t = useT();
  const [phase, setPhase] = useState<"fly" | "mall" | "back">("fly");
  const [flash, setFlash] = useState(0);
  const [data, setData] = useState<{ shops: MallShop[]; index: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [idx, setIdx] = useState(0);
  const [show, setShow] = useState(false);
  const sky = useSky();
  const night = sky.night;
  const skyBg = skyColor(sky, "#BFE4FF", "#0B1230", "#FFA77E", 0.6);
  const [settled, setSettled] = useState(false);
  const flightDone = useRef(false);
  const { ref: cardRef, frac } = useCardFrac();

  useEffect(() => {
    let live = true;
    getMyMall()
      .then((d) => {
        if (!live) return;
        if (!d) return setFailed(true);
        setData(d);
        setIdx(d.index);
      })
      .catch(() => live && setFailed(true));
    requestAnimationFrame(() => setShow(true));
    return () => {
      live = false;
    };
  }, []);

  const toMall = () => {
    if (phase === "mall") return;
    flightDone.current = true;
    setFlash((f) => f + 1);
    play("arrive");
    setPhase("mall");
  };

  // pulang: dari mal terbang balik ke atap rumah, lalu ruang kerja muncul lagi
  const leave = () => {
    if (phase === "mall") {
      setFlash((f) => f + 1);
      play("whoosh");
      setPhase("back");
    } else onClose();
  };
  const home = () => {
    play("home");
    setShow(false);
    window.setTimeout(onClose, 450);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
      if (phase !== "mall" || !data) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const go = (d: number) => {
    if (!data) return;
    const n = idx + d;
    if (n < 0 || n >= data.shops.length) return;
    play("whoosh");
    setIdx(n);
  };

  const shop = data?.shops[idx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Perjalanan ke tokomu", "Trip to your shop")}
      className={"fixed inset-0 z-[80] overflow-hidden transition-opacity duration-500 " + (show ? "opacity-100" : "opacity-0")}
      style={{ background: skyBg }}
    >
      {phase !== "mall" ? (
        <>
          <Canvas
            dpr={Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 1.5)}
            camera={{ fov: 50, near: 0.5, far: 1000, position: [0, 24, MALL_Z + 100] }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
          >
            <color attach="background" args={[skyBg]} />
            <fog attach="fog" args={[skyColor(sky, "#D3ECFF", "#141C3D", "#FFB58C", 0.6), 150, 560]} />
            <hemisphereLight args={[skyColor(sky, "#FFFFFF", "#8E9EE0", "#FFC9A0", 0.5), skyColor(sky, "#E9F1DC", "#2A3042"), skyNum(sky, 1.5, 0.62)]} />
            <ambientLight intensity={skyNum(sky, 0.25, 0.18)} color={skyColor(sky, "#FFFFFF", "#B5C0FF")} />
            <directionalLight position={night ? [-90, 140, -120] : [60, 120, 40]} intensity={skyNum(sky, 1.8, 0.55)} color={skyColor(sky, "#FFF3DC", "#B4C6FF", "#FF9A55", 0.75)} />
            <Suspense fallback={null}>
              <Town />
            </Suspense>
            <Flight key={phase} reverse={phase === "back"} onDone={phase === "back" ? home : toMall} />
          </Canvas>
          {/* bingkai lembut supaya terasa sinematik tapi tetap cerah */}
          <div className={"pointer-events-none absolute inset-0 " + (night ? "shadow-[inset_0_0_140px_rgba(5,8,30,.6)]" : "shadow-[inset_0_0_120px_rgba(255,255,255,.55)]")} />
          <div className="pointer-events-none absolute top-[72px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full sm:top-5 bg-white/85 px-4 py-2 text-[0.92rem] font-semibold text-ink shadow-lg backdrop-blur">
            {phase === "back" ? t("Pulang ke ruang kerja…", "Heading back to the workspace…") : t("Menuju tokomu di Plaza Kriya…", "Heading to your shop in Plaza Kriya…")}
          </div>
          <button
            type="button"
            onClick={phase === "back" ? home : toMall}
            className="absolute right-4 bottom-5 inline-flex items-center gap-2 rounded-full bg-ink/80 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-ink"
          >
            {t("Lewati ", "Skip ")}<FastForward size={16} />
          </button>
        </>
      ) : (
        <div className="absolute inset-0 bg-[#F6EFE7]">
          {data && <MallStage shops={data.shops} index={idx} bottomFrac={frac} intro onSettled={() => setSettled(true)} />}
          {!data && !failed && (
            <div className="absolute inset-0 grid place-items-center text-ink-2">
              <Loader2 className="animate-spin" />
            </div>
          )}
          {failed && (
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-ink-2">{t("Tokonya belum bisa dimuat. Coba lagi sebentar ya.", "The shop can't be loaded yet. Please try again in a moment.")}</div>
          )}
          {data && (
            <div className={"transition-opacity duration-500 " + (settled ? "opacity-100" : "opacity-0")}>
              <Arrows onPrev={() => go(-1)} onNext={() => go(1)} canPrev={idx > 0} canNext={idx < data.shops.length - 1} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pb-[max(16px,env(safe-area-inset-bottom))]">
                {shop && <ShopCard key={shop.slug} ref={cardRef} shop={shop} editorHref={shop.own ? editorHref : undefined} />}
              </div>
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={leave}
        className="absolute top-4 left-4 z-30 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/90 px-4 py-2.5 text-sm font-semibold text-ink shadow-lg backdrop-blur transition hover:bg-white"
      >
        <ArrowLeft size={16} />{t(" Kembali ke ruang kerja", " Back to the workspace")}
      </button>
      {flash > 0 && <div key={flash} className="pointer-events-none absolute inset-0 z-40 bg-white opacity-0 animate-[travel-flash_.7s_ease-out]" />}
    </div>
  );
}
