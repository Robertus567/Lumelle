"use client";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { ROOM, type Vec } from "./layout";

/* Semua benda dibangun dari bentuk dasar + tekstur yang digambar kode (tanpa model/aset luar). */

export const P = {
  wall: "#F3E3DE",
  wallSide: "#F0DED9",
  wainscot: "#2F6B68",
  wainscotSide: "#2B6461",
  trim: "#FBF3EA",
  wood: "#C08A5B",
  woodDark: "#8E5E3B",
  woodLight: "#DDB287",
  berry: "#9B2C5E",
  rose: "#E8708F",
  roseSoft: "#F4B6C6",
  marigold: "#F2A93B",
  teal: "#1E7C74",
  tealSoft: "#8FD0C5",
  iris: "#5B4BB5",
  irisSoft: "#B9AEEB",
  sky: "#3E7CC2",
  cream: "#FBF4EA",
  ink: "#2A2235",
  metal: "#C9C2B8",
  gold: "#D7A64A",
};

type MatProps = { color: string; rough?: number; metal?: number; emissive?: string; ei?: number };
export function Mat({ color, rough = 0.8, metal = 0, emissive, ei = 0 }: MatProps) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={metal} emissive={emissive ?? "#000"} emissiveIntensity={ei} />;
}

export function Block({ args, position, color, radius = 0.03, rotation, rough, cast = true }: { args: Vec; position?: Vec; color: string; radius?: number; rotation?: Vec; rough?: number; cast?: boolean }) {
  return (
    <RoundedBox args={args} radius={Math.min(radius, Math.min(...args) / 2 - 0.001)} smoothness={2} position={position} rotation={rotation} castShadow={cast} receiveShadow>
      <Mat color={color} rough={rough} />
    </RoundedBox>
  );
}

/* ---------- Tekstur buatan kode ---------- */
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

function useFloorTex() {
  return useMemo(
    () =>
      canvasTex(
        512,
        512,
        (g) => {
          const tones = ["#C99463", "#C18A5A", "#D09D6C", "#BC8455", "#C79061", "#CB9867"];
          for (let i = 0; i < 8; i++) {
            g.fillStyle = tones[i % tones.length];
            g.fillRect(0, i * 64, 512, 64);
            g.fillStyle = "rgba(80,45,20,.32)";
            g.fillRect(0, i * 64 + 62, 512, 2);
            const off = (i * 197) % 512;
            g.fillRect(off, i * 64, 2, 64);
            g.fillRect((off + 260) % 512, i * 64, 2, 64);
            g.strokeStyle = "rgba(110,70,35,.10)";
            for (let k = 0; k < 7; k++) {
              g.beginPath();
              const y = i * 64 + 6 + k * 8;
              g.moveTo(0, y);
              g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2);
              g.stroke();
            }
          }
        },
        [4, 6]
      ),
    []
  );
}

function useWallTex(base: string) {
  return useMemo(
    () =>
      canvasTex(
        256,
        256,
        (g) => {
          g.fillStyle = base;
          g.fillRect(0, 0, 256, 256);
          // motif titik kecil seperti kertas dinding rajut
          g.fillStyle = "rgba(155,44,94,.07)";
          for (let y = 0; y < 256; y += 32)
            for (let x = 0; x < 256; x += 32) {
              g.beginPath();
              g.arc(x + ((y / 32) % 2) * 16 + 8, y + 8, 2.4, 0, Math.PI * 2);
              g.fill();
            }
        },
        [6, 3]
      ),
    [base]
  );
}

/* ---------- Ruangan ---------- */
export function RoomShell({ quality }: { quality: "low" | "high" }) {
  const floor = useFloorTex();
  const wallTex = useWallTex(P.wall);
  const W = ROOM.x * 2;
  const depth = -ROOM.zBack + ROOM.extend;
  const midZ = (ROOM.zBack + ROOM.extend) / 2;
  const wain = 1.15;
  return (
    <group>
      {/* lantai */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, midZ]} receiveShadow>
        <planeGeometry args={[W, depth]} />
        <meshStandardMaterial map={floor} roughness={0.75} />
      </mesh>
      {/* dinding belakang */}
      <mesh position={[0, ROOM.h / 2, ROOM.zBack]} receiveShadow>
        <planeGeometry args={[W, ROOM.h]} />
        <meshStandardMaterial map={wallTex} roughness={0.95} />
      </mesh>
      <mesh position={[0, wain / 2, ROOM.zBack + 0.03]} receiveShadow>
        <boxGeometry args={[W, wain, 0.06]} />
        <Mat color={P.wainscot} rough={0.7} />
      </mesh>
      <mesh position={[0, wain + 0.03, ROOM.zBack + 0.07]}>
        <boxGeometry args={[W, 0.07, 0.08]} />
        <Mat color={P.trim} />
      </mesh>
      {/* dinding kiri & kanan */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * ROOM.x, ROOM.h / 2, midZ]} rotation={[0, -s * Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[depth, ROOM.h]} />
            <meshStandardMaterial map={wallTex} roughness={0.95} color="#f6ebe8" />
          </mesh>
          <mesh position={[s * (ROOM.x - 0.03), wain / 2, midZ]} receiveShadow>
            <boxGeometry args={[0.06, wain, depth]} />
            <Mat color={P.wainscotSide} rough={0.7} />
          </mesh>
          <mesh position={[s * (ROOM.x - 0.07), wain + 0.03, midZ]}>
            <boxGeometry args={[0.08, 0.07, depth]} />
            <Mat color={P.trim} />
          </mesh>
        </group>
      ))}
      {/* jendela melengkung di dinding kiri */}
      <ArchWindow position={[-ROOM.x + 0.05, 2.9, -4.9]} rotation={[0, Math.PI / 2, 0]} />
      <ArchWindow position={[ROOM.x - 0.05, 3.0, -4.6]} rotation={[0, -Math.PI / 2, 0]} />
      {/* bendera segitiga */}
      <Bunting from={[-6.8, 5.0, ROOM.zBack + 0.15]} to={[6.8, 5.0, ROOM.zBack + 0.15]} />
      {/* karpet bundar */}
      <Rug position={[-0.2, 0.012, -1.4]} />
      {/* lampu gantung */}
      <Pendant position={[-1.1, 0, -2.0]} color={P.marigold} />
      <Pendant position={[3.0, 0, -0.6]} color={P.rose} />
      {/* tanaman & benang hiasan */}
      <Plant position={[-7.3, 0, -5.8]} s={1.25} />
      <Plant position={[7.3, 0, -5.7]} s={1.05} leaf="#3E8A5A" />
      <Plant position={[7.2, 0, 3.4]} s={1.35} />
      <Plant position={[-7.3, 0, 3.0]} s={1.0} leaf="#4F9363" />
      {quality === "high" && <WallShelf position={[-1.9, 4.55, ROOM.zBack + 0.14]} />}
    </group>
  );
}

