"use client";
import { texLang } from "@/lib/i18n";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { avatar } from "./Avatar";
import { useNight, useSky, skyColor, useXmas } from "@/lib/client/daynight";
import * as THREE from "three";
import { Mat, Block, P, Plant, YarnBall } from "./objects";
import { ROOM, SIDE_ROOMS, ROOM_H2, DOOR_H, type Vec } from "./layout";

/* Ruangan tambahan (kamar tidur, kamar mandi, dapur) yang hanya muncul di mode jalan.
 * Gaya mengikuti rumah dari luar: dinding putih hangat, jendela persegi berkusen putih,
 * aksen berry, dan plafon putih. Semua dibangun dari bentuk dasar, tanpa aset luar. */

export const WALL_IN = "#F7F2EC";
const CEIL = "#FFFFFF";

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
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

/** Dinding lurus (sejajar sumbu x atau z) dengan celah pintu opsional. Dua sisi supaya terlihat dari mana pun. */
export function Wall({
  a,
  b,
  h,
  door,
  color = WALL_IN,
  map,
  base,
}: {
  a: [number, number];
  b: [number, number];
  h: number;
  door?: [number, number];
  color?: string;
  map?: THREE.Texture;
  /** lis bawah / keramik dinding: [tinggi, warna] */
  base?: [number, string];
}) {
  const alongZ = a[0] === b[0];
  const len = alongZ ? b[1] - a[1] : b[0] - a[0];
  const segs: [number, number, number, number][] = []; // dari, sampai, y0, y1 (jarak dari a)
  if (door) {
    segs.push([0, door[0], 0, h], [door[1], len, 0, h], [door[0], door[1], DOOR_H, h]);
  } else segs.push([0, len, 0, h]);
  return (
    <group>
      {segs.map(([s0, s1, y0, y1], i) => {
        if (s1 - s0 <= 0.001 || y1 - y0 <= 0.001) return null;
        const mid = (s0 + s1) / 2;
        const x = alongZ ? a[0] : a[0] + mid;
        const z = alongZ ? a[1] + mid : a[1];
        return (
          <group key={i}>
            <mesh position={[x, (y0 + y1) / 2, z]} rotation={[0, alongZ ? Math.PI / 2 : 0, 0]} receiveShadow>
              <planeGeometry args={[s1 - s0, y1 - y0]} />
              <meshStandardMaterial color={color} map={map} roughness={0.95} side={THREE.DoubleSide} />
            </mesh>
            {base && y0 === 0 && (
              <mesh position={[x, base[0] / 2, z]}>
                <boxGeometry args={alongZ ? [0.05, base[0], s1 - s0] : [s1 - s0, base[0], 0.05]} />
                <Mat color={base[1]} rough={0.6} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Kusen pintu putih + papan nama ruangan di atasnya (menghadap ruang tamu). */
function DoorFrame({ axis, at, from, to, name, inward }: { axis: "x" | "z"; at: number; from: number; to: number; name: string; inward: number }) {
  const sign = useMemo(
    () =>
      tex(512, 128, (g) => {
        g.fillStyle = "#2A2235";
        g.beginPath();
        g.roundRect(4, 4, 504, 120, 40);
        g.fill();
        g.fillStyle = "#FFE7B0";
        g.font = "600 60px Gloock, Georgia, serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(name, 256, 68);
      }),
    [name]
  );
  const mid = (from + to) / 2;
  const w = to - from;
  const rotY = axis === "x" ? (inward > 0 ? Math.PI / 2 : -Math.PI / 2) : Math.PI;
  const pos: Vec = axis === "x" ? [at, 0, mid] : [mid, 0, at];
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * (w / 2 + 0.06), DOOR_H / 2, 0]}>
          <boxGeometry args={[0.12, DOOR_H, 0.3]} />
          <Mat color={P.trim} rough={0.5} />
        </mesh>
      ))}
      <mesh position={[0, DOOR_H + 0.06, 0]}>
        <boxGeometry args={[w + 0.36, 0.12, 0.3]} />
        <Mat color={P.trim} rough={0.5} />
      </mesh>
      <mesh position={[0, DOOR_H + 0.42, 0.17]}>
        <planeGeometry args={[1.5, 0.375]} />
        <meshBasicMaterial map={sign} transparent toneMapped={false} />
      </mesh>
      {/* daun pintu terbuka menempel ke dinding (warna berry seperti pintu depan rumah) */}
      <group position={[-w / 2, 0, -0.1]} rotation={[0, -Math.PI / 2 + 0.12, 0]}>
        <mesh position={[w / 2 - 0.05, DOOR_H / 2 - 0.04, 0]}>
          <boxGeometry args={[w - 0.12, DOOR_H - 0.1, 0.05]} />
          <Mat color="#B23D72" rough={0.55} />
        </mesh>
        <mesh position={[w - 0.22, 1.05, 0.05]}>
          <sphereGeometry args={[0.045, 10, 8]} />
          <Mat color={P.gold} metal={0.8} rough={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/** Jendela persegi dua daun berkusen putih (sama seperti jendela rumah dari luar). */
export function RectWindow({ position, rotation, w = 1.6, h = 1.3 }: { position: Vec; rotation: Vec; w?: number; h?: number }) {
  const sky = useSky();
  const night = sky.night;
  const xmas = useXmas();
  const view = useMemo(
    () =>
      tex(256, 200, (g) => {
        const grd = g.createLinearGradient(0, 0, 0, 200);
        grd.addColorStop(0, skyColor(sky, "#8FC6E6", "#0D1433", "#E8826E", 0.55));
        grd.addColorStop(0.7, skyColor(sky, "#DDF0F4", "#27305E", "#FFAE80", 0.75));
        grd.addColorStop(1, skyColor(sky, "#F7E6C8", "#3E3A66", "#FFC98C", 0.85));
        g.fillStyle = grd;
        g.fillRect(0, 0, 256, 200);
        if (!night && sky.warm > 0.3) {
          // matahari fajar/senja di dekat cakrawala
          g.fillStyle = "rgba(255,214,150,.35)";
          g.beginPath();
          g.arc(196, 150, 34, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#FFD27A";
          g.beginPath();
          g.arc(196, 150, 18, 0, Math.PI * 2);
          g.fill();
        }
        if (night) {
          // bintang & bulan sabit
          g.fillStyle = "#FFFFFF";
          for (let i = 0; i < 40; i++) g.fillRect((i * 97) % 256, (i * 53) % 110, i % 5 ? 1 : 2, i % 5 ? 1 : 2);
          g.fillStyle = "#FFF3C9";
          g.beginPath();
          g.arc(196, 42, 15, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "#14204A";
          g.beginPath();
          g.arc(203, 37, 13, 0, Math.PI * 2);
          g.fill();
        }
        // atap rumah tetangga & palem di kejauhan (sama dengan perumahan di luar)
        g.fillStyle = xmas ? (night ? "#B9C3DD" : "#F4F8FC") : night ? "#2A3A3A" : "#AFC5B0";
        g.fillRect(0, 160, 256, 40);
        for (const [x, s] of [
          [20, 1],
          [120, 1.2],
          [210, 0.9],
        ]) {
          g.fillStyle = night ? "#5D6075" : "#F4F1EC";
          g.fillRect(x, 150 - 26 * s, 60 * s, 40 * s);
          if (night) {
            // jendela tetangga menyala hangat
            g.fillStyle = "#FFCF7A";
            g.fillRect(x + 8 * s, 150 - 16 * s, 12 * s, 10 * s);
            g.fillRect(x + 40 * s, 150 - 16 * s, 12 * s, 10 * s);
          }
          g.fillStyle = night ? "#1E2330" : "#4A5059";
          g.beginPath();
          g.moveTo(x - 6, 150 - 26 * s);
          g.lineTo(x + 30 * s, 150 - 52 * s);
          g.lineTo(x + 60 * s + 6, 150 - 26 * s);
          g.fill();
          if (xmas) {
            // salju di atap
            g.fillStyle = night ? "#CBD3EA" : "#FFFFFF";
            g.beginPath();
            g.moveTo(x + 8 * s, 150 - 34 * s);
            g.lineTo(x + 30 * s, 150 - 52 * s);
            g.lineTo(x + 52 * s, 150 - 34 * s);
            g.fill();
          }
        }
        g.strokeStyle = night ? "#2B2A26" : "#7A6A50";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(100, 168);
        g.quadraticCurveTo(104, 120, 98, 82);
        g.stroke();
        g.fillStyle = night ? "#1D3A2A" : "#4E9A62";
        for (let i = 0; i < 6; i++) {
          g.save();
          g.translate(98, 82);
          g.rotate((i / 6) * Math.PI * 2);
          g.beginPath();
          g.ellipse(18, 0, 20, 5, 0.3, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        if (xmas) {
          g.fillStyle = "rgba(255,255,255,.9)";
          for (let i = 0; i < 70; i++) {
            g.beginPath();
            g.arc((i * 89) % 256, (i * 37) % 200, i % 4 ? 1.4 : 2.4, 0, Math.PI * 2);
            g.fill();
          }
        }
      }),
    [sky, night, xmas]
  );
  useEffect(() => () => view.dispose(), [view]);
  const t = 0.07;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={view} toneMapped={false} />
      </mesh>
      {[
        [0, h / 2, w + t, t],
        [0, -h / 2, w + t, t],
        [-w / 2, 0, t, h + t],
        [w / 2, 0, t, h + t],
        [0, 0, 0.05, h],
      ].map(([x, y, sw, sh], i) => (
        <mesh key={i} position={[x, y, 0.04]}>
          <boxGeometry args={[sw, sh, 0.07]} />
          <Mat color="#FFFFFF" rough={0.4} />
        </mesh>
      ))}
      <mesh position={[0, -h / 2 - 0.06, 0.1]}>
        <boxGeometry args={[w + 0.3, 0.07, 0.22]} />
        <Mat color="#FFFFFF" rough={0.4} />
      </mesh>
    </group>
  );
}

function Floor({ box, map, color }: { box: [number, number, number, number]; map?: THREE.Texture; color?: string }) {
  const [x0, x1, z0, z1] = box;
  const night = useNight();
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.006, (z0 + z1) / 2]} receiveShadow>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
        <meshStandardMaterial map={map} color={color} roughness={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, ROOM_H2, (z0 + z1) / 2]}>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
        <meshStandardMaterial color={CEIL} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* lampu plafon */}
      <mesh position={[(x0 + x1) / 2, ROOM_H2 - 0.04, (z0 + z1) / 2]}>
        <cylinderGeometry args={[0.32, 0.32, 0.06, 24]} />
        <meshStandardMaterial color="#FFF6E6" emissive="#FFE2B0" emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      <pointLight position={[(x0 + x1) / 2, ROOM_H2 - 0.4, (z0 + z1) / 2]} intensity={night ? 11 : 7} distance={8} decay={1.6} color="#FFE9CC" />
    </>
  );
}

/* ================= Kamar tidur ================= */
/** Selimut yang ditarik menutupi karakter saat ia berbaring (koordinat lokal ranjang). */
function SleepBlanket() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const el = g.current;
    if (!el) return;
    const k = THREE.MathUtils.clamp((avatar.lie - 0.55) / 0.45, 0, 1);
    el.visible = k > 0.01;
    el.scale.set(Math.max(0.01, k), 1, 1);
  });
  return (
    // berporos di kaki ranjang, memanjang ke arah kepala
    <group ref={g} position={[1.2, 0, 0.45]} visible={false}>
      <Block args={[1.15, 0.5, 0.98]} position={[-0.6, 0.93, 0]} color="#F4C7D3" radius={0.14} />
      <Block args={[0.14, 0.52, 1.0]} position={[-1.12, 0.94, 0]} color="#FBF4EA" radius={0.06} />
    </group>
  );
}

