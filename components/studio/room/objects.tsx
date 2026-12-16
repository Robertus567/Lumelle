"use client";
import { monthNames } from "@/lib/format";
import { texLang } from "@/lib/i18n";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { ROOM, type Vec } from "./layout";
import { RectWindow, WalkSideWalls } from "./rooms";
import { doorAnim } from "./Avatar";
import { useSky, skyColor } from "@/lib/client/daynight";

/* Semua benda dibangun dari bentuk dasar + tekstur yang digambar kode (tanpa model/aset luar). */

export const P = {
  wall: "#F7F2EC",
  wallSide: "#F2ECE4",
  wainscot: "#BFB3A2",
  wainscotSide: "#B6AA98",
  trim: "#FFFFFF",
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
export function RoomShell({ quality, walk = false }: { quality: "low" | "high"; walk?: boolean }) {
  const floor = useFloorTex();
  const wallTex = useWallTex(P.wall);
  const W = ROOM.x * 2;
  // mode jalan: ruangan tertutup dinding depan, jadi lantai & dinding cukup sampai sana
  const zEnd = walk ? ROOM.zFront : ROOM.extend;
  const depth = -ROOM.zBack + zEnd;
  const midZ = (ROOM.zBack + zEnd) / 2;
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
      {/* dinding kiri & kanan (mode jalan: berlubang untuk pintu kamar tidur & kamar mandi) */}
      {walk ? (
        <WalkSideWalls wallTex={wallTex} wain={wain} wainColor={P.wainscotSide} />
      ) : (
        [-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * ROOM.x, ROOM.h / 2, midZ]} rotation={[0, -s * Math.PI / 2, 0]} receiveShadow>
              <planeGeometry args={[depth, ROOM.h]} />
              <meshStandardMaterial map={wallTex} roughness={0.95} color="#F7F3EE" />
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
        ))
      )}
      {/* jendela persegi berkusen putih, sama dengan jendela rumah dari luar */}
      <RectWindow position={[-ROOM.x + 0.04, 2.7, -4.9]} rotation={[0, Math.PI / 2, 0]} w={1.9} h={1.6} />
      <RectWindow position={[ROOM.x - 0.04, 2.7, -4.6]} rotation={[0, -Math.PI / 2, 0]} w={1.9} h={1.6} />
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
      <Plant position={[7.3, 0, 2.6]} s={1.2} />
      <Plant position={[-7.3, 0, 3.0]} s={1.0} leaf="#4F9363" />
      {quality === "high" && <WallShelf position={[-1.9, 4.55, ROOM.zBack + 0.14]} />}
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
        g.fillText(monthNames(texLang()).map((m) => m.toUpperCase())[now.getMonth()], 128, 43);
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
/** Kelola Pengguna: loker tim berwarna, tiap pintu ada papan nama dan kartu tanda pengenal. */
export function TeamLockers() {
  const cols = [P.berry, P.teal, P.marigold];
  return (
    <group position={[7.68, 0, -0.35]} rotation={[0, -Math.PI / 2, 0]}>
      {/* rangka */}
      <Block args={[1.42, 2.02, 0.5]} position={[0, 1.03, 0]} color={P.cream} radius={0.04} />
      <Block args={[1.46, 0.08, 0.54]} position={[0, 0.04, 0]} color={P.woodDark} radius={0.02} />
      {cols.map((c, i) => {
        const x = -0.45 + i * 0.45;
        return (
          <group key={c} position={[x, 1.07, 0.255]}>
            <Block args={[0.41, 1.86, 0.03]} color={c} radius={0.02} />
            {/* kisi-kisi udara */}
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} position={[0, 0.72 - k * 0.07, 0.02]}>
                <boxGeometry args={[0.26, 0.022, 0.01]} />
                <Mat color="#000" rough={0.9} />
              </mesh>
            ))}
            {/* papan nama */}
            <mesh position={[0, 0.38, 0.02]}>
              <boxGeometry args={[0.24, 0.09, 0.01]} />
              <Mat color="#FFFFFF" />
            </mesh>
            <mesh position={[-0.05, 0.38, 0.027]}>
              <boxGeometry args={[0.1, 0.018, 0.004]} />
              <Mat color={P.ink} />
            </mesh>
            {/* pegangan */}
            <mesh position={[0.14, 0.02, 0.04]}>
              <boxGeometry args={[0.03, 0.2, 0.03]} />
              <Mat color={P.metal} metal={0.7} rough={0.3} />
            </mesh>
            {/* kartu pengenal tergantung di loker tengah */}
            {i === 1 && (
              <group position={[0.14, -0.08, 0.07]}>
                <mesh position={[0, -0.07, 0]} rotation={[0, 0, 0.05]}>
                  <torusGeometry args={[0.07, 0.006, 6, 18, Math.PI]} />
                  <Mat color={P.rose} />
                </mesh>
                <mesh position={[0, -0.2, 0.005]}>
                  <boxGeometry args={[0.1, 0.13, 0.006]} />
                  <Mat color="#FFFFFF" />
                </mesh>
                <mesh position={[0, -0.18, 0.01]}>
                  <circleGeometry args={[0.025, 14]} />
                  <Mat color={P.iris} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
      {/* di atas loker: kotak benang & tanaman kecil */}
      <Block args={[0.42, 0.22, 0.32]} position={[-0.38, 2.16, 0]} color={P.woodLight} radius={0.03} />
      <YarnBall position={[-0.46, 2.32, 0.02]} color={P.rose} r={0.09} />
      <YarnBall position={[-0.3, 2.31, -0.04]} color={P.sky} r={0.08} />
      <Plant position={[0.42, 2.05, 0]} s={0.42} />
    </group>
  );
}

/** Pintu keluar: diklik untuk "Pergi ke tokomu". */
/** Pemandangan halaman depan yang terlihat saat pintu terbuka (diwarnai sesuai langit). */
function DoorOutside() {
  const sky = useSky();
  const tex = useMemo(
    () =>
      canvasTex(128, 256, (g) => {
        const grd = g.createLinearGradient(0, 0, 0, 256);
        grd.addColorStop(0, "#9ED3F2");
        grd.addColorStop(0.55, "#E4F3F6");
        g.fillStyle = grd;
        g.fillRect(0, 0, 128, 256);
        g.fillStyle = "#8CC47A";
        g.fillRect(0, 150, 128, 106);
        g.fillStyle = "#E9DCC6";
        g.beginPath();
        g.moveTo(44, 150);
        g.lineTo(84, 150);
        g.lineTo(128, 256);
        g.lineTo(0, 256);
        g.fill();
        g.fillStyle = "#5E9E5A";
        for (const [x, y, r] of [
          [10, 146, 22],
          [118, 140, 26],
          [30, 136, 14],
        ]) {
          g.beginPath();
          g.arc(x, y, r, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#F7F2EC";
        g.fillRect(52, 96, 30, 40);
        g.fillStyle = "#9B2C5E";
        g.beginPath();
        g.moveTo(48, 98);
        g.lineTo(67, 80);
        g.lineTo(86, 98);
        g.fill();
      }),
    []
  );
  return (
    <mesh position={[0, 1.17, 0.051]}>
      <planeGeometry args={[1.12, 2.34]} />
      <meshBasicMaterial map={tex} color={skyColor(sky, "#FFFFFF", "#38406E", "#FFC09A", 0.45)} toneMapped={false} />
    </mesh>
  );
}

export function TravelDoor({ glow = 0 }: { glow?: number }) {
  const leaf = useRef<THREE.Group>(null);
  const out = useRef<THREE.Group>(null);
  useFrame(() => {
    if (leaf.current) leaf.current.rotation.y = doorAnim.open * 1.55;
    if (out.current) out.current.visible = doorAnim.open > 0.01;
  });
  return (
    <group position={[7.97, 0, 1.35]} rotation={[0, -Math.PI / 2, 0]}>
      <Block args={[1.3, 2.48, 0.06]} position={[0, 1.24, 0.02]} color={P.trim} radius={0.02} />
      <group ref={out} visible={false}>
        <DoorOutside />
      </group>
      {/* daun pintu berengsel di sisi depan, membuka ke dalam ruangan */}
      <group ref={leaf} position={[0.56, 0, 0.05]}>
        <group position={[-0.56, 0, -0.05]}>
          <Block args={[1.12, 2.34, 0.05]} position={[0, 1.18, 0.05]} color={P.berry} radius={0.02} />
          {[0.62, 1.6].map((y) => (
            <Block key={y} args={[0.84, y === 0.62 ? 0.78 : 0.92, 0.02]} position={[0, y, 0.085]} color="#B23D72" radius={0.015} />
          ))}
          <mesh position={[-0.42, 1.12, 0.12]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <Mat color={P.gold} metal={0.8} rough={0.25} />
          </mesh>
        </group>
      </group>
      {/* papan "Tokomu" bercahaya di atas pintu */}
      <group position={[0, 2.68, 0.06]}>
        <Block args={[0.9, 0.26, 0.06]} color={P.ink} radius={0.03} />
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[0.78, 0.15]} />
          <meshStandardMaterial color={P.marigold} emissive={P.marigold} emissiveIntensity={0.55 + glow * 0.8} roughness={0.5} />
        </mesh>
      </group>
      {/* keset */}
      <mesh position={[0, 0.012, 0.55]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.1, 0.62]} />
        <Mat color={P.rose} rough={1} />
      </mesh>
    </group>
  );
}

/** Dinding depan (hanya tampil di mode jalan) dengan rak benang, ram sulam, dan lampu tumbler. */
export function FrontWall() {
  const wallTex = useWallTex(P.wall);
  const W = ROOM.x * 2;
  const z = ROOM.zFront;
  const wain = 1.15;
  const hoop = useMemo(
    () =>
      canvasTex(256, 256, (g) => {
        g.fillStyle = "#FBF4EA";
        g.fillRect(0, 0, 256, 256);
        const cols = ["#E8708F", "#F2A93B", "#1E7C74", "#5B4BB5"];
        for (let r = 0; r < 6; r++)
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2 + r * 0.2;
            const d = 20 + r * 17;
            g.fillStyle = cols[(i + r) % cols.length];
            g.beginPath();
            g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 7, 4, a, 0, Math.PI * 2);
            g.fill();
          }
        g.fillStyle = "#9B2C5E";
        g.beginPath();
        g.arc(128, 128, 14, 0, Math.PI * 2);
        g.fill();
      }),
    []
  );
  const sign = useMemo(
    () =>
      canvasTex(512, 128, (g) => {
        g.clearRect(0, 0, 512, 128);
        g.font = "64px Gloock, Georgia, serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.shadowColor = "#F59AB0";
        g.shadowBlur = 18;
        g.fillStyle = "#FFE3EC";
        g.fillText(texLang() === "en" ? "made with heart" : "rajut dengan hati", 256, 66);
      }),
    []
  );
  const lights = useMemo(() => Array.from({ length: 22 }, (_, i) => i), []);
  return (
    <group>
      {/* dinding depan membelakangi matahari: beri lampu hangat sendiri */}
      <pointLight position={[-2, 4.2, z - 3.2]} intensity={14} distance={11} decay={1.6} color="#FFE2C4" />
      <pointLight position={[4, 4.2, z - 3.2]} intensity={10} distance={10} decay={1.6} color="#FFD8E2" />
      {/* dinding depan dengan celah pintu ke dapur (x 5.9 … 7.3) */}
      {[
        [-ROOM.x, 5.9, 0, ROOM.h],
        [7.3, ROOM.x, 0, ROOM.h],
        [5.9, 7.3, 2.5, ROOM.h],
      ].map(([a, b, y0, y1], i) => (
        <mesh key={i} position={[(a + b) / 2, (y0 + y1) / 2, z]} rotation={[0, Math.PI, 0]} receiveShadow>
          <planeGeometry args={[b - a, y1 - y0]} />
          <meshStandardMaterial map={wallTex} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[
        [-ROOM.x, 5.9],
        [7.3, ROOM.x],
      ].map(([a, b]) => (
        <group key={a}>
          <mesh position={[(a + b) / 2, wain / 2, z - 0.03]}>
            <boxGeometry args={[b - a, wain, 0.06]} />
            <Mat color={P.wainscot} rough={0.7} />
          </mesh>
          <mesh position={[(a + b) / 2, wain + 0.03, z - 0.07]}>
            <boxGeometry args={[b - a, 0.07, 0.08]} />
            <Mat color={P.trim} />
          </mesh>
        </group>
      ))}
      {/* rak kubus berisi benang warna-warni */}
      <group position={[-4.6, 2.55, z - 0.22]}>
        <Block args={[2.6, 1.42, 0.36]} color={P.woodLight} radius={0.04} />
        {[0, 1, 2, 3].map((cx) =>
          [0, 1].map((cy) => (
            <group key={`${cx}-${cy}`} position={[-0.95 + cx * 0.63, 0.33 - cy * 0.66, -0.04]}>
              <mesh>
                <boxGeometry args={[0.56, 0.58, 0.32]} />
                <Mat color="#B98A5E" rough={0.9} />
              </mesh>
              {[0, 1, 2].map((k) => (
                <YarnBall key={k} position={[-0.15 + k * 0.15, -0.17 + (k === 1 ? 0.13 : 0), -0.05]} color={[P.rose, P.teal, P.marigold, P.iris, P.sky, P.berry, P.tealSoft, P.roseSoft][(cx * 2 + cy + k) % 8]} r={0.085} />
              ))}
            </group>
          ))
        )}
      </group>
      {/* tiga ram sulam */}
      {[
        [0.4, 3.2, 0.62],
        [1.85, 3.55, 0.46],
        [1.6, 2.45, 0.38],
      ].map(([x, y, r], i) => (
        <group key={i} position={[x, y, z - 0.06]} rotation={[0, Math.PI, 0]}>
          <mesh>
            <torusGeometry args={[r, 0.04, 8, 32]} />
            <Mat color={P.woodDark} rough={0.6} />
          </mesh>
          <mesh position={[0, 0, -0.01]}>
            <circleGeometry args={[r, 32]} />
            <meshStandardMaterial map={hoop} roughness={0.95} />
          </mesh>
        </group>
      ))}
      {/* tulisan lampu neon */}
      <group position={[4.4, 3.35, z - 0.08]} rotation={[0, Math.PI, 0]}>
        <Block args={[3.1, 0.95, 0.05]} color="#3A2440" radius={0.08} />
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[2.9, 0.72]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} />
        </mesh>
      </group>
      {/* untaian lampu kecil */}
      {lights.map((i) => {
        const t = i / (lights.length - 1);
        const x = -7 + t * 14;
        const y = 5.15 - Math.sin(t * Math.PI * 3) ** 2 * 0.35;
        return (
          <mesh key={i} position={[x, y, z - 0.12]}>
            <sphereGeometry args={[0.055, 8, 6]} />
            <meshStandardMaterial color="#FFE7B0" emissive={i % 3 === 0 ? P.rose : "#FFD27A"} emissiveIntensity={1.4} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Sudut santai di depan: sofa dengan selimut rajut, meja kopi, keranjang benang. */
export function Lounge() {
  const z = ROOM.zFront;
  return (
    <group>
      {/* sofa */}
      <group position={[-0.2, 0, z - 0.95]} rotation={[0, Math.PI, 0]}>
        <Block args={[3.1, 0.42, 1.0]} position={[0, 0.32, 0]} color={P.iris} radius={0.12} />
        <Block args={[3.1, 0.75, 0.3]} position={[0, 0.78, -0.38]} color={P.iris} radius={0.12} />
        {[-1, 1].map((sx) => (
          <Block key={sx} args={[0.3, 0.62, 1.0]} position={[sx * 1.48, 0.55, 0]} color="#4B3DA0" radius={0.12} />
        ))}
        {[-0.75, 0.75].map((x) => (
          <Block key={x} args={[1.3, 0.16, 0.86]} position={[x, 0.6, 0.06]} color="#6E60C8" radius={0.07} />
        ))}
        {/* bantal */}
        <Block args={[0.5, 0.48, 0.16]} position={[-0.95, 0.92, -0.16]} rotation={[0.15, 0, 0.12]} color={P.marigold} radius={0.08} />
        <Block args={[0.46, 0.44, 0.16]} position={[0.95, 0.9, -0.16]} rotation={[0.15, 0, -0.1]} color={P.rose} radius={0.08} />
        {/* selimut rajut terlipat di dudukan, menjuntai ke depan */}
        <Block args={[0.85, 0.06, 0.7]} position={[0.6, 0.71, 0.1]} color={P.tealSoft} radius={0.025} />
        <Block args={[0.85, 0.34, 0.05]} position={[0.6, 0.55, 0.46]} rotation={[0.08, 0, 0]} color={P.tealSoft} radius={0.02} />
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[0.6, 0.742, -0.12 + k * 0.2]}>
            <boxGeometry args={[0.86, 0.008, 0.05]} />
            <Mat color={P.teal} />
          </mesh>
        ))}
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * 1.45, 0.06, sz * 0.4]}>
              <cylinderGeometry args={[0.04, 0.03, 0.12, 8]} />
              <Mat color={P.woodDark} />
            </mesh>
          ))
        )}
      </group>
      {/* meja kopi bundar */}
      <group position={[-0.2, 0, z - 2.25]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.6, 0.6, 0.06, 32]} />
          <Mat color={P.woodLight} rough={0.6} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.08, 0.16, 0.4, 12]} />
          <Mat color={P.woodDark} />
        </mesh>
        <mesh position={[0.18, 0.5, 0.08]}>
          <cylinderGeometry args={[0.06, 0.05, 0.11, 14]} />
          <Mat color={P.cream} />
        </mesh>
        <mesh position={[-0.2, 0.5, -0.05]}>
          <cylinderGeometry args={[0.055, 0.045, 0.1, 14]} />
          <Mat color={P.roseSoft} />
        </mesh>
        <YarnBall position={[0.02, 0.53, -0.25]} color={P.marigold} r={0.08} tail />
      </group>
      {/* keranjang benang */}
      <group position={[1.85, 0, z - 0.7]}>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.34, 0.28, 0.44, 18, 1, true]} />
          <meshStandardMaterial color="#B98A5E" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        <YarnBall position={[-0.1, 0.44, 0.05]} color={P.berry} r={0.13} />
        <YarnBall position={[0.12, 0.42, -0.06]} color={P.sky} r={0.12} />
        <YarnBall position={[0.02, 0.52, 0.1]} color={P.marigold} r={0.1} />
      </group>
      <Plant position={[-2.5, 0, z - 0.6]} s={1.1} />
      {/* lampu lantai */}
      <group position={[-2.1, 0, z - 0.55]}>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1.6, 8]} />
          <Mat color={P.ink} />
        </mesh>
        <mesh position={[0, 1.62, 0]}>
          <cylinderGeometry args={[0.16, 0.26, 0.3, 18, 1, true]} />
          <meshStandardMaterial color="#FFF1D6" emissive="#FFD9A0" emissiveIntensity={0.4} side={THREE.DoubleSide} />
        </mesh>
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