function ArchWindow({ position, rotation }: { position: Vec; rotation: Vec }) {
  const sky = useMemo(
    () =>
      canvasTex(64, 256, (g) => {
        const grd = g.createLinearGradient(0, 0, 0, 256);
        grd.addColorStop(0, "#9CCBE0");
        grd.addColorStop(0.6, "#DDEFEA");
        grd.addColorStop(1, "#FCE7C8");
        g.fillStyle = grd;
        g.fillRect(0, 0, 64, 256);
      }),
    []
  );
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.8, -1.1);
    s.lineTo(0.8, -1.1);
    s.lineTo(0.8, 0.4);
    s.absarc(0, 0.4, 0.8, 0, Math.PI, false);
    s.lineTo(-0.8, -1.1);
    return s;
  }, []);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.005]}>
        <shapeGeometry args={[shape, 24]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <extrudeGeometry args={[shape, { depth: 0.02, bevelEnabled: false, curveSegments: 24 }]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.08} />
      </mesh>
      {/* kusen */}
      <mesh position={[0, -0.32, 0.05]}>
        <boxGeometry args={[0.06, 2.3, 0.06]} />
        <Mat color={P.trim} />
      </mesh>
      <mesh position={[0, -0.25, 0.05]}>
        <boxGeometry args={[1.6, 0.06, 0.06]} />
        <Mat color={P.trim} />
      </mesh>
      <mesh position={[0, -1.17, 0.1]}>
        <boxGeometry args={[1.9, 0.08, 0.22]} />
        <Mat color={P.trim} />
      </mesh>
      <mesh position={[0, 0.4, 0.03]}>
        <torusGeometry args={[0.82, 0.05, 8, 32, Math.PI]} />
        <Mat color={P.trim} />
      </mesh>
      {[-0.84, 0.84].map((x) => (
        <mesh key={x} position={[x, -0.35, 0.03]}>
          <boxGeometry args={[0.07, 1.55, 0.07]} />
          <Mat color={P.trim} />
        </mesh>
      ))}
    </group>
  );
}

function Bunting({ from, to }: { from: Vec; to: Vec }) {
  const colors = [P.berry, P.marigold, P.teal, P.rose, P.iris, P.tealSoft];
  const n = 16;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const t = (i + 0.5) / n;
        const sag = Math.sin(t * Math.PI) * 0.35;
        const x = from[0] + (to[0] - from[0]) * t;
        return (
          <mesh key={i} position={[x, from[1] - sag - 0.17, from[2]]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.17, 0.36, 3]} />
            <Mat color={colors[i % colors.length]} rough={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}

function Rug({ position }: { position: Vec }) {
  const rings = [
    { r: 3.0, c: "#F7E7DA" },
    { r: 2.75, c: P.roseSoft },
    { r: 2.45, c: "#F7E7DA" },
    { r: 2.1, c: P.tealSoft },
    { r: 1.75, c: "#F7E7DA" },
    { r: 1.35, c: "#F6C979" },
    { r: 1.0, c: "#F7E7DA" },
  ];
  return (
    <group position={position}>
      {rings.map((r, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, i * 0.002, 0]} receiveShadow>
          <circleGeometry args={[r.r, 56]} />
          <Mat color={r.c} rough={1} />
        </mesh>
      ))}
    </group>
  );
}

function Pendant({ position, color }: { position: Vec; color: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 5.6, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 2.8, 6]} />
        <Mat color={P.ink} />
      </mesh>
      <mesh position={[0, 4.15, 0]}>
        <coneGeometry args={[0.42, 0.42, 28, 1, true]} />
        <meshStandardMaterial color={color} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 4.0, 0]}>
        <sphereGeometry args={[0.11, 16, 12]} />
        <meshBasicMaterial color="#FFF3D6" toneMapped={false} />
      </mesh>
    </group>
  );
}

function WallShelf({ position }: { position: Vec }) {
  return (
    <group position={position}>
      <Block args={[2.4, 0.07, 0.28]} color={P.woodLight} />
      <YarnBall position={[-0.8, 0.2, 0]} color={P.rose} r={0.14} />
      <YarnBall position={[-0.45, 0.2, 0]} color={P.marigold} r={0.14} />
      <YarnBall position={[-0.1, 0.2, 0]} color={P.teal} r={0.14} />
      <mesh position={[0.6, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.09, 0.36, 18]} />
        <Mat color={P.iris} rough={0.5} />
      </mesh>
    </group>
  );
}

