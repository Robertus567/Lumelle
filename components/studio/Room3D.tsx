"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { CameraControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { NAV, type StationKey } from "./nav";

/* Semua benda di ruangan dibangun dari bentuk dasar (tanpa model/aset luar). */

type Vec = [number, number, number];

const VIEWS: Record<StationKey, { cam: Vec; target: Vec }> = {
  ringkasan: { cam: [7.4, 5.6, 8.8], target: [-0.4, 1.05, -0.6] },
  website: { cam: [-3.0, 2.15, 0.4], target: [-3.2, 2.0, -4] },
  pesanan: { cam: [-0.2, 2.05, -0.2], target: [-0.2, 2.1, -4] },
  produk: { cam: [2.7, 1.95, 0.4], target: [3.0, 1.6, -3.8] },
  harga: { cam: [-0.9, 2.3, 0.7], target: [-4.2, 0.95, 0] },
  keuangan: { cam: [-1.2, 2.0, 4.4], target: [-4.1, 0.8, 2.8] },
  kolektif: { cam: [3.6, 3.3, 5.4], target: [0.6, 0.7, 1.4] },
  gudang: { cam: [2.2, 2.1, 1.2], target: [4.0, 0.45, -2.0] },
  pengaturan: { cam: [0.4, 2.3, 6.0], target: [3.6, 0.8, 2.4] },
};

const C = {
  wallBack: "#EFE6D6",
  wallLeft: "#E8DCC8",
  trim: "#D8C8AF",
  wood: "#B9875C",
  woodDark: "#8C6141",
  woodLight: "#D2A97F",
  coral: "#C4523A",
  coralSoft: "#E9A48F",
  sea: "#2F6F6B",
  seaSoft: "#8CC3B7",
  mustard: "#D39A35",
  cream: "#F7F0E3",
  ink: "#2A2F3D",
  pink: "#E7A5B6",
  lilac: "#B7A6D3",
};

/* ---------- Tekstur buatan kode ---------- */
function useFloorTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d")!;
    const tones = ["#C99B6F", "#C29166", "#CFA478", "#BE8C61", "#C6976B"];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = tones[i % tones.length];
      g.fillRect(0, i * 64, 512, 64);
      g.fillStyle = "rgba(90,55,30,.35)";
      g.fillRect(0, i * 64 + 62, 512, 2);
      const off = (i * 173) % 512;
      g.fillRect(off, i * 64, 2, 64);
      g.strokeStyle = "rgba(120,80,45,.12)";
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        const y = i * 64 + 8 + k * 9;
        g.moveTo(0, y);
        g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2);
        g.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2.5, 2);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
}

function useSkyTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    const g = c.getContext("2d")!;
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, "#9FCFD8");
    grd.addColorStop(0.65, "#D9EEEA");
    grd.addColorStop(1, "#F6E8C9");
    g.fillStyle = grd;
    g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

/* ---------- Benda kecil ---------- */
function YarnBall({ position, color, r = 0.16, spin = 0 }: { position: Vec; color: string; r?: number; spin?: number }) {
  const dark = useMemo(() => new THREE.Color(color).multiplyScalar(0.78).getStyle(), [color]);
  const rings = useMemo(
    () => Array.from({ length: 5 }, (_, i) => [(i * 0.7 + spin) % Math.PI, (i * 1.3 + spin * 2) % Math.PI, 0] as Vec),
    [spin]
  );
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[r, 24, 18]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {rings.map((rot, i) => (
        <mesh key={i} rotation={rot}>
          <torusGeometry args={[r * 1.005, r * 0.06, 6, 40]} />
          <meshStandardMaterial color={dark} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Bear({ position, color, s = 1 }: { position: Vec; color: string; s?: number }) {
  return (
    <group position={position} scale={s}>
      <mesh castShadow position={[0, 0.12, 0]}>
        <sphereGeometry args={[0.14, 20, 16]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh castShadow position={[0, 0.32, 0]}>
        <sphereGeometry args={[0.11, 20, 16]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.08, 0.42, 0]}>
          <sphereGeometry args={[0.04, 12, 10]} />
          <meshStandardMaterial color={color} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 0.3, 0.095]}>
        <sphereGeometry args={[0.04, 12, 10]} />
        <meshStandardMaterial color={C.cream} roughness={0.9} />
      </mesh>
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.04, 0.35, 0.1]}>
          <sphereGeometry args={[0.012, 8, 8]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
      ))}
    </group>
  );
}