function Bedroom() {
  const r = SIDE_ROOMS[0];
  const [x0, x1, z0, z1] = r.box;
  const wood = useMemo(
    () =>
      tex(256, 256, (g) => {
        g.fillStyle = "#D7B48C";
        g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 32) {
          g.fillStyle = y % 64 ? "#CFA97F" : "#D9B790";
          g.fillRect(0, y, 256, 30);
          g.fillStyle = "rgba(120,80,40,.25)";
          g.fillRect(0, y + 30, 256, 2);
        }
      }, [3, 3]),
    []
  );
  const art = useMemo(
    () =>
      tex(256, 320, (g) => {
        g.fillStyle = "#FBF4EA";
        g.fillRect(0, 0, 256, 320);
        const cols = ["#E8708F", "#F2A93B", "#1E7C74", "#5B4BB5", "#9B2C5E"];
        for (let i = 0; i < 5; i++) {
          g.fillStyle = cols[i];
          g.beginPath();
          g.arc(70 + (i % 3) * 58, 90 + Math.floor(i / 3) * 70, 30, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "rgba(255,255,255,.6)";
          g.lineWidth = 3;
          for (let k = -2; k <= 2; k++) {
            g.beginPath();
            g.ellipse(70 + (i % 3) * 58, 90 + Math.floor(i / 3) * 70, 30, 10 + Math.abs(k) * 4, k * 0.6, 0, Math.PI * 2);
            g.stroke();
          }
        }
        g.fillStyle = "#2A2235";
        g.font = "600 34px Gloock, Georgia, serif";
        g.textAlign = "center";
        const en = texLang() === "en";
        g.fillText(en ? "one stitch," : "satu tusuk,", 128, 250);
        g.fillText(en ? "one story" : "satu cerita", 128, 290);
      }),
    []
  );
  return (
    <group>
      <Floor box={r.box} map={wood} />
      <Wall a={[x0, z0]} b={[x1, z0]} h={ROOM_H2} base={[0.12, "#FFFFFF"]} />
      <Wall a={[x0, z1]} b={[x1, z1]} h={ROOM_H2} base={[0.12, "#FFFFFF"]} />
      <Wall a={[x0, z0]} b={[x0, z1]} h={ROOM_H2} color="#EFE6F3" base={[0.12, "#FFFFFF"]} />
      {/* ranjang: kepala ranjang menempel dinding jauh */}
      <group position={[-12.6, 0, 3.6]}>
        <Block args={[2.3, 0.36, 1.95]} position={[0, 0.2, 0]} color={P.woodLight} radius={0.05} />
        <Block args={[2.2, 0.24, 1.85]} position={[0, 0.5, 0]} color="#FFFFFF" radius={0.08} />
        <Block args={[1.55, 0.1, 1.9]} position={[0.32, 0.66, 0]} color={P.roseSoft} radius={0.05} />
        {/* selimut rajut polos warna krem di kaki ranjang, dengan dua garis tipis senada */}
        <Block args={[0.56, 0.12, 1.92]} position={[0.83, 0.69, 0]} color="#EADBC8" radius={0.04} />
        {[0.66, 1.0].map((x) => (
          <Block key={x} args={[0.05, 0.125, 1.93]} position={[x, 0.69, 0]} color="#D6BFA5" radius={0.02} />
        ))}
        {[-0.45, 0.45].map((z) => (
          <Block key={z} args={[0.45, 0.18, 0.7]} position={[-0.8, 0.72, z]} color="#FFFFFF" radius={0.08} />
        ))}
        <Block args={[0.14, 1.35, 2.05]} position={[-1.2, 0.68, 0]} color={P.irisSoft} radius={0.06} />
        <SleepBlanket />
        {/* boneka beruang di atas ranjang */}
        <group position={[-0.35, 0.8, -0.1]}>
          <mesh position={[0, 0.12, 0]}>
            <sphereGeometry args={[0.16, 14, 12]} />
            <Mat color="#C98F5E" rough={1} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.13, 14, 12]} />
            <Mat color="#C98F5E" rough={1} />
          </mesh>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[0, 0.46, k * 0.1]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <Mat color="#C98F5E" rough={1} />
            </mesh>
          ))}
        </group>
      </group>
      {/* meja samping + lampu tidur */}
      {[2.25, 4.95].map((z) => (
        <group key={z} position={[-13.6, 0, z]}>
          <Block args={[0.55, 0.55, 0.5]} position={[0, 0.28, 0]} color={P.trim} radius={0.04} />
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 0.16, 10]} />
            <Mat color={P.gold} metal={0.6} rough={0.3} />
          </mesh>
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.12, 0.17, 0.2, 18]} />
            <meshStandardMaterial color="#FFF1D6" emissive="#FFD9A0" emissiveIntensity={0.9} />
          </mesh>
        </group>
      ))}
      {/* lemari pakaian */}
      <group position={[-9.8, 0, 1.15]}>
        <Block args={[1.8, 2.3, 0.6]} position={[0, 1.15, 0]} color="#FFFFFF" radius={0.04} />
        <mesh position={[0, 1.15, 0.31]}>
          <boxGeometry args={[0.02, 2.2, 0.01]} />
          <Mat color="#D8D2C8" />
        </mesh>
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[x, 1.2, 0.33]}>
            <boxGeometry args={[0.03, 0.35, 0.03]} />
            <Mat color="#3A3F46" metal={0.5} rough={0.3} />
          </mesh>
        ))}
      </group>
      {/* jendela ke halaman & hiasan dinding */}
      <RectWindow position={[-11.2, 1.85, z1 - 0.03]} rotation={[0, Math.PI, 0]} w={1.7} h={1.3} />
      <group position={[x0 + 0.03, 2.25, 3.6]} rotation={[0, Math.PI / 2, 0]}>
        <Block args={[0.95, 1.18, 0.04]} color={P.woodDark} radius={0.02} />
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[0.85, 1.06]} />
          <meshStandardMaterial map={art} roughness={0.9} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-11.2, 0.012, 3.6]}>
        <circleGeometry args={[1.35, 36]} />
        <Mat color="#F4D9DF" rough={1} />
      </mesh>
      <Plant position={[-8.65, 0, 6.0]} s={0.9} />
      <YarnBall position={[-9.2, 0.16, 5.7]} color={P.teal} />
    </group>
  );
}