export function Plant({ position, s = 1, leaf = "#3B7F52" }: { position: Vec; s?: number; leaf?: string }) {
  const leaves = useMemo(
    () =>
      Array.from({ length: 9 }).map((_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const tilt = 0.5 + (i % 3) * 0.18;
        return { a, tilt, h: 0.7 + (i % 4) * 0.12 };
      }),
    []
  );
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.21, 0.5, 24]} />
        <Mat color={P.cream} rough={0.5} />
      </mesh>
      <mesh position={[0, 0.36, 0]}>
        <torusGeometry args={[0.27, 0.025, 8, 28]} />
        <Mat color={P.berry} />
      </mesh>
      {leaves.map((l, i) => (
        <group key={i} position={[0, 0.5, 0]} rotation={[0, l.a, l.tilt]}>
          <mesh position={[0, l.h / 2, 0]} castShadow>
            <sphereGeometry args={[0.13, 10, 8]} />
            <meshStandardMaterial color={leaf} roughness={0.7} />
          </mesh>
          <mesh position={[0, l.h / 2, 0]} scale={[1, l.h * 3, 0.35]}>
            <sphereGeometry args={[0.12, 10, 8]} />
            <meshStandardMaterial color={leaf} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function YarnBall({ position, color, r = 0.16, tail }: { position: Vec; color: string; r?: number; tail?: boolean }) {
  const dark = useMemo(() => new THREE.Color(color).multiplyScalar(0.72).getStyle(), [color]);
  return (
    <group position={position}>
      <mesh castShadow>
        <sphereGeometry args={[r, 20, 16]} />
        <Mat color={color} rough={0.95} />
      </mesh>
      {[0, 1.1, 2.2].map((rot, i) => (
        <mesh key={i} rotation={[rot, rot * 0.7, i * 0.4]}>
          <torusGeometry args={[r * 1.002, r * 0.07, 5, 28]} />
          <Mat color={dark} rough={1} />
        </mesh>
      ))}
      {tail && (
        <mesh position={[r * 0.9, -r * 0.85, r * 0.3]} rotation={[0, 0, 0.3]}>
          <torusGeometry args={[r * 0.9, r * 0.05, 4, 16, Math.PI * 0.8]} />
          <Mat color={color} />
        </mesh>
      )}
    </group>
  );
}

function Bear({ position, color, s = 1, rot = 0 }: { position: Vec; color: string; s?: number; rot?: number }) {
  return (
    <group position={position} scale={s} rotation={[0, rot, 0]}>
      <mesh castShadow position={[0, 0.12, 0]}>
        <sphereGeometry args={[0.14, 18, 14]} />
        <Mat color={color} rough={0.95} />
      </mesh>
      <mesh castShadow position={[0, 0.32, 0]}>
        <sphereGeometry args={[0.115, 18, 14]} />
        <Mat color={color} rough={0.95} />
      </mesh>
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.085, 0.42, 0]}>
          <sphereGeometry args={[0.042, 10, 8]} />
          <Mat color={color} rough={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 0.3, 0.1]}>
        <sphereGeometry args={[0.042, 10, 8]} />
        <Mat color={P.cream} />
      </mesh>
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.042, 0.35, 0.1]}>
          <sphereGeometry args={[0.013, 6, 6]} />
          <Mat color={P.ink} />
        </mesh>
      ))}
      <mesh position={[0, 0.22, 0.05]} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[0.09, 0.016, 6, 20]} />
        <Mat color={P.berry} />
      </mesh>
    </group>
  );
}

function Bunny({ position, color }: { position: Vec; color: string }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.12, 0]}>
        <sphereGeometry args={[0.13, 16, 12]} />
        <Mat color={color} rough={0.95} />
      </mesh>
      <mesh castShadow position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.1, 16, 12]} />
        <Mat color={color} rough={0.95} />
      </mesh>
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.045, 0.47, 0]} rotation={[0, 0, x * -0.15]} scale={[0.35, 1, 0.3]}>
          <sphereGeometry args={[0.11, 10, 8]} />
          <Mat color={color} rough={0.95} />
        </mesh>
      ))}
      {[-1, 1].map((x) => (
        <mesh key={x} position={[x * 0.04, 0.32, 0.088]}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <Mat color={P.ink} />
        </mesh>
      ))}
    </group>
  );
}

function ToteBag({ position, color, rot = 0 }: { position: Vec; color: string; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <Block args={[0.36, 0.34, 0.12]} position={[0, 0.17, 0]} color={color} radius={0.04} />
      <mesh position={[0, 0.36, 0]}>
        <torusGeometry args={[0.11, 0.015, 6, 20, Math.PI]} />
        <Mat color={P.woodDark} />
      </mesh>
      {[0.07, 0.15, 0.23].map((y) => (
        <mesh key={y} position={[0, y, 0.062]}>
          <boxGeometry args={[0.3, 0.012, 0.004]} />
          <Mat color={P.cream} />
        </mesh>
      ))}
    </group>
  );
}

function Hat({ position, color }: { position: Vec; color: string }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.12, 0.15, 0.17, 22]} />
        <Mat color={color} rough={0.95} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.025, 28]} />
        <Mat color={color} rough={0.95} />
      </mesh>
    </group>
  );
}

function FlowerVase({ position }: { position: Vec }) {
  const cols = [P.rose, P.marigold, P.berry, P.irisSoft, "#F6D36B"];
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 0.22, 16]} />
        <Mat color={P.tealSoft} rough={0.35} />
      </mesh>
      {cols.map((c, i) => {
        const a = (i / cols.length) * Math.PI * 2;
        return (
          <group key={i}>
            <mesh position={[Math.cos(a) * 0.04, 0.3, Math.sin(a) * 0.04]} rotation={[Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25]}>
              <cylinderGeometry args={[0.006, 0.006, 0.26, 4]} />
              <Mat color="#4A8A57" />
            </mesh>
            <mesh position={[Math.cos(a) * 0.09, 0.45, Math.sin(a) * 0.09]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <Mat color={c} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Chair({ position, rot = 0, color = P.teal }: { position: Vec; rot?: number; color?: string }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <Block args={[0.48, 0.07, 0.48]} position={[0, 0.48, 0]} color={color} radius={0.03} />
      <Block args={[0.48, 0.52, 0.06]} position={[0, 0.78, -0.22]} color={color} radius={0.03} />
      {[
        [-0.2, -0.2],
        [0.2, -0.2],
        [-0.2, 0.2],
        [0.2, 0.2],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.23, z]} castShadow>
          <cylinderGeometry args={[0.022, 0.018, 0.46, 8]} />
          <Mat color={P.woodDark} />
        </mesh>
      ))}
    </group>
  );
}

function Table({ args, position, color = P.wood, legInset = 0.09 }: { args: Vec; position: Vec; color?: string; legInset?: number }) {
  const [w, h, d] = args;
  return (
    <group position={position}>
      <Block args={[w, 0.06, d]} position={[0, h, 0]} color={color} radius={0.025} />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (w / 2 - legInset), h / 2, sz * (d / 2 - legInset)]} castShadow>
          <cylinderGeometry args={[0.03, 0.024, h, 8]} />
          <Mat color={P.woodDark} />
        </mesh>
      ))}
    </group>
  );
}

/* ================= STASIUN ================= */