/** Benang yang menghubungkan beberapa titik: simbol "simpul" */
function Thread({ points, color }: { points: Vec[]; color: string }) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), true);
    return new THREE.TubeGeometry(curve, 80, 0.012, 6, true);
  }, [points]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
  );
}

/* ---------- Stasiun yang bisa diklik ---------- */
function Station({
  k,
  focus,
  onSelect,
  hovered,
  setHovered,
  children,
}: {
  k: StationKey;
  focus: StationKey;
  onSelect: (k: StationKey) => void;
  hovered: StationKey | null;
  setHovered: (k: StationKey | null) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const hover = hovered === k;
  const active = focus === k;
  useFrame((_, dt) => {
    if (!ref.current) return;
    const target = hover && !active ? 1.035 : 1;
    const s = THREE.MathUtils.damp(ref.current.scale.x, target, 10, dt);
    ref.current.scale.setScalar(s);
  });
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(k);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    setHovered(null);
    document.body.style.cursor = "";
  };
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  return (
    <group
      ref={ref}
      onPointerOver={over}
      onPointerOut={out}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(k);
      }}
    >
      {children}
    </group>
  );
}

/* ---------- Label benda ----------
   Label digambar sebagai HTML biasa DI LUAR kanvas. Satu komponen di dalam kanvas
   memproyeksikan titik 3D ke layar tiap frame lalu menggeser label lewat ref
   (tanpa re-render React, jadi ringan dan tidak pernah bentrok saat kanvas dilepas). */
const LABELS: Record<Exclude<StationKey, "ringkasan">, Vec> = {
  website: [-3.2, 3.35, -3.6],
  pesanan: [-0.2, 3.1, -3.7],
  produk: [3.0, 2.95, -3.5],
  harga: [-4.0, 1.7, 0],
  gudang: [4.0, 1.15, -2.0],
  keuangan: [-4.1, 1.35, 2.8],
  kolektif: [0.6, 1.4, 1.4],
  pengaturan: [3.6, 1.45, 2.4],
};
type LabelRefs = React.RefObject<Partial<Record<StationKey, HTMLDivElement | null>>>;

function LabelProjector({ refs }: { refs: LabelRefs }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const [key, pos] of Object.entries(LABELS)) {
      const el = refs.current?.[key as StationKey];
      if (!el) continue;
      v.set(pos[0], pos[1], pos[2]).project(camera);
      // matriks proyeksi sudah memuat setViewOffset, jadi NDC langsung = posisi di kanvas
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const behind = v.z > 1;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      el.dataset.behind = behind ? "1" : "0";
    }
  });
  return null;
}