/* ================= Kamar mandi ================= */
function Bathroom() {
  const r = SIDE_ROOMS[1];
  const [x0, x1, z0, z1] = r.box;
  const tiles = useMemo(
    () =>
      tex(128, 128, (g) => {
        g.fillStyle = "#E9F3F1";
        g.fillRect(0, 0, 128, 128);
        g.strokeStyle = "#C9DDD9";
        g.lineWidth = 3;
        for (let i = 0; i <= 128; i += 32) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i, 128);
          g.moveTo(0, i);
          g.lineTo(128, i);
          g.stroke();
        }
      }, [4, 4]),
    []
  );
  const wallTiles = useMemo(
    () =>
      tex(128, 64, (g) => {
        g.fillStyle = "#DDEFEC";
        g.fillRect(0, 0, 128, 64);
        g.strokeStyle = "#FFFFFF";
        g.lineWidth = 3;
        for (let y = 0; y <= 64; y += 16) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(128, y);
          g.stroke();
          for (let x = (y / 16) % 2 ? 16 : 0; x <= 128; x += 32) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x, y + 16);
            g.stroke();
          }
        }
      }, [4, 2]),
    []
  );
  return (
    <group>
      <Floor box={r.box} map={tiles} />
      <Wall a={[x0, z0]} b={[x1, z0]} h={ROOM_H2} />
      <Wall a={[x0, z1]} b={[x1, z1]} h={ROOM_H2} />
      <Wall a={[x1, z0]} b={[x1, z1]} h={ROOM_H2} />
      {/* keramik dinding setinggi 1,3 m */}
      {[
        [(x0 + x1) / 2, z0 + 0.03, x1 - x0, 0],
        [(x0 + x1) / 2, z1 - 0.03, x1 - x0, Math.PI],
      ].map(([x, z, w, ry], i) => (
        <mesh key={i} position={[x, 0.65, z]} rotation={[0, ry, 0]}>
          <planeGeometry args={[w, 1.3]} />
          <meshStandardMaterial map={wallTiles} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[x1 - 0.03, 0.65, (z0 + z1) / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[z1 - z0, 1.3]} />
        <meshStandardMaterial map={wallTiles} roughness={0.35} />
      </mesh>
      {/* pancuran berkaca di sudut */}
      <group position={[10.95, 0, 2.95]}>
        <Block args={[1.9, 0.1, 1.4]} position={[0, 0.05, 0]} color="#FFFFFF" radius={0.03} />
        <mesh position={[-0.95, 1.1, 0]}>
          <boxGeometry args={[0.03, 2.1, 1.4]} />
          <meshStandardMaterial color="#CFEFF5" transparent opacity={0.28} roughness={0.05} />
        </mesh>
        <mesh position={[0.6, 2.2, -0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.04, 18]} />
          <Mat color={P.metal} metal={0.8} rough={0.25} />
        </mesh>
        <mesh position={[0.6, 2.28, -0.65]}>
          <boxGeometry args={[0.04, 0.2, 0.2]} />
          <Mat color={P.metal} metal={0.8} rough={0.25} />
        </mesh>
      </group>
      {/* wastafel + cermin bundar */}
      <group position={[9.2, 0, 2.5]}>
        <Block args={[1.1, 0.8, 0.55]} position={[0, 0.4, 0]} color={P.woodLight} radius={0.04} />
        <Block args={[1.15, 0.06, 0.6]} position={[0, 0.83, 0]} color="#FFFFFF" radius={0.02} />
        <mesh position={[0, 0.88, 0.02]}>
          <cylinderGeometry args={[0.22, 0.17, 0.1, 20]} />
          <Mat color="#FFFFFF" rough={0.2} />
        </mesh>
        <mesh position={[0, 1.02, -0.2]}>
          <boxGeometry args={[0.04, 0.2, 0.04]} />
          <Mat color={P.metal} metal={0.8} rough={0.25} />
        </mesh>
        <mesh position={[0, 1.75, -0.25]}>
          <torusGeometry args={[0.38, 0.03, 8, 40]} />
          <Mat color={P.gold} metal={0.7} rough={0.3} />
        </mesh>
        <mesh position={[0, 1.75, -0.26]}>
          <circleGeometry args={[0.37, 40]} />
          <meshStandardMaterial color="#DDEFF6" roughness={0.05} metalness={0.6} />
        </mesh>
      </group>
      {/* kloset */}
      <group position={[11.45, 0, 5.6]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.22, 0.05]}>
          <cylinderGeometry args={[0.2, 0.17, 0.44, 20]} />
          <Mat color="#FFFFFF" rough={0.2} />
        </mesh>
        <mesh position={[0, 0.46, 0.06]} scale={[1, 0.25, 1.2]}>
          <sphereGeometry args={[0.24, 18, 12]} />
          <Mat color="#FFFFFF" rough={0.2} />
        </mesh>
        <Block args={[0.48, 0.5, 0.2]} position={[0, 0.65, -0.28]} color="#FFFFFF" radius={0.05} />
      </group>
      {/* gantungan handuk & keset */}
      <mesh position={[9.6, 1.4, z1 - 0.08]}>
        <boxGeometry args={[0.8, 0.03, 0.03]} />
        <Mat color={P.metal} metal={0.8} rough={0.25} />
      </mesh>
      <Block args={[0.6, 0.7, 0.04]} position={[9.6, 1.08, z1 - 0.1]} color={P.rose} radius={0.02} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[9.6, 0.015, 4.3]}>
        <planeGeometry args={[0.9, 0.6]} />
        <Mat color={P.tealSoft} rough={1} />
      </mesh>
      {/* jendela kecil buram */}
      <group position={[x1 - 0.03, 2.35, 4.4]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[0.9, 0.55]} />
          <meshStandardMaterial color="#F4FBFF" emissive="#E6F4FF" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.02]}>
          <boxGeometry args={[0.98, 0.63, 0.02]} />
          <meshStandardMaterial color="#FFFFFF" transparent opacity={0.35} />
        </mesh>
      </group>
      <Plant position={[8.55, 0, 6.0]} s={0.7} />
    </group>
  );
}