/** Website: meja komputer dengan layar menampilkan website toko */
export function WebsiteDesk() {
  const screen = useMemo(
    () =>
      canvasTex(512, 320, (g) => {
        g.fillStyle = "#FDF6EE";
        g.fillRect(0, 0, 512, 320);
        g.fillStyle = "#2A2235";
        g.fillRect(0, 0, 512, 34);
        g.fillStyle = "#F2A93B";
        g.beginPath();
        g.arc(22, 17, 7, 0, 7);
        g.fill();
        g.fillStyle = "#fff";
        g.fillRect(40, 13, 90, 8);
        const grd = g.createLinearGradient(0, 40, 512, 150);
        grd.addColorStop(0, "#9B2C5E");
        grd.addColorStop(0.6, "#D4547D");
        grd.addColorStop(1, "#F2A93B");
        g.fillStyle = grd;
        g.fillRect(16, 46, 480, 112);
        g.fillStyle = "rgba(255,255,255,.95)";
        g.fillRect(36, 72, 210, 18);
        g.fillRect(36, 98, 160, 10);
        g.fillStyle = "#2A2235";
        g.fillRect(36, 122, 80, 22);
        const cards = ["#F4B6C6", "#8FD0C5", "#F6C979", "#B9AEEB"];
        cards.forEach((c, i) => {
          g.fillStyle = "#fff";
          g.fillRect(16 + i * 122, 172, 112, 132);
          g.fillStyle = c;
          g.fillRect(24 + i * 122, 180, 96, 78);
          g.fillStyle = "#2A2235";
          g.fillRect(24 + i * 122, 266, 70, 8);
          g.fillStyle = "#9B2C5E";
          g.fillRect(24 + i * 122, 282, 44, 8);
        });
      }),
    []
  );
  return (
    <group position={[-5, 0, -5.65]}>
      <Table args={[2.3, 0.78, 0.95]} position={[0, 0, 0]} color={P.woodLight} />
      {/* laci samping */}
      <Block args={[0.5, 0.7, 0.85]} position={[0.82, 0.38, 0]} color={P.cream} radius={0.03} />
      {[0.2, 0.5].map((y) => (
        <mesh key={y} position={[0.82, y, 0.43]}>
          <boxGeometry args={[0.18, 0.03, 0.02]} />
          <Mat color={P.gold} metal={0.6} rough={0.3} />
        </mesh>
      ))}
      {/* monitor */}
      <mesh position={[0, 0.95, -0.2]} castShadow>
        <cylinderGeometry args={[0.04, 0.06, 0.3, 12]} />
        <Mat color={P.metal} metal={0.4} rough={0.4} />
      </mesh>
      <Block args={[0.34, 0.025, 0.22]} position={[0, 0.82, -0.2]} color={P.metal} radius={0.01} />
      <Block args={[1.42, 0.9, 0.06]} position={[0, 1.5, -0.24]} color="#1F1A28" radius={0.035} />
      <mesh position={[0, 1.52, -0.205]}>
        <planeGeometry args={[1.32, 0.8]} />
        <meshBasicMaterial map={screen} toneMapped={false} />
      </mesh>
      {/* papan ketik & tetikus */}
      <Block args={[0.62, 0.025, 0.2]} position={[-0.05, 0.825, 0.18]} color="#EDE6EF" radius={0.01} />
      <Block args={[0.08, 0.025, 0.12]} position={[0.45, 0.825, 0.2]} color="#EDE6EF" radius={0.03} />
      <mesh position={[-0.85, 0.88, 0.1]} castShadow>
        <cylinderGeometry args={[0.06, 0.05, 0.13, 14]} />
        <Mat color={P.berry} rough={0.4} />
      </mesh>
      <Plant position={[-0.92, 0.81, -0.25]} s={0.42} />
      <Chair position={[-0.05, 0, 0.75]} rot={Math.PI} color={P.iris} />
    </group>
  );
}

/** Ringkasan: kalender dinding + jam yang berjalan sesuai waktu asli */
export function WallCalendar() {
  const cal = useMemo(
    () =>
      canvasTex(256, 300, (g) => {
        g.fillStyle = "#FFFDF9";
        g.fillRect(0, 0, 256, 300);
        const grd = g.createLinearGradient(0, 0, 256, 0);
        grd.addColorStop(0, "#9B2C5E");
        grd.addColorStop(1, "#E8708F");
        g.fillStyle = grd;
        g.fillRect(0, 0, 256, 64);
        g.fillStyle = "#fff";
        g.font = "bold 30px sans-serif";
        g.textAlign = "center";
        const now = new Date();
        g.fillText(["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"][now.getMonth()], 128, 43);
        for (let r = 0; r < 5; r++)
          for (let c = 0; c < 7; c++) {
            const d = r * 7 + c + 1;
            if (d > 31) continue;
            const x = 22 + c * 35;
            const y = 98 + r * 42;
            if (d === now.getDate()) {
              g.fillStyle = "#F2A93B";
              g.beginPath();
              g.arc(x, y - 8, 16, 0, 7);
              g.fill();
            }
            g.fillStyle = d % 7 === 0 ? "#9B2C5E" : "#2A2235";
            g.font = "600 17px sans-serif";
            g.fillText(String(d), x, y);
          }
      }),
    []
  );
  const hourRef = useRef<THREE.Mesh>(null);
  const minRef = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const d = new Date();
    if (hourRef.current) hourRef.current.rotation.z = -((d.getHours() % 12) + d.getMinutes() / 60) * (Math.PI / 6);
    if (minRef.current) minRef.current.rotation.z = -(d.getMinutes() + d.getSeconds() / 60) * (Math.PI / 30);
  });
  return (
    <group position={[-1.9, 0, -6.47]}>
      <Block args={[0.98, 1.18, 0.04]} position={[0.12, 2.42, 0.02]} color={P.woodLight} radius={0.015} />
      <mesh position={[0.12, 2.42, 0.045]}>
        <planeGeometry args={[0.9, 1.08]} />
        <meshStandardMaterial map={cal} roughness={0.9} />
      </mesh>
      {/* jam */}
      <group position={[-0.5, 3.35, 0.05]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.06, 36]} />
          <Mat color={P.teal} />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <circleGeometry args={[0.25, 36]} />
          <Mat color={P.cream} />
        </mesh>
        <mesh ref={hourRef} position={[0, 0, 0.04]}>
          <boxGeometry args={[0.025, 0.14, 0.01]} />
          <Mat color={P.ink} />
        </mesh>
        <mesh ref={minRef} position={[0, 0, 0.045]}>
          <boxGeometry args={[0.016, 0.21, 0.01]} />
          <Mat color={P.berry} />
        </mesh>
      </group>
      {/* catatan tempel */}
      <Block args={[0.26, 0.26, 0.01]} position={[0.82, 2.0, 0.02]} rotation={[0, 0, 0.12]} color="#F6D36B" radius={0.004} cast={false} />
    </group>
  );
}