/* ---------- Ruangan ---------- */
function RoomShell() {
  const floor = useFloorTexture();
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 8]} />
        <meshStandardMaterial map={floor} roughness={0.85} />
      </mesh>
      {/* dinding belakang dengan lubang jendela: dibangun dari 4 potong */}
      <mesh position={[1.25, 2, -4]} receiveShadow>
        <boxGeometry args={[7.5, 4, 0.12]} />
        <meshStandardMaterial color={C.wallBack} roughness={1} />
      </mesh>
      <mesh position={[-4.55, 2, -4]} receiveShadow>
        <boxGeometry args={[0.9, 4, 0.12]} />
        <meshStandardMaterial color={C.wallBack} roughness={1} />
      </mesh>
      <mesh position={[-3.2, 0.65, -4]} receiveShadow>
        <boxGeometry args={[1.8, 1.3, 0.12]} />
        <meshStandardMaterial color={C.wallBack} roughness={1} />
      </mesh>
      <mesh position={[-3.2, 3.55, -4]} receiveShadow>
        <boxGeometry args={[1.8, 0.9, 0.12]} />
        <meshStandardMaterial color={C.wallBack} roughness={1} />
      </mesh>
      <mesh position={[-5, 2, 0]} receiveShadow>
        <boxGeometry args={[0.12, 4, 8]} />
        <meshStandardMaterial color={C.wallLeft} roughness={1} />
      </mesh>
      {/* lis bawah */}
      <mesh position={[0, 0.07, -3.93]}>
        <boxGeometry args={[10, 0.14, 0.04]} />
        <meshStandardMaterial color={C.trim} />
      </mesh>
      <mesh position={[-4.93, 0.07, 0]}>
        <boxGeometry args={[0.04, 0.14, 8]} />
        <meshStandardMaterial color={C.trim} />
      </mesh>
      {/* karpet bulat bermotif rajutan */}
      <group position={[0.6, 0.006, 1.4]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[2.1, 64]} />
          <meshStandardMaterial color="#E6D6BE" roughness={1} />
        </mesh>
        {[0.6, 1.1, 1.6, 1.95].map((r, i) => (
          <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
            <ringGeometry args={[r - 0.05, r, 64]} />
            <meshStandardMaterial color={i % 2 ? C.coralSoft : C.seaSoft} roughness={1} />
          </mesh>
        ))}
      </group>
      {/* bendera kecil (bunting) */}
      {Array.from({ length: 13 }).map((_, i) => {
        const x = -2.2 + i * 0.5;
        const y = 3.55 - Math.sin((i / 12) * Math.PI) * 0.25;
        const col = [C.coral, C.mustard, C.sea, C.pink][i % 4];
        return (
          <mesh key={i} position={[x, y, -3.9]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.12, 0.26, 3]} />
            <meshStandardMaterial color={col} roughness={0.9} />
          </mesh>
        );
      })}
      {/* tanaman di sudut */}
      <group position={[-4.4, 0, -3.4]}>
        <mesh castShadow position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.24, 0.18, 0.44, 24]} />
          <meshStandardMaterial color={C.coral} roughness={0.8} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} castShadow position={[Math.cos(i) * 0.12, 0.7 + (i % 3) * 0.14, Math.sin(i) * 0.12]} rotation={[Math.cos(i) * 0.5, i, Math.sin(i) * 0.5]}>
            <sphereGeometry args={[0.2, 10, 8]} />
            <meshStandardMaterial color={i % 2 ? "#5E8F6E" : "#4C7A5C"} roughness={0.9} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function WebsiteWindow() {
  const sky = useSkyTexture();
  return (
    <group position={[-3.2, 2.0, -4]}>
      <mesh position={[0, 0.1, -0.08]}>
        <planeGeometry args={[1.8, 1.6]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      {/* matahari & bukit di luar */}
      <mesh position={[0.45, 0.45, -0.07]}>
        <circleGeometry args={[0.16, 32]} />
        <meshBasicMaterial color="#FBE3A6" toneMapped={false} />
      </mesh>
      <mesh position={[-0.2, -0.75, -0.06]}>
        <circleGeometry args={[0.7, 32, 0, Math.PI]} />
        <meshBasicMaterial color="#9CC5A8" toneMapped={false} />
      </mesh>
      {/* bingkai */}
      {[
        [0, 0.83, 1.92, 0.1],
        [0, -0.72, 1.92, 0.1],
        [-0.92, 0.05, 0.1, 1.65],
        [0.92, 0.05, 0.1, 1.65],
        [0, 0.05, 0.05, 1.55],
        [0, 0.05, 1.8, 0.05],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.02]} castShadow>
          <boxGeometry args={[w, h, 0.1]} />
          <meshStandardMaterial color={C.cream} roughness={0.6} />
        </mesh>
      ))}
      {/* kanopi etalase bergaris */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-0.875 + i * 0.25, 1.05, 0.22]} rotation={[0.5, 0, 0]} castShadow>
          <boxGeometry args={[0.25, 0.04, 0.5]} />
          <meshStandardMaterial color={i % 2 ? C.cream : C.coral} roughness={0.8} />
        </mesh>
      ))}
      {/* papan "buka" kecil */}
      <group position={[0.2, -0.25, 0.12]}>
        <RoundedBox args={[0.6, 0.3, 0.03]} radius={0.04} castShadow>
          <meshStandardMaterial color={C.sea} />
        </RoundedBox>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[0.01, 0.22, 0.01]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
      </group>
      {/* ambang jendela */}
      <mesh position={[0, -0.8, 0.12]} castShadow>
        <boxGeometry args={[2.0, 0.06, 0.3]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      <YarnBall position={[-0.55, -0.62, 0.15]} color={C.pink} r={0.11} />
    </group>
  );
}