/* ================= Dapur ================= */
function Kitchen() {
  const r = SIDE_ROOMS[2];
  const [x0, x1, z0, z1] = r.box;
  const floor = useMemo(
    () =>
      tex(128, 128, (g) => {
        g.fillStyle = "#EFE7DC";
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = "#E2D6C6";
        g.fillRect(0, 0, 64, 64);
        g.fillRect(64, 64, 64, 64);
      }, [6, 4]),
    []
  );
  const tileBack = useMemo(
    () =>
      tex(128, 64, (g) => {
        g.fillStyle = "#FFFFFF";
        g.fillRect(0, 0, 128, 64);
        g.strokeStyle = "#E3DDD4";
        g.lineWidth = 2;
        for (let y = 0; y <= 64; y += 12) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(128, y);
          g.stroke();
          for (let x = (y / 12) % 2 ? 12 : 0; x <= 128; x += 24) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x, y + 12);
            g.stroke();
          }
        }
      }, [6, 1]),
    []
  );
  const cab = "#FFFFFF";
  const top = P.wood;
  return (
    <group>
      <Floor box={r.box} map={floor} />
      <Wall a={[x0, z1]} b={[x1, z1]} h={ROOM_H2} />
      <Wall a={[x0, z0]} b={[x0, z1]} h={ROOM_H2} />
      <Wall a={[x1, z0]} b={[x1, z1]} h={ROOM_H2} />
      {/* dinding sisi ruang tamu (sambungan kamar mandi) */}
      <Wall a={[8, z0]} b={[x1, z0]} h={ROOM_H2} />
      {/* backsplash keramik */}
      <mesh position={[6.8, 1.25, z1 - 0.03]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[7.4, 0.7]} />
        <meshStandardMaterial map={tileBack} roughness={0.4} />
      </mesh>
      {/* kitchen set bawah + meja kayu */}
      <Block args={[7.2, 0.86, 0.62]} position={[6.8, 0.43, z1 - 0.33]} color={cab} radius={0.03} />
      <Block args={[7.3, 0.06, 0.68]} position={[6.8, 0.89, z1 - 0.34]} color={top} radius={0.02} />
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[3.6 + i * 0.8, 0.62, z1 - 0.65]}>
          <boxGeometry args={[0.22, 0.03, 0.03]} />
          <Mat color="#3A3F46" metal={0.5} rough={0.3} />
        </mesh>
      ))}
      {/* lemari atas (sisakan ruang untuk jendela di atas bak cuci) */}
      {[
        [4.3, 2.4],
        [9.45, 2.7],
      ].map(([x, w]) => (
        <Block key={x} args={[w, 0.75, 0.38]} position={[x, 2.25, z1 - 0.2]} color={cab} radius={0.03} />
      ))}
      <RectWindow position={[7.0, 1.95, z1 - 0.03]} rotation={[0, Math.PI, 0]} w={1.8} h={1.05} />
      {/* kompor + panci + teko */}
      <group position={[4.6, 0.93, z1 - 0.35]}>
        <Block args={[0.8, 0.03, 0.5]} color="#2A2235" radius={0.01} />
        {[-0.2, 0.2].map((x) => (
          <mesh key={x} position={[x, 0.02, 0]}>
            <torusGeometry args={[0.1, 0.015, 6, 20]} />
            <Mat color="#555" />
          </mesh>
        ))}
        <mesh position={[-0.2, 0.12, 0]}>
          <cylinderGeometry args={[0.15, 0.13, 0.2, 18]} />
          <Mat color={P.teal} rough={0.4} />
        </mesh>
        <mesh position={[0.2, 0.12, 0]}>
          <sphereGeometry args={[0.12, 16, 12]} />
          <Mat color={P.marigold} rough={0.35} />
        </mesh>
      </group>
      <Block args={[1, 0.5, 0.45]} position={[4.6, 2.65, z1 - 0.25]} color="#E9E4DA" radius={0.03} />
      {/* bak cuci + keran */}
      <group position={[7.0, 0.93, z1 - 0.35]}>
        <Block args={[0.7, 0.05, 0.42]} color="#D9DEE3" radius={0.02} />
        <mesh position={[0, 0.2, -0.17]}>
          <torusGeometry args={[0.1, 0.018, 8, 16, Math.PI]} />
          <Mat color={P.metal} metal={0.8} rough={0.25} />
        </mesh>
      </group>
      {/* kulkas */}
      <group position={[10.5, 0, 7.4]}>
        <Block args={[0.8, 1.95, 0.75]} position={[0, 0.98, 0]} color={P.cream} radius={0.06} />
        <mesh position={[-0.41, 1.35, 0.2]}>
          <boxGeometry args={[0.03, 0.45, 0.04]} />
          <Mat color={P.metal} metal={0.7} rough={0.3} />
        </mesh>
        <mesh position={[-0.41, 0.7, 0.2]}>
          <boxGeometry args={[0.03, 0.3, 0.04]} />
          <Mat color={P.metal} metal={0.7} rough={0.3} />
        </mesh>
      </group>
      {/* meja makan bundar + kursi + lampu gantung */}
      <group position={[6.8, 0, 8.6]}>
        <mesh position={[0, 0.74, 0]}>
          <cylinderGeometry args={[0.75, 0.75, 0.05, 32]} />
          <Mat color={P.woodLight} rough={0.6} />
        </mesh>
        <mesh position={[0, 0.37, 0]}>
          <cylinderGeometry args={[0.06, 0.2, 0.74, 12]} />
          <Mat color={P.woodDark} />
        </mesh>
        {[0, 1, 2, 3].map((k) => {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <group key={k} position={[Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0]} rotation={[0, -a + Math.PI / 2, 0]}>
              <Block args={[0.42, 0.05, 0.42]} position={[0, 0.46, 0]} color={[P.teal, P.rose, P.marigold, P.iris][k]} radius={0.03} />
              <Block args={[0.42, 0.45, 0.05]} position={[0, 0.7, 0.2]} color={[P.teal, P.rose, P.marigold, P.iris][k]} radius={0.03} />
              {[-1, 1].map((sx) =>
                [-1, 1].map((sz) => (
                  <mesh key={`${sx}${sz}`} position={[sx * 0.17, 0.22, sz * 0.17]}>
                    <cylinderGeometry args={[0.02, 0.02, 0.44, 6]} />
                    <Mat color={P.woodDark} />
                  </mesh>
                ))
              )}
            </group>
          );
        })}
        <mesh position={[0, 0.84, 0]}>
          <sphereGeometry args={[0.16, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <Mat color={P.trim} />
        </mesh>
        {[P.rose, P.marigold, "#8BC34A"].map((c, k) => (
          <mesh key={k} position={[-0.06 + k * 0.07, 0.86, (k % 2) * 0.05]}>
            <sphereGeometry args={[0.055, 10, 8]} />
            <Mat color={c} />
          </mesh>
        ))}
        <mesh position={[0, ROOM_H2 - 0.6, 0]}>
          <coneGeometry args={[0.3, 0.3, 20, 1, true]} />
          <meshStandardMaterial color={P.berry} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, ROOM_H2 - 0.3, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.6, 4]} />
          <Mat color="#333" />
        </mesh>
      </group>
      {/* rak dinding: toples & mug */}
      <group position={[x0 + 0.2, 1.7, 8.6]}>
        <Block args={[0.3, 0.05, 1.6]} color={P.wood} radius={0.02} />
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[0, 0.15, -0.6 + k * 0.4]}>
            <cylinderGeometry args={[0.08, 0.08, 0.24, 12]} />
            <meshStandardMaterial color={[P.roseSoft, "#FFFFFF", P.tealSoft, P.irisSoft][k]} transparent opacity={0.9} />
          </mesh>
        ))}
      </group>
      <Plant position={[3.15, 0, 7.0]} s={0.95} />
    </group>
  );
}

