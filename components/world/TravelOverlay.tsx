"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ArrowLeft, FastForward, Loader2 } from "lucide-react";
import type { MallShop } from "@/lib/types";
import { getMyMall } from "@/lib/actions/mall";
import { play } from "@/lib/client/sfx";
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
          [HOME[0] + 7, 6, HOME[2] + 14],
          [HOME[0] + 9, 34, HOME[2] + 30],
          [4, 58, 4],
          [0, 62, -50],
          [0, 40, -100],
          [0, 12, MALL_Z + 34],
        ].map((p) => new THREE.Vector3(...p)),
        false,
        "centripetal"
      ),
      look: new THREE.CatmullRomCurve3(
        [
          [HOME[0], 4, HOME[2]],
          [HOME[0], 0, HOME[2] - 2],
          [0, 0, -30],
          [0, 0, -95],
          [0, 4, MALL_Z],
          [0, 8, MALL_Z + 10],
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
    const u = Math.min(1, (now - start.current) / 1000 / FLIGHT);
    // dua "dorongan" ala sinematik: cepat naik, melayang, lalu menukik (dibalik saat pulang)
    const k = reverse ? 1 - smooth(u) : smooth(u);
    camera.position.copy(path.pos.getPoint(k));
    camera.lookAt(path.look.getPoint(k, tmp));
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = 50 + Math.sin(Math.PI * u) * 12;
    cam.updateProjectionMatrix();
    if (u > 0.36 && !cues.current[0]) {
      cues.current[0] = 1;
      play("whoosh");
    }
    if (u > 0.68 && !cues.current[1]) {
      cues.current[1] = 1;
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
  const [phase, setPhase] = useState<"fly" | "mall" | "back">("fly");
  const [flash, setFlash] = useState(0);
  const [data, setData] = useState<{ shops: MallShop[]; index: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [idx, setIdx] = useState(0);
  const [show, setShow] = useState(false);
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
    play("chime");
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
      aria-label="Perjalanan ke tokomu"
      className={"fixed inset-0 z-[80] overflow-hidden bg-[#CFEAFF] transition-opacity duration-500 " + (show ? "opacity-100" : "opacity-0")}
    >
      {phase !== "mall" ? (
        <>
          <Canvas
            dpr={Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio, 1.5)}
            camera={{ fov: 50, near: 0.5, far: 900, position: [0, 12, MALL_Z + 34] }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
          >
            <color attach="background" args={["#BFE4FF"]} />
            <fog attach="fog" args={["#D3ECFF", 110, 420]} />
            <hemisphereLight args={["#FFFFFF", "#E9F1DC", 1.5]} />
            <ambientLight intensity={0.25} />
            <directionalLight position={[60, 120, 40]} intensity={1.8} color="#FFF3DC" />
            <Suspense fallback={null}>
              <Town />
            </Suspense>
            <Flight key={phase} reverse={phase === "back"} onDone={phase === "back" ? home : toMall} />
          </Canvas>
          {/* bingkai lembut supaya terasa sinematik tapi tetap cerah */}
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_rgba(255,255,255,.55)]" />
          <div className="pointer-events-none absolute top-[72px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full sm:top-5 bg-white/85 px-4 py-2 text-[0.92rem] font-semibold text-ink shadow-lg backdrop-blur">
            {phase === "back" ? "Pulang ke ruang kerja…" : "Menuju tokomu di Plaza Kriya…"}
          </div>
          <button
            type="button"
            onClick={phase === "back" ? home : toMall}
            className="absolute right-4 bottom-5 inline-flex items-center gap-2 rounded-full bg-ink/80 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-ink"
          >
            Lewati <FastForward size={16} />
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
            <div className="absolute inset-0 grid place-items-center p-6 text-center text-ink-2">Tokonya belum bisa dimuat. Coba lagi sebentar ya.</div>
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
        <ArrowLeft size={16} /> Kembali ke ruang kerja
      </button>
      {flash > 0 && <div key={flash} className="pointer-events-none absolute inset-0 z-40 bg-white opacity-0 animate-[travel-flash_.7s_ease-out]" />}
    </div>
  );
}