function Corkboard() {
  const cards = useMemo(
    () => [
      { p: [-0.75, 0.35] as const, c: C.coral, r: -0.06 },
      { p: [-0.2, 0.4] as const, c: C.cream, r: 0.04 },
      { p: [0.35, 0.32] as const, c: "#F6E8C9", r: -0.03 },
      { p: [0.82, 0.38] as const, c: C.seaSoft, r: 0.05 },
      { p: [-0.6, -0.2] as const, c: C.cream, r: 0.03 },
      { p: [-0.05, -0.22] as const, c: "#F3DCE3", r: -0.05 },
      { p: [0.55, -0.18] as const, c: C.cream, r: 0.02 },
    ],
    []
  );
  return (
    <group position={[-0.2, 2.1, -3.92]}>
      <RoundedBox args={[2.5, 1.55, 0.08]} radius={0.04} castShadow receiveShadow>
        <meshStandardMaterial color={C.woodDark} roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 0, 0.045]} receiveShadow>
        <planeGeometry args={[2.34, 1.39]} />
        <meshStandardMaterial color="#C69A6B" roughness={1} />
      </mesh>
      {cards.map((k, i) => (
        <group key={i} position={[k.p[0], k.p[1], 0.06]} rotation={[0, 0, k.r]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.44, 0.008]} />
            <meshStandardMaterial color={k.c} roughness={0.9} />
          </mesh>
          {[0.08, 0, -0.08].map((y) => (
            <mesh key={y} position={[-0.02, y - 0.04, 0.006]}>
              <planeGeometry args={[0.28, 0.022]} />
              <meshStandardMaterial color={k.c === C.coral ? "#F7D3C8" : "#C9BBA5"} />
            </mesh>
          ))}
          <mesh position={[0, 0.17, 0.03]}>
            <sphereGeometry args={[0.03, 12, 10]} />
            <meshStandardMaterial color={i % 2 ? C.mustard : C.sea} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* benang yang menghubungkan kartu */}
      <Thread points={[[-0.75, 0.52, 0.1], [-0.2, 0.57, 0.1], [0.35, 0.49, 0.1], [0.35, -0.01, 0.1], [-0.6, -0.03, 0.1]]} color={C.coral} />
    </group>
  );
}