/** Semua ruangan tambahan + kusen pintunya. Dirender hanya saat mode jalan. */
export function SideRooms() {
  return (
    <group>
      <Bedroom />
      <Bathroom />
      <Kitchen />
      {SIDE_ROOMS.map((r) => (
        <DoorFrame key={r.key} axis={r.door.axis} at={r.door.at} from={r.door.from} to={r.door.to} name={r.name} inward={r.door.axis === "x" ? (r.door.at < 0 ? 1 : -1) : -1} />
      ))}
    </group>
  );
}

/** Dinding samping ruang tamu versi mode jalan: berhenti di dinding depan & berlubang untuk pintu kamar. */
export function WalkSideWalls({ wallTex, wain, wainColor }: { wallTex: THREE.Texture; wain: number; wainColor: string }) {
  return (
    <group>
      {[-1, 1].map((s) => {
        const room = SIDE_ROOMS.find((r) => r.door.axis === "x" && Math.sign(r.door.at) === s)!;
        const x = s * ROOM.x;
        const segs: [number, number][] = [
          [ROOM.zBack, room.door.from],
          [room.door.to, ROOM.zFront],
        ];
        return (
          <group key={s}>
            <Wall a={[x, ROOM.zBack]} b={[x, ROOM.zFront]} h={ROOM.h} door={[room.door.from - ROOM.zBack, room.door.to - ROOM.zBack]} map={wallTex} color="#FFFFFF" />
            {segs.map(([a, b]) => (
              <group key={a}>
                <mesh position={[s * (ROOM.x - 0.03), wain / 2, (a + b) / 2]}>
                  <boxGeometry args={[0.06, wain, b - a]} />
                  <Mat color={wainColor} rough={0.7} />
                </mesh>
                <mesh position={[s * (ROOM.x - 0.07), wain + 0.03, (a + b) / 2]}>
                  <boxGeometry args={[0.08, 0.07, b - a]} />
                  <Mat color={P.trim} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}