/** Pesanan: papan gabus dengan catatan, pin, dan benang penghubung */
export function Corkboard({ notes = 7 }: { notes?: number }) {
  const cork = useMemo(
    () =>
      canvasTex(256, 160, (g) => {
        g.fillStyle = "#C79A66";
        g.fillRect(0, 0, 256, 160);
        for (let i = 0; i < 1600; i++) {
          g.fillStyle = Math.random() > 0.5 ? "rgba(120,80,40,.25)" : "rgba(240,210,160,.25)";
          g.fillRect(Math.random() * 256, Math.random() * 160, 2, 2);
        }
      }),
    []
  );
  const colors = ["#FFF3B0", "#FBD3DE", "#CDEDE6", "#E2DCFA", "#FFE1BD", "#FFFFFF", "#FBD3DE", "#CDEDE6"];
  const spots: [number, number, number][] = [
    [-0.85, 0.42, -0.06],
    [-0.3, 0.38, 0.05],
    [0.28, 0.45, -0.04],
    [0.85, 0.36, 0.07],
    [-0.65, -0.25, 0.08],
    [-0.05, -0.28, -0.05],
    [0.55, -0.22, 0.04],
    [0.98, -0.35, -0.08],
  ];
  const n = Math.max(2, Math.min(8, notes));
  const pins = spots.slice(0, n).map(([x, y]) => new THREE.Vector3(x, y + 0.16, 0.06));
  const thread = useMemo(() => {
    if (pins.length < 2) return null;
    const pts: THREE.Vector3[] = [];
    pins.forEach((p, i) => {
      pts.push(p);
      if (i < pins.length - 1) pts.push(p.clone().lerp(pins[i + 1], 0.5).add(new THREE.Vector3(0, -0.1, 0.01)));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.008, 5, false);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={[0.95, 2.25, -6.44]}>
      <Block args={[2.8, 1.8, 0.06]} position={[0, 0, 0]} color={P.woodDark} radius={0.02} />
      <mesh position={[0, 0, 0.035]}>
        <planeGeometry args={[2.6, 1.6]} />
        <meshStandardMaterial map={cork} roughness={1} />
      </mesh>
      {spots.slice(0, n).map(([x, y, r], i) => (
        <group key={i} position={[x, y, 0.045]} rotation={[0, 0, r]}>
          <mesh castShadow>
            <boxGeometry args={[0.42, 0.42, 0.006]} />
            <Mat color={colors[i]} rough={0.9} />
          </mesh>
          {[0.08, 0, -0.08].map((ly) => (
            <mesh key={ly} position={[-0.02, ly - 0.03, 0.005]}>
              <boxGeometry args={[0.28, 0.022, 0.002]} />
              <Mat color="#CBBFD2" />
            </mesh>
          ))}
          <mesh position={[0, 0.16, 0.02]}>
            <sphereGeometry args={[0.03, 10, 8]} />
            <Mat color={[P.berry, P.teal, P.marigold, P.iris][i % 4]} rough={0.3} />
          </mesh>
        </group>
      ))}
      {thread && (
        <mesh geometry={thread}>
          <Mat color="#C2364F" />
        </mesh>
      )}
    </group>
  );
}

/** Produk: rak karya penuh hasil rajutan */
export function ProductShelf() {
  const W = 2.3;
  const shelves = [0.12, 0.78, 1.42, 2.06];
  return (
    <group position={[4.6, 0, -5.9]}>
      {[-1, 1].map((s) => (
        <Block key={s} args={[0.07, 2.75, 0.55]} position={[(s * W) / 2, 1.375, 0]} color={P.wood} radius={0.02} />
      ))}
      <Block args={[W, 2.75, 0.03]} position={[0, 1.375, -0.26]} color="#E9C9B5" radius={0.01} />
      {shelves.map((y) => (
        <Block key={y} args={[W, 0.05, 0.55]} position={[0, y, 0]} color={P.woodLight} radius={0.015} />
      ))}
      <Block args={[W + 0.1, 0.07, 0.6]} position={[0, 2.76, 0]} color={P.wood} radius={0.02} />
      {/* baris 1 */}
      <ToteBag position={[-0.75, 0.15, 0.02]} color={P.teal} />
      <ToteBag position={[-0.3, 0.15, 0.02]} color={P.berry} rot={0.1} />
      <Hat position={[0.35, 0.15, 0.02]} color={P.tealSoft} />
      <Hat position={[0.85, 0.15, 0.02]} color={P.marigold} />
      {/* baris 2 */}
      <Bear position={[-0.85, 0.81, 0.04]} color="#B07A4F" />
      <Bunny position={[-0.4, 0.81, 0.04]} color={P.roseSoft} />
      <Bear position={[0.05, 0.81, 0.04]} color={P.cream} s={0.9} rot={-0.2} />
      <FlowerVase position={[0.6, 0.81, 0.02]} />
      <YarnBall position={[0.95, 0.96, 0.04]} color={P.iris} r={0.13} />
      {/* baris 3 */}
      {[P.berry, P.marigold, P.teal, P.rose, P.irisSoft, P.tealSoft].map((c, i) => (
        <YarnBall key={i} position={[-0.88 + i * 0.35, 1.6, 0.04]} color={c} r={0.14} />
      ))}
      {/* baris 4 */}
      <Bunny position={[-0.7, 2.09, 0.04]} color={P.irisSoft} />
      <ToteBag position={[-0.15, 2.09, 0.02]} color={P.marigold} rot={-0.15} />
      <Bear position={[0.45, 2.09, 0.04]} color={P.rose} s={0.85} />
      <FlowerVase position={[0.9, 2.09, 0.02]} />
      {/* label harga */}
      {[-0.6, 0.2, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.73, 0.285]}>
          <boxGeometry args={[0.18, 0.08, 0.005]} />
          <Mat color={P.cream} />
        </mesh>
      ))}
    </group>
  );
}