function Shelf() {
  return (
    <group position={[3.0, 0, -3.75]}>
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, 1.3, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 2.6, 0.45]} />
          <meshStandardMaterial color={C.wood} roughness={0.7} />
        </mesh>
      ))}
      {[0.25, 0.95, 1.65, 2.35].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.38, 0.06, 0.45]} />
          <meshStandardMaterial color={C.woodLight} roughness={0.7} />
        </mesh>
      ))}
      <Bear position={[-0.7, 0.98, 0]} color="#B07A52" />
      <Bear position={[-0.25, 0.98, 0.02]} color={C.pink} s={0.85} />
      <YarnBall position={[0.3, 1.13, 0]} color={C.sea} r={0.15} spin={1} />
      <YarnBall position={[0.68, 1.1, 0.05]} color={C.mustard} r={0.12} spin={2} />
      {/* tas rajut */}
      <group position={[-0.5, 1.68, 0]}>
        <RoundedBox args={[0.5, 0.42, 0.14]} radius={0.05} position={[0, 0.22, 0]} castShadow>
          <meshStandardMaterial color={C.coral} roughness={0.95} />
        </RoundedBox>
        <mesh position={[0, 0.48, 0]}>
          <torusGeometry args={[0.15, 0.02, 8, 30, Math.PI]} />
          <meshStandardMaterial color={C.woodDark} />
        </mesh>
      </group>
      {/* bunga tulip rajut dalam toples */}
      <group position={[0.35, 1.68, 0]}>
        <mesh castShadow position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.12, 0.1, 0.28, 20]} />
          <meshStandardMaterial color="#DCEDEA" transparent opacity={0.75} roughness={0.1} />
        </mesh>
        {[-0.06, 0, 0.06].map((x, i) => (
          <group key={x} position={[x, 0.42 + (i % 2) * 0.06, 0]}>
            <mesh position={[0, -0.14, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.3]} />
              <meshStandardMaterial color="#4C7A5C" />
            </mesh>
            <mesh castShadow>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshStandardMaterial color={[C.pink, C.coral, C.mustard][i]} roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>
      <YarnBall position={[0.85, 1.83, 0]} color={C.lilac} r={0.13} spin={3} />
      {/* rak paling atas: deretan benang */}
      {[C.coral, C.cream, C.sea, C.mustard, C.pink, C.seaSoft].map((c, i) => (
        <YarnBall key={i} position={[-0.85 + i * 0.34, 2.5, 0]} color={c} r={0.13} spin={i} />
      ))}
      {/* rak bawah: kotak penyimpanan */}
      {[-0.6, 0.15].map((x, i) => (
        <RoundedBox key={x} args={[0.62, 0.36, 0.38]} radius={0.03} position={[x, 0.46, 0]} castShadow>
          <meshStandardMaterial color={i ? C.seaSoft : "#E8D9C2"} roughness={0.9} />
        </RoundedBox>
      ))}
    </group>
  );
}

function Desk() {
  return (
    <group position={[-4.2, 0, 0]}>
      <RoundedBox args={[1.2, 0.07, 2.0]} radius={0.02} position={[0, 0.78, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={C.woodLight} roughness={0.6} />
      </RoundedBox>
      {[
        [-0.5, -0.9],
        [0.5, -0.9],
        [-0.5, 0.9],
        [0.5, 0.9],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.39, z]} castShadow>
          <boxGeometry args={[0.06, 0.78, 0.06]} />
          <meshStandardMaterial color={C.woodDark} />
        </mesh>
      ))}
      {/* kalkulator */}
      <group position={[0.15, 0.83, -0.15]} rotation={[0, 0.35, 0]}>
        <RoundedBox args={[0.32, 0.04, 0.44]} radius={0.02} castShadow>
          <meshStandardMaterial color={C.ink} roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, 0.025, -0.13]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.24, 0.1]} />
          <meshStandardMaterial color="#BFD8C8" emissive="#BFD8C8" emissiveIntensity={0.3} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh key={i} position={[-0.08 + (i % 3) * 0.08, 0.028, -0.02 + Math.floor(i / 3) * 0.06]}>
            <boxGeometry args={[0.055, 0.015, 0.04]} />
            <meshStandardMaterial color={i === 11 ? C.coral : "#5A6074"} />
          </mesh>
        ))}
      </group>
      {/* buku catatan terbuka */}
      <group position={[0.05, 0.82, 0.45]} rotation={[0, -0.2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.025, 0.36]} />
          <meshStandardMaterial color={C.cream} />
        </mesh>
        <mesh position={[0, -0.012, 0]}>
          <boxGeometry args={[0.52, 0.01, 0.38]} />
          <meshStandardMaterial color={C.sea} />
        </mesh>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.004, 0.34]} />
          <meshStandardMaterial color="#C9BBA5" />
        </mesh>
      </group>
      {/* timbangan benang */}
      <group position={[0.2, 0.82, 0.85]}>
        <mesh castShadow position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.08, 28]} />
          <meshStandardMaterial color={C.cream} roughness={0.4} />
        </mesh>
        <YarnBall position={[0, 0.17, 0]} color={C.coral} r={0.09} />
      </group>
      {/* lampu meja */}
      <group position={[-0.35, 0.82, -0.75]}>
        <mesh castShadow position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.12, 0.14, 0.04, 24]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
        <mesh position={[0.05, 0.3, 0.05]} rotation={[0.2, 0, -0.2]}>
          <cylinderGeometry args={[0.015, 0.015, 0.56]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
        <mesh position={[0.2, 0.56, 0.16]} rotation={[0.9, 0, -0.6]} castShadow>
          <coneGeometry args={[0.13, 0.2, 24, 1, true]} />
          <meshStandardMaterial color={C.mustard} side={THREE.DoubleSide} roughness={0.5} />
        </mesh>
        <pointLight position={[0.28, 0.45, 0.25]} intensity={1.6} distance={2.4} color="#FFD9A0" />
      </group>
      {/* kursi */}
      <group position={[0.85, 0, 0.1]}>
        <RoundedBox args={[0.5, 0.06, 0.5]} radius={0.02} position={[0, 0.48, 0]} castShadow>
          <meshStandardMaterial color={C.sea} roughness={0.8} />
        </RoundedBox>
        {[
          [-0.2, -0.2],
          [0.2, -0.2],
          [-0.2, 0.2],
          [0.2, 0.2],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.24, z]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.48]} />
            <meshStandardMaterial color={C.woodDark} />
          </mesh>
        ))}
        <RoundedBox args={[0.06, 0.5, 0.5]} radius={0.02} position={[0.23, 0.76, 0]} castShadow>
          <meshStandardMaterial color={C.sea} roughness={0.8} />
        </RoundedBox>
      </group>
    </group>
  );
}

