"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useSky, skyColor, skyNum, useXmas } from "@/lib/client/daynight";
import { ChristmasTree, Gifts, LightString, Snow } from "./xmas";
import type { MallShop } from "@/lib/types";
import { Storefront, SHOP_W } from "./Storefront";
import { useCanvasTex } from "./tex";

export const SPACING = 11.5;
const FOV = 36;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Jarak kamera supaya etalase pas di layar, apa pun rasio layarnya. */
function fit(aspect: number, bottomFrac: number) {
  const tv = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const wantW = aspect < 0.8 ? 7.0 : SHOP_W + 1.6;
  const wantH = 6.4 / (1 - bottomFrac);
  const d = Math.max(wantW / 2 / (tv * aspect), wantH / 2 / tv);
  return Math.min(Math.max(d, 8.5), 34);
}

function Rig({ index, bottomFrac, intro, onSettled }: { index: number; bottomFrac: number; intro?: boolean; onSettled?: () => void }) {
  const { camera, size, invalidate } = useThree();
  const anim = useRef<{ from: number; to: number; t: number; dur: number; zoom: number } | null>(null);
  const cur = useRef(index * SPACING);
  const first = useRef(true);
  const cb = useRef(onSettled);
  cb.current = onSettled;

  useEffect(() => {
    const to = index * SPACING;
    if (first.current) {
      first.current = false;
      if (intro) anim.current = { from: to, to, t: 0, dur: 1.5, zoom: 1 };
      else cur.current = to;
    } else {
      // perpindahan jauh: mulai dari dua toko sebelum tujuan supaya tetap terasa "geser"
      const dist = to - cur.current;
      const from = Math.abs(dist) > SPACING * 2.2 ? to - Math.sign(dist) * SPACING * 2 : cur.current;
      anim.current = { from, to, t: 0, dur: 0.85, zoom: 0 };
    }
    invalidate();
  }, [index, intro, invalidate]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const d = fit(aspect, bottomFrac);
    let dolly = 0;
    let lift = 0;
    const a = anim.current;
    if (a) {
      a.t = Math.min(1, a.t + dt / a.dur);
      const e = ease(a.t);
      cur.current = a.from + (a.to - a.from) * e;
      if (a.zoom) {
        dolly = (1 - e) * 7;
        lift = (1 - e) * 1.6;
      } else dolly = Math.sin(Math.PI * a.t) * Math.min(2.2, Math.abs(a.to - a.from) * 0.12);
      if (a.t >= 1) {
        anim.current = null;
        cb.current?.();
      }
      invalidate();
    }
    const vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const ty = 2.55 - (vh * bottomFrac) / 2;
    cam.fov = FOV;
    cam.position.set(cur.current, ty + 0.35 + lift, d + 0.4 + dolly);
    cam.lookAt(cur.current, ty, 0);
    cam.updateProjectionMatrix();
  });
  return null;
}