/** Harga Adil: meja hitung dengan kalkulator, timbangan, lampu */
export function PricingDesk() {
  const calc = useMemo(
    () =>
      canvasTex(128, 180, (g) => {
        g.fillStyle = "#2A2235";
        g.fillRect(0, 0, 128, 180);
        g.fillStyle = "#BFE7D9";
        g.fillRect(12, 12, 104, 36);
        g.fillStyle = "#1E7C74";
        g.font = "bold 22px monospace";
        g.textAlign = "right";
        g.fillText("95.000", 110, 38);
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 4; c++) {
            g.fillStyle = c === 3 ? "#F2A93B" : r === 3 && c === 2 ? "#9B2C5E" : "#EDE6EF";
            g.fillRect(12 + c * 27, 60 + r * 28, 22, 22);
          }
      }),
    []
  );
  return (
    <group position={[-7.15, 0, -2.4]} rotation={[0, Math.PI / 2, 0]}>
      <Table args={[2.1, 0.8, 0.95]} position={[0, 0, 0]} color={P.wood} />
      {/* kalkulator */}
      <mesh position={[0.25, 0.845, 0.12]} rotation={[-Math.PI / 2 + 0.12, 0, 0.1]} castShadow>
        <boxGeometry args={[0.26, 0.36, 0.03]} />
        <meshStandardMaterial map={calc} roughness={0.5} />
      </mesh>
      {/* buku catatan & pensil */}
      <Block args={[0.42, 0.03, 0.3]} position={[-0.35, 0.845, 0.12]} rotation={[0, -0.15, 0]} color={P.berry} radius={0.008} />
      <Block args={[0.4, 0.012, 0.28]} position={[-0.35, 0.866, 0.12]} rotation={[0, -0.15, 0]} color={P.cream} radius={0.004} />
      <mesh position={[-0.1, 0.875, 0.23]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.2, 6]} />
        <Mat color={P.marigold} />
      </mesh>
      {/* timbangan */}
      <group position={[0.72, 0.83, -0.18]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.02, 0.4, 8]} />
          <Mat color={P.gold} metal={0.7} rough={0.3} />
        </mesh>
        <mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.01, 0.42, 6]} />
          <Mat color={P.gold} metal={0.7} rough={0.3} />
        </mesh>
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.27, 0]}>
            <cylinderGeometry args={[0.09, 0.07, 0.025, 18]} />
            <Mat color={P.gold} metal={0.7} rough={0.3} />
          </mesh>
        ))}
        <YarnBall position={[-0.2, 0.34, 0]} color={P.rose} r={0.06} />
        <mesh position={[0.2, 0.3, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.04, 12]} />
          <Mat color={P.gold} metal={0.8} rough={0.25} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.03, 18]} />
          <Mat color={P.gold} metal={0.7} rough={0.3} />
        </mesh>
      </group>
      {/* lampu meja */}
      <group position={[-0.8, 0.83, -0.25]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.04, 18]} />
          <Mat color={P.ink} />
        </mesh>
        <mesh position={[0.05, 0.25, 0]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.012, 0.012, 0.48, 6]} />
          <Mat color={P.ink} />
        </mesh>
        <mesh position={[0.2, 0.47, 0]} rotation={[0, 0, -2.2]}>
          <coneGeometry args={[0.12, 0.18, 18, 1, true]} />
          <meshStandardMaterial color={P.marigold} side={THREE.DoubleSide} roughness={0.5} />
        </mesh>
        <mesh position={[0.24, 0.43, 0]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshBasicMaterial color="#FFF1C9" toneMapped={false} />
        </mesh>
      </group>
      <Chair position={[0, 0, 0.75]} rot={Math.PI} color={P.teal} />
    </group>
  );
}