function Basket() {
  return (
    <group position={[4.0, 0, -2.0]}>
      <mesh castShadow receiveShadow position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.52, 0.42, 0.56, 36, 1, true]} />
        <meshStandardMaterial color="#C49A63" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.01, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.02, 36]} />
        <meshStandardMaterial color="#A97F4C" />
      </mesh>
      {[0.08, 0.2, 0.32, 0.44, 0.56].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42 + (y / 0.56) * 0.1 + 0.005, 0.018, 6, 48]} />
          <meshStandardMaterial color={i % 2 ? "#A97F4C" : "#D8B27E"} roughness={1} />
        </mesh>
      ))}
      <YarnBall position={[-0.18, 0.5, 0.1]} color={C.coral} r={0.18} spin={1} />
      <YarnBall position={[0.17, 0.52, -0.08]} color={C.sea} r={0.18} spin={2} />
      <YarnBall position={[0.02, 0.62, 0.22]} color={C.mustard} r={0.16} spin={3} />
      <YarnBall position={[-0.05, 0.66, -0.2]} color={C.cream} r={0.16} spin={4} />
      <YarnBall position={[0.62, 0.15, 0.35]} color={C.pink} r={0.15} spin={5} />
      <Thread points={[[0.62, 0.15, 0.35], [0.5, 0.05, 0.6], [0.2, 0.02, 0.7], [0.4, 0.3, 0.4]]} color={C.pink} />
      {/* kait rajut */}
      <mesh position={[0.75, 0.02, -0.1]} rotation={[Math.PI / 2, 0, 0.6]}>
        <cylinderGeometry args={[0.012, 0.012, 0.4]} />
        <meshStandardMaterial color="#9AA4B2" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

function SideTable() {
  return (
    <group position={[-4.15, 0, 2.8]}>
      <mesh castShadow receiveShadow position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 0.05, 36]} />
        <meshStandardMaterial color={C.woodLight} roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 0.31, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 0.62, 16]} />
        <meshStandardMaterial color={C.woodDark} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.25, 0.28, 0.04, 24]} />
        <meshStandardMaterial color={C.woodDark} />
      </mesh>
      {/* celengan babi */}
      <group position={[0.05, 0.82, 0]} rotation={[0, 0.7, 0]}>
        <mesh castShadow scale={[1.25, 1, 1]}>
          <sphereGeometry args={[0.17, 24, 18]} />
          <meshStandardMaterial color={C.pink} roughness={0.5} />
        </mesh>
        <mesh position={[0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.05, 20]} />
          <meshStandardMaterial color="#D98CA0" roughness={0.5} />
        </mesh>
        {[-1, 1].map((z) => (
          <mesh key={z} position={[0.1, 0.15, z * 0.07]} rotation={[z * 0.3, 0, -0.3]}>
            <coneGeometry args={[0.04, 0.08, 12]} />
            <meshStandardMaterial color="#D98CA0" />
          </mesh>
        ))}
        {[
          [-0.1, -0.08],
          [0.1, -0.08],
          [-0.1, 0.08],
          [0.1, 0.08],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, -0.15, z]}>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 10]} />
            <meshStandardMaterial color="#D98CA0" />
          </mesh>
        ))}
        <mesh position={[0, 0.165, 0]}>
          <boxGeometry args={[0.1, 0.01, 0.02]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
      </group>
      {/* tumpukan koin */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} castShadow position={[-0.22, 0.66 + i * 0.022, 0.18]}>
          <cylinderGeometry args={[0.06, 0.06, 0.02, 20]} />
          <meshStandardMaterial color={C.mustard} metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {/* buku kas */}
      <RoundedBox args={[0.3, 0.05, 0.22]} radius={0.01} position={[-0.15, 0.67, -0.2]} rotation={[0, 0.3, 0]} castShadow>
        <meshStandardMaterial color={C.coral} />
      </RoundedBox>
    </group>
  );
}