function Corridor({ count, xmas }: { count: number; xmas?: boolean }) {
  const len = Math.max(count, 1) * SPACING + 60;
  const x0 = ((count - 1) * SPACING) / 2;
  const tiles = useCanvasTex(
    256,
    256,
    (g) => {
      g.fillStyle = "#F4EEE6";
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = "#ECE3D7";
      g.fillRect(0, 0, 128, 128);
      g.fillRect(128, 128, 128, 128);
      g.strokeStyle = "rgba(160,140,120,.35)";
      g.lineWidth = 2;
      g.strokeRect(0, 0, 256, 256);
      g.beginPath();
      g.moveTo(128, 0);
      g.lineTo(128, 256);
      g.moveTo(0, 128);
      g.lineTo(256, 128);
      g.stroke();
    },
    [],
    [len / 3, 24]
  );
  const pillars = useMemo(() => Array.from({ length: count + 1 }, (_, i) => (i - 0.5) * SPACING), [count]);
  const lights = useMemo(() => Array.from({ length: Math.ceil(len / 6) }, (_, i) => x0 - len / 2 + i * 6).flatMap((x) => [[x, 4], [x + 3, 12]] as [number, number][]), [len, x0]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x0, 0, 30]}>
        <planeGeometry args={[len, 72]} />
        <meshStandardMaterial map={tiles} roughness={0.22} metalness={0.05} />
      </mesh>
      {/* dinding atas & plafon */}
      <mesh position={[x0, 6.6, -0.2]}>
        <planeGeometry args={[len, 3.2]} />
        <meshStandardMaterial color="#FBF6EF" roughness={0.95} />
      </mesh>
      <mesh position={[x0, 5.5, 0.35]}>
        <boxGeometry args={[len, 0.18, 0.5]} />
        <meshStandardMaterial color="#E6D7C3" roughness={0.6} />
      </mesh>
      <mesh position={[x0, 8.1, 30]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[len, 72]} />
        <meshStandardMaterial color="#FFFFFF" roughness={1} />
      </mesh>
      {lights.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, 8.05, z]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.6, 0.5]} />
          <meshBasicMaterial color="#FFF8E8" toneMapped={false} />
        </mesh>
      ))}
      {pillars.map((x, i) => (
        <group key={x} position={[x, 0, 0.3]}>
          <mesh position={[0, 3.3, 0]}>
            <boxGeometry args={[1.5, 6.6, 0.9]} />
            <meshStandardMaterial color="#EFE5D8" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.18, 0.02]}>
            <boxGeometry args={[1.6, 0.36, 0.96]} />
            <meshStandardMaterial color="#CDBBA5" roughness={0.6} />
          </mesh>
          {/* pot tanaman di depan pilar (mode Natal: pohon Natal + kado) */}
          {xmas && (
            <group position={[0, 0, 1.9]}>
              <ChristmasTree scale={0.95} />
              <Gifts scale={0.8} />
            </group>
          )}
          <group position={[0, 0, 1.9]} visible={!xmas}>
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.42, 0.34, 0.8, 18]} />
              <meshStandardMaterial color={i % 2 ? "#E8708F" : "#1E7C74"} roughness={0.7} />
            </mesh>
            {[0, 1, 2, 3, 4].map((k) => (
              <mesh key={k} position={[Math.cos(k * 1.3) * 0.2, 1.15 + (k % 3) * 0.22, Math.sin(k * 1.3) * 0.2]}>
                <icosahedronGeometry args={[0.32 - (k % 3) * 0.05, 0]} />
                <meshStandardMaterial color={k % 2 ? "#3B7F52" : "#4E9A62"} roughness={0.9} flatShading />
              </mesh>
            ))}
          </group>
        </group>
      ))}
      {/* bangku di tengah lorong */}
      {pillars.map((x) => (
        <group key={`b${x}`} position={[x, 0, 4.6]} rotation={[0, Math.PI / 2, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[2.6, 0.12, 0.7]} />
            <meshStandardMaterial color="#C99A6B" roughness={0.6} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 1.05, 0.2, 0]}>
              <boxGeometry args={[0.12, 0.4, 0.6]} />
              <meshStandardMaterial color="#5A4A44" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export default function MallStage({
  shops,
  index,
  bottomFrac = 0.18,
  intro,
  onSettled,
  className,
}: {
  shops: MallShop[];
  index: number;
  bottomFrac?: number;
  intro?: boolean;
  onSettled?: () => void;
  className?: string;
}) {
  const [dpr] = useState(() => (typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio, window.innerWidth < 760 ? 1.25 : 1.5)));
  const sky = useSky();
  const xmas = useXmas();
  const bg = skyColor(sky, "#F6EFE7", "#2A2340", "#F4AE8E", 0.5);
  const near = shops.map((s, i) => ({ s, i })).filter(({ i }) => Math.abs(i - index) <= 2);
  return (
    <div className={className ?? "absolute inset-0"}>
      <Canvas
        frameloop={xmas ? "always" : "demand"}
        dpr={dpr}
        camera={{ fov: FOV, near: 0.1, far: 120, position: [index * SPACING, 3, 14] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        style={{ touchAction: "pan-y" }}
      >
        <color attach="background" args={[bg]} />
        <fog attach="fog" args={[bg, 24, 60]} />
        <hemisphereLight args={[skyColor(sky, "#FFFFFF", "#FFE9D2"), skyColor(sky, "#D9C6B0", "#4A3A52"), skyNum(sky, 1.25, 1.0)]} />
        <ambientLight intensity={skyNum(sky, 0.35, 0.25)} />
        <directionalLight position={[4, 9, 10]} intensity={skyNum(sky, 1.35, 0.9)} color={skyColor(sky, "#FFF4E4", "#FFD9B0", "#FFA36B", 0.5)} />
        <Suspense fallback={null}>
          <Corridor count={shops.length} xmas={xmas} />
          {xmas && (
            <>
              <LightString
                from={[-SPACING, 5.75, 0.7]}
                to={[Math.max(shops.length, 1) * SPACING, 5.75, 0.7]}
                count={Math.max(shops.length, 1) * 14 + 14}
                sag={0.32}
                size={0.08}
              />
              <Snow box={[-15, 15, 10, -16, -1]} count={260} size={0.09} speed={0.7} follow />
            </>
          )}
          {near.map(({ s, i }) => (
            <Storefront key={s.slug} shop={s} look={i} position={[i * SPACING, 0, -0.1]} />
          ))}
        </Suspense>
        <Rig index={index} bottomFrac={bottomFrac} intro={intro} onSettled={onSettled} />
      </Canvas>
    </div>
  );
}