/** Keuangan: lemari pendek dengan kasir & celengan babi */
export function MoneyCorner() {
  return (
    <group position={[-7.15, 0, 0.7]} rotation={[0, Math.PI / 2, 0]}>
      <Block args={[1.4, 0.85, 0.7]} position={[0, 0.425, 0]} color={P.cream} radius={0.04} />
      {[-0.35, 0.35].map((x) => (
        <group key={x}>
          <Block args={[0.62, 0.7, 0.02]} position={[x, 0.43, 0.355]} color="#F1E3D3" radius={0.01} />
          <mesh position={[x + (x < 0 ? 0.24 : -0.24), 0.45, 0.37]}>
            <sphereGeometry args={[0.025, 8, 8]} />
            <Mat color={P.gold} metal={0.6} rough={0.3} />
          </mesh>
        </group>
      ))}
      {/* celengan babi */}
      <group position={[0.3, 0.86, 0.02]} rotation={[0, -0.5, 0]}>
        <mesh castShadow position={[0, 0.2, 0]} scale={[1.15, 0.95, 0.95]}>
          <sphereGeometry args={[0.2, 24, 18]} />
          <Mat color="#F2A0B3" rough={0.45} />
        </mesh>
        <mesh position={[0.23, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.08, 0.06, 16]} />
          <Mat color="#E98BA2" rough={0.45} />
        </mesh>
        {[-0.03, 0.03].map((z) => (
          <mesh key={z} position={[0.265, 0.2, z]}>
            <sphereGeometry args={[0.012, 6, 6]} />
            <Mat color={P.berry} />
          </mesh>
        ))}
        {[-0.07, 0.07].map((z) => (
          <mesh key={z} position={[0.12, 0.37, z]} rotation={[0, 0, -0.4]}>
            <coneGeometry args={[0.05, 0.08, 10]} />
            <Mat color="#E98BA2" />
          </mesh>
        ))}
        {[
          [-0.12, -0.1],
          [-0.12, 0.1],
          [0.1, -0.1],
          [0.1, 0.1],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.04, z]}>
            <cylinderGeometry args={[0.035, 0.035, 0.08, 10]} />
            <Mat color="#E98BA2" />
          </mesh>
        ))}
        {[-1, 1].map((z) => (
          <mesh key={z} position={[0.17, 0.25, z * 0.1]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <Mat color={P.ink} />
          </mesh>
        ))}
        <mesh position={[-0.02, 0.39, 0]}>
          <boxGeometry args={[0.1, 0.01, 0.02]} />
          <Mat color={P.berry} />
        </mesh>
      </group>
      {/* kotak kasir */}
      <group position={[-0.32, 0.86, 0]}>
        <Block args={[0.5, 0.22, 0.4]} position={[0, 0.11, 0]} color={P.teal} radius={0.03} />
        <Block args={[0.4, 0.16, 0.06]} position={[0, 0.3, -0.1]} rotation={[-0.4, 0, 0]} color="#1F1A28" radius={0.015} />
        <mesh position={[0, 0.3, -0.065]} rotation={[-0.4, 0, 0]}>
          <planeGeometry args={[0.34, 0.1]} />
          <meshBasicMaterial color="#B9F0DA" toneMapped={false} />
        </mesh>
        {/* tumpukan koin */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0.32, 0.015 + i * 0.026, 0.12]}>
            <cylinderGeometry args={[0.045, 0.045, 0.022, 16]} />
            <Mat color={P.gold} metal={0.85} rough={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Persediaan: lemari bahan & alat + keranjang benang + papan alat */
export function StorageCabinet() {
  return (
    <group position={[7.2, 0, -2.45]} rotation={[0, -Math.PI / 2, 0]}>
      <Block args={[1.6, 1.3, 0.65]} position={[0, 0.65, 0]} color={P.teal} radius={0.04} />
      {[0, 1, 2].map((r) =>
        [-0.4, 0.4].map((x) => (
          <group key={`${r}${x}`}>
            <Block args={[0.72, 0.36, 0.02]} position={[x, 0.24 + r * 0.4, 0.33]} color="#2A8B82" radius={0.012} />
            <mesh position={[x, 0.3 + r * 0.4, 0.35]}>
              <boxGeometry args={[0.2, 0.06, 0.008]} />
              <Mat color={P.cream} />
            </mesh>
            <mesh position={[x, 0.2 + r * 0.4, 0.35]}>
              <boxGeometry args={[0.14, 0.025, 0.02]} />
              <Mat color={P.gold} metal={0.6} rough={0.3} />
            </mesh>
          </group>
        ))
      )}
      {/* rak terbuka atas */}
      <Block args={[1.6, 0.05, 0.5]} position={[0, 1.75, -0.05]} color={P.woodLight} radius={0.015} />
      {[-0.78, 0.78].map((x) => (
        <Block key={x} args={[0.05, 0.5, 0.5]} position={[x, 1.52, -0.05]} color={P.woodLight} radius={0.01} />
      ))}
      {[P.rose, P.marigold, P.iris, P.berry].map((c, i) => (
        <YarnBall key={i} position={[-0.55 + i * 0.37, 1.45, 0]} color={c} r={0.13} />
      ))}
      {[P.tealSoft, P.roseSoft, P.marigold].map((c, i) => (
        <YarnBall key={i} position={[-0.45 + i * 0.45, 1.92, -0.05]} color={c} r={0.12} />
      ))}
      {/* keranjang benang */}
      <group position={[0.35, 0, 0.75]}>
        <mesh position={[0, 0.17, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.27, 0.34, 24, 1, true]} />
          <meshStandardMaterial color="#C99A5B" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        {[0.06, 0.15, 0.24, 0.32].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.27 + y * 0.2, 0.012, 5, 30]} />
            <Mat color="#A87A43" />
          </mesh>
        ))}
        <YarnBall position={[-0.1, 0.34, 0.05]} color={P.berry} r={0.13} />
        <YarnBall position={[0.12, 0.36, -0.06]} color={P.teal} r={0.12} />
        <YarnBall position={[0.05, 0.4, 0.13]} color={P.marigold} r={0.11} tail />
      </group>
      {/* hakpen & gunting di atas lemari */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.5 + i * 0.07, 1.34, 0.12]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.32, 6]} />
          <Mat color={[P.rose, P.iris, P.marigold][i]} rough={0.4} />
        </mesh>
      ))}
      <group position={[0.35, 1.32, 0.12]} rotation={[-Math.PI / 2, 0, 0.5]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, s * 0.03, 0]} rotation={[0, 0, s * 0.15]}>
            <torusGeometry args={[0.035, 0.012, 6, 14]} />
            <Mat color={P.berry} />
          </mesh>
        ))}
        <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.025, 0.2, 6]} />
          <Mat color={P.metal} metal={0.7} rough={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/** Kelola Pengguna: pintu + papan kunci & kartu tanda pengenal */
export function KeyRack() {
  return (
    <group position={[7.97, 0, 1.0]} rotation={[0, -Math.PI / 2, 0]}>
      {/* pintu */}
      <Block args={[1.2, 2.4, 0.06]} position={[0.2, 1.2, 0.02]} color={P.trim} radius={0.02} />
      <Block args={[1.05, 2.28, 0.05]} position={[0.2, 1.15, 0.05]} color={P.iris} radius={0.02} />
      {[0.6, 1.55].map((y) => (
        <Block key={y} args={[0.8, y === 0.6 ? 0.75 : 0.9, 0.02]} position={[0.2, y, 0.085]} color="#6A5BC2" radius={0.015} />
      ))}
      <mesh position={[0.6, 1.1, 0.12]}>
        <sphereGeometry args={[0.045, 12, 10]} />
        <Mat color={P.gold} metal={0.8} rough={0.25} />
      </mesh>
      {/* papan kunci */}
      <group position={[-0.75, 1.55, 0.03]}>
        <Block args={[0.55, 0.62, 0.05]} color={P.woodLight} radius={0.02} />
        {[0, 1, 2].map((i) => (
          <group key={i} position={[-0.17 + i * 0.17, 0.15, 0.04]}>
            <mesh>
              <cylinderGeometry args={[0.012, 0.012, 0.06, 6]} />
              <Mat color={P.metal} metal={0.6} />
            </mesh>
            <mesh position={[0, -0.1, 0.01]}>
              <torusGeometry args={[0.03, 0.008, 6, 14]} />
              <Mat color={P.gold} metal={0.8} rough={0.25} />
            </mesh>
            <mesh position={[0, -0.19, 0.01]}>
              <boxGeometry args={[0.018, 0.12, 0.008]} />
              <Mat color={P.gold} metal={0.8} rough={0.25} />
            </mesh>
          </group>
        ))}
        {[P.berry, P.teal].map((c, i) => (
          <group key={c} position={[-0.12 + i * 0.24, -0.2, 0.04]}>
            <mesh>
              <boxGeometry args={[0.13, 0.17, 0.008]} />
              <Mat color="#FFFFFF" />
            </mesh>
            <mesh position={[0, 0.045, 0.005]}>
              <boxGeometry args={[0.13, 0.04, 0.002]} />
              <Mat color={c} />
            </mesh>
            <mesh position={[0, -0.01, 0.006]}>
              <circleGeometry args={[0.025, 12]} />
              <Mat color={c} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/** Tim & Tugas: meja bundar kerja bersama + papan tugas berdiri */
export function TeamTable() {
  const board = useMemo(
    () =>
      canvasTex(256, 192, (g) => {
        g.fillStyle = "#FFFFFF";
        g.fillRect(0, 0, 256, 192);
        const cols = [
          ["#FBD3DE", "#9B2C5E"],
          ["#FFE1BD", "#B9740F"],
          ["#CDEDE6", "#1E7C74"],
        ];
        cols.forEach(([bg, fg], i) => {
          g.fillStyle = fg;
          g.fillRect(10 + i * 82, 10, 72, 14);
          for (let k = 0; k < 3 - (i === 2 ? 1 : 0); k++) {
            g.fillStyle = bg;
            g.fillRect(10 + i * 82, 32 + k * 50, 72, 42);
            g.fillStyle = fg;
            g.fillRect(16 + i * 82, 40 + k * 50, 40, 5);
            g.fillRect(16 + i * 82, 50 + k * 50, 26, 5);
          }
        });
      }),
    []
  );
  return (
    <group position={[-1.1, 0, -2.0]}>
      {/* meja bundar */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 0.85, 0.06, 40]} />
        <Mat color={P.woodLight} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 0.74, 14]} />
        <Mat color={P.woodDark} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.38, 0.42, 0.04, 24]} />
        <Mat color={P.woodDark} />
      </mesh>
      {/* bangku */}
      {[
        [0, 1.15, P.berry],
        [-1.05, -0.45, P.marigold],
        [1.05, -0.45, P.teal],
      ].map(([x, z, c], i) => (
        <group key={i} position={[x as number, 0, z as number]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.09, 22]} />
            <Mat color={c as string} rough={0.9} />
          </mesh>
          {[0, 2.1, 4.2].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.15, 0.2, Math.sin(a) * 0.15]} rotation={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]}>
              <cylinderGeometry args={[0.02, 0.02, 0.42, 6]} />
              <Mat color={P.woodDark} />
            </mesh>
          ))}
        </group>
      ))}
      {/* di atas meja */}
      <YarnBall position={[-0.3, 0.92, 0.15]} color={P.rose} r={0.13} tail />
      <YarnBall position={[0.32, 0.9, -0.2]} color={P.teal} r={0.12} />
      <Block args={[0.3, 0.02, 0.4]} position={[0.2, 0.8, 0.3]} rotation={[0, 0.4, 0]} color={P.marigold} radius={0.008} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.2 + Math.sin(0.4) * (-0.1 + i * 0.1), 0.812, 0.3 + Math.cos(0.4) * (-0.1 + i * 0.1)]} rotation={[-Math.PI / 2, 0, 0.4]}>
          <planeGeometry args={[0.2, 0.04]} />
          <Mat color={i === 2 ? P.cream : "#FFFFFF"} />
        </mesh>
      ))}
      {/* papan tugas berdiri */}
      <group position={[0.95, 0, -0.95]} rotation={[0, -0.5, 0]}>
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, 0.75, 0]} rotation={[0.08, 0, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 1.5, 6]} />
            <Mat color={P.woodDark} />
          </mesh>
        ))}
        <Block args={[1.05, 0.8, 0.04]} position={[0, 1.15, 0.03]} color={P.iris} radius={0.02} />
        <mesh position={[0, 1.15, 0.055]}>
          <planeGeometry args={[0.95, 0.7]} />
          <meshStandardMaterial map={board} roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/** Pengaturan: kursi santai, meja samping, lampu berdiri, selimut rajut */