function CollectiveTable() {
  const balls: { p: Vec; c: string }[] = [
    { p: [-0.32, 0.87, -0.15], c: C.coral },
    { p: [0.33, 0.87, -0.12], c: C.sea },
    { p: [0.0, 0.87, 0.34], c: C.mustard },
  ];
  return (
    <group position={[0.6, 0, 1.4]}>
      <mesh castShadow receiveShadow position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.85, 0.85, 0.06, 48]} />
        <meshStandardMaterial color={C.woodLight} roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.07, 0.12, 0.72, 16]} />
        <meshStandardMaterial color={C.woodDark} />
      </mesh>
      {balls.map((b, i) => (
        <YarnBall key={i} position={b.p} color={b.c} r={0.12} spin={i} />
      ))}
      <Thread points={[[-0.32, 0.88, -0.15], [0.33, 0.88, -0.12], [0.0, 0.88, 0.34]]} color={C.ink} />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        return (
          <group key={i} position={[Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25]}>
            <mesh castShadow position={[0, 0.44, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.1, 28]} />
              <meshStandardMaterial color={[C.coral, C.sea, C.mustard][i]} roughness={0.85} />
            </mesh>
            <mesh castShadow position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.04, 0.06, 0.4, 12]} />
              <meshStandardMaterial color={C.woodDark} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Armchair() {
  return (
    <group position={[3.6, 0, 2.4]} rotation={[0, -0.9, 0]}>
      <RoundedBox args={[1.0, 0.4, 0.9]} radius={0.08} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={C.mustard} roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[1.0, 0.75, 0.2]} radius={0.08} position={[0, 0.7, -0.38]} castShadow>
        <meshStandardMaterial color={C.mustard} roughness={0.9} />
      </RoundedBox>
      {[-1, 1].map((x) => (
        <RoundedBox key={x} args={[0.18, 0.5, 0.9]} radius={0.07} position={[x * 0.5, 0.55, 0]} castShadow>
          <meshStandardMaterial color="#C08425" roughness={0.9} />
        </RoundedBox>
      ))}
      {/* selimut rajut */}
      <RoundedBox args={[0.7, 0.05, 0.5]} radius={0.02} position={[0.05, 0.53, 0.1]} rotation={[0, 0.2, 0.05]} castShadow>
        <meshStandardMaterial color={C.seaSoft} roughness={1} />
      </RoundedBox>
    </group>
  );
}

/* ---------- Kamera ---------- */
function CameraRig({ focus, leftInset, rightInset }: { focus: StationKey; leftInset: number; rightInset: number }) {
  const ref = useRef<CameraControls>(null);
  const { camera, size } = useThree();
  const shift = useRef(0);
  const first = useRef(true);

  const free = Math.max(240, size.width - leftInset - rightInset);
  // Saat panel membuat ruang pandang sempit, kamera mundur supaya benda tetap utuh terlihat
  const factor = Math.min(focus === "ringkasan" ? 1.55 : 2.3, Math.max(1, ((focus === "ringkasan" ? 0.5 : 0.62) * size.width) / free));
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const v = VIEWS[focus];
    const cam = v.cam.map((x, i) => v.target[i] + (x - v.target[i]) * factor) as Vec;
    c.setLookAt(...cam, ...v.target, !first.current);
    first.current = false;
    const overview = focus === "ringkasan";
    c.enabled = overview;
    if (overview) {
      const az = Math.atan2(v.cam[0] - v.target[0], v.cam[2] - v.target[2]);
      c.minAzimuthAngle = az - 0.45;
      c.maxAzimuthAngle = az + 0.35;
      c.minPolarAngle = 0.75;
      c.maxPolarAngle = 1.25;
      c.minDistance = 7;
      c.maxDistance = 22;
    } else {
      c.minAzimuthAngle = -Infinity;
      c.maxAzimuthAngle = Infinity;
      c.minPolarAngle = 0;
      c.maxPolarAngle = Math.PI;
      c.minDistance = 0;
      c.maxDistance = Infinity;
    }
  }, [focus, factor]);

  // Geser pusat pandang ke ruang yang tidak tertutup sidebar & panel
  useFrame((_, dt) => {
    const target = (rightInset - leftInset) / 2;
    const next = THREE.MathUtils.damp(shift.current, target, 6, dt);
    if (Math.abs(next - shift.current) > 0.05 || first.current) {
      shift.current = next;
    }
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, shift.current, 0, size.width, size.height);
    cam.updateProjectionMatrix();
  });

  return <CameraControls ref={ref} smoothTime={0.75} draggingSmoothTime={0.2} dollySpeed={0.4} truckSpeed={0} />;
}

/* ---------- Komponen utama ---------- */
export default function Room3D({
  focus,
  onSelect,
  leftInset,
  rightInset,
}: {
  focus: StationKey;
  onSelect: (k: StationKey) => void;
  leftInset: number;
  rightInset: number;
}) {
  const [hovered, setHovered] = useState<StationKey | null>(null);
  const labelRefs = useRef<Partial<Record<StationKey, HTMLDivElement | null>>>({});
  return (
    <div className="absolute inset-0">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 40, near: 0.1, far: 60, position: VIEWS.ringkasan.cam }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onPointerMissed={() => (document.body.style.cursor = "")}
      >
        <Suspense fallback={null}>
          <hemisphereLight args={["#FFF6E8", "#C9A27E", 0.9]} />
          <ambientLight intensity={0.35} color="#FFEBD2" />
          <directionalLight
            position={[-6, 9, 5]}
            intensity={1.5}
            color="#FFE9CC"
            castShadow
            shadow-mapSize={[1536, 1536]}
            shadow-camera-left={-8}
            shadow-camera-right={8}
            shadow-camera-top={8}
            shadow-camera-bottom={-8}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
          />
          <pointLight position={[-3.2, 2.2, -3.2]} intensity={2.2} distance={5} color="#D6F0F2" />
          <RoomShell />
          <Station k="website" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <WebsiteWindow />
          </Station>
          <Station k="pesanan" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <Corkboard />
          </Station>
          <Station k="produk" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <Shelf />
          </Station>
          <Station k="harga" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <Desk />
          </Station>
          <Station k="gudang" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <Basket />
          </Station>
          <Station k="keuangan" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <SideTable />
          </Station>
          <Station k="kolektif" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <CollectiveTable />
          </Station>
          <Station k="pengaturan" focus={focus} onSelect={onSelect} hovered={hovered} setHovered={setHovered}>
            <Armchair />
          </Station>
          <CameraRig focus={focus} leftInset={leftInset} rightInset={rightInset} />
          <LabelProjector refs={labelRefs} />
        </Suspense>
      </Canvas>
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
        {(Object.keys(LABELS) as StationKey[]).map((key) => {
          const item = NAV.find((n) => n.key === key)!;
          const hover = hovered === key && focus !== key;
          const show = focus === "ringkasan" || hover;
          return (
            <div
              key={key}
              ref={(el) => {
                labelRefs.current[key] = el;
              }}
              className="absolute top-0 left-0 will-change-transform data-[behind=1]:hidden"
            >
              <div
                className={
                  "flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-[0.95rem] font-semibold shadow-[0_10px_24px_-12px_rgba(30,36,51,.55)] transition-all duration-300 " +
                  (hover ? "scale-105 bg-coral text-white" : "bg-[#fffcf7]/95 text-[#1e2433]") +
                  (show ? " opacity-100" : " translate-y-1 opacity-0")
                }
              >
                <item.icon size={16} />
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
      {focus === "ringkasan" && (
        <p
          className="pointer-events-none absolute bottom-6 rounded-full bg-ink/80 px-4 py-2 text-[0.95rem] font-medium text-paper backdrop-blur"
          style={{ left: leftInset + 8 }}
        >
          Klik benda di ruangan atau menu di kiri. Seret untuk melihat sekeliling.
        </p>
      )}
    </div>
  );
}