export function CozyCorner() {
  return (
    <group position={[3.0, 0, -0.45]} rotation={[0, -0.35, 0]}>
      <group>
        <Block args={[1.05, 0.38, 0.9]} position={[0, 0.3, 0]} color={P.marigold} radius={0.1} rough={1} />
        <Block args={[1.05, 0.8, 0.24]} position={[0, 0.78, -0.36]} rotation={[-0.1, 0, 0]} color={P.marigold} radius={0.1} rough={1} />
        {[-0.48, 0.48].map((x) => (
          <Block key={x} args={[0.2, 0.55, 0.9]} position={[x, 0.5, 0]} color="#E39A2C" radius={0.09} rough={1} />
        ))}
        <Block args={[0.86, 0.12, 0.7]} position={[0, 0.54, 0.06]} color="#F5BE5E" radius={0.06} rough={1} />
        {/* selimut rajut */}
        <Block args={[0.5, 0.05, 0.75]} position={[0.18, 0.62, 0.15]} rotation={[0, 0, -0.08]} color={P.tealSoft} radius={0.02} rough={1} />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0.18, 0.648, -0.15 + i * 0.18]}>
            <boxGeometry args={[0.5, 0.005, 0.04]} />
            <Mat color={P.teal} />
          </mesh>
        ))}
        {/* bantal */}
        <mesh position={[-0.2, 0.75, -0.18]} rotation={[0.3, 0.2, 0.2]} scale={[1, 1, 0.45]} castShadow>
          <sphereGeometry args={[0.2, 16, 12]} />
          <Mat color={P.rose} rough={1} />
        </mesh>
        {[
          [-0.4, -0.35],
          [0.4, -0.35],
          [-0.4, 0.35],
          [0.4, 0.35],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.06, z]}>
            <cylinderGeometry args={[0.03, 0.02, 0.12, 8]} />
            <Mat color={P.woodDark} />
          </mesh>
        ))}
      </group>
      {/* meja samping */}
      <group position={[0.95, 0, 0.15]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.04, 24]} />
          <Mat color={P.woodLight} />
        </mesh>
        <mesh position={[0, 0.27, 0]}>
          <cylinderGeometry args={[0.03, 0.05, 0.54, 10]} />
          <Mat color={P.woodDark} />
        </mesh>
        <mesh position={[-0.05, 0.62, 0.05]} castShadow>
          <cylinderGeometry args={[0.05, 0.045, 0.1, 14]} />
          <Mat color={P.iris} rough={0.4} />
        </mesh>
        <Block args={[0.2, 0.04, 0.26]} position={[0.1, 0.59, -0.05]} color={P.berry} radius={0.008} />
      </group>
      {/* lampu berdiri */}
      <group position={[-0.85, 0, -0.35]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 0.04, 20]} />
          <Mat color={P.ink} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 1.6, 8]} />
          <Mat color={P.ink} />
        </mesh>
        <mesh position={[0, 1.66, 0]}>
          <cylinderGeometry args={[0.18, 0.28, 0.32, 24, 1, true]} />
          <meshStandardMaterial color="#FCEBD0" side={THREE.DoubleSide} emissive="#F6C979" emissiveIntensity={0.35} />
        </mesh>
      </group>
      {/* gulungan benang di lantai */}
      <YarnBall position={[0.55, 0.13, 0.7]} color={P.berry} r={0.13} tail />
    </group>
  );
}

/** Gembok untuk benda yang tidak boleh dibuka */
export function Padlock({ position }: { position: Vec }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ref.current) ref.current.position.y = position[1] + Math.sin(s.clock.elapsedTime * 2) * 0.04;
  });
  return (
    <group ref={ref} position={position}>
      <Block args={[0.32, 0.26, 0.12]} color="#5B5870" radius={0.04} />
      <mesh position={[0, 0.16, 0]}>
        <torusGeometry args={[0.1, 0.026, 8, 20, Math.PI]} />
        <Mat color={P.metal} metal={0.6} rough={0.3} />
      </mesh>
      <mesh position={[0, -0.01, 0.065]}>
        <circleGeometry args={[0.035, 12]} />
        <Mat color={P.gold} metal={0.6} />
      </mesh>
    </group>
  );
}
