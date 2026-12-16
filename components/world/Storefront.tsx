"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { themeOf } from "@/lib/blocks";
import { texLang } from "@/lib/i18n";
import type { MallShop } from "@/lib/types";
import { useCanvasTex, fitText, readable } from "./tex";
import { Shopkeeper } from "./Shopkeeper";

export const SHOP_W = 9.4;
const H = 4.1;
const D = 3.2;

function M({ c, r = 0.7, m = 0, e, ei = 0 }: { c: string; r?: number; m?: number; e?: string; ei?: number }) {
  return <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? "#000"} emissiveIntensity={ei} />;
}

/** Satu jenis benda dipakai berkali-kali dengan warna berbeda (instancing = ringan). */
function Many({ geo, items }: { geo: THREE.BufferGeometry; items: { p: [number, number, number]; s: [number, number, number]; c: string; r?: number }[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(...it.p);
      o.scale.set(...it.s);
      o.rotation.set(0, it.r ?? 0, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]}>
      <meshStandardMaterial roughness={0.85} />
    </instancedMesh>
  );
}

const sphere = new THREE.SphereGeometry(1, 14, 10);
const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 14);

function rand(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Etalase toko di mal: papan nama, kaca depan, isi toko berwarna tema. Menghadap +z. */
export function Storefront({ shop, position, look }: { shop: MallShop; position: [number, number, number]; look?: number }) {
  const t = themeOf(shop.theme);
  const [bg, accent, ink] = t.swatch;
  const seed = useMemo(() => {
    let h = 7;
    for (const ch of shop.slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return h;
  }, [shop.slug]);
  // 4 gaya etalase berbeda: kayu, kanopi, lengkung, butik
  const variant = (look ?? seed) % 4;
  const frame = readable(bg) === "#FFFFFF" ? "#1F2A33" : ink;
  const yarnCols = useMemo(() => [accent, "#E8708F", "#F2A93B", "#1E7C74", "#5B4BB5", "#8FD0C5", "#F4B6C6"], [accent]);

  const sign = useCanvasTex(
    1024,
    112,
    (g) => {
      if (variant === 3) {
        const gr = g.createLinearGradient(0, 0, 0, 112);
        gr.addColorStop(0, "#F7DFA0");
        gr.addColorStop(1, "#C9963E");
        g.fillStyle = gr;
      } else if (variant === 1) g.fillStyle = "#FFFFFF";
      else g.fillStyle = readable(accent);
      fitText(g, shop.name, 512, 60, 940, 78);
    },
    [shop.name, accent, variant]
  );
  const tiles = useCanvasTex(
    128,
    128,
    (g) => {
      if (variant === 3) {
        g.fillStyle = "#F4F1EC";
        g.fillRect(0, 0, 128, 128);
        g.strokeStyle = "rgba(150,140,130,.35)";
        g.lineWidth = 1.5;
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.moveTo(0, i * 30 + 6);
          g.bezierCurveTo(40, i * 30 - 10, 80, i * 30 + 30, 128, i * 30 + 4);
          g.stroke();
        }
      } else {
        g.fillStyle = bg;
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = "rgba(0,0,0,.06)";
        for (let y = 0; y < 128; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 128; x += 32) g.fillRect(x + 1, y + 1, 30, 14);
      }
    },
    [variant, bg],
    [1, 3]
  );
  const badge = useCanvasTex(
    256,
    256,
    (g) => {
      g.fillStyle = accent;
      g.beginPath();
      g.arc(128, 128, 124, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = readable(accent);
      g.lineWidth = 6;
      g.setLineDash([14, 10]);
      g.beginPath();
      g.arc(128, 128, 104, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = readable(accent);
      fitText(g, (shop.name.trim()[0] ?? "L").toUpperCase(), 128, 140, 180, 140);
    },
    [shop.name, accent]
  );
  const standee = useCanvasTex(
    256,
    320,
    (g) => {
      g.fillStyle = "#FFFDF8";
      g.fillRect(0, 0, 256, 320);
      g.fillStyle = accent;
      g.fillRect(0, 0, 256, 70);
      g.fillStyle = readable(accent);
      const en = texLang() === "en";
      fitText(g, en ? "Opening" : "Segera", 128, 38, 220, 40);
      g.fillStyle = "#2A2235";
      fitText(g, en ? "soon" : "buka", 128, 140, 220, 74);
      g.font = "26px Figtree, system-ui, sans-serif";
      g.fillText(en ? "the website is" : "websitenya sedang", 128, 220);
      g.fillText(en ? "being prepared ♥" : "disiapkan ♥", 128, 254);
    },
    [accent]
  );

  const items = useMemo(() => {
    const r = rand(shop.slug);
    const yarn: { p: [number, number, number]; s: [number, number, number]; c: string }[] = [];
    const bodies: typeof yarn = [];
    const bags: typeof yarn = [];
    for (const sx of [-1.75, 1.15]) {
      for (const sy of [0.92, 1.72, 2.52]) {
        let x = sx - 0.95;
        while (x < sx + 0.95) {
          const k = r();
          const c = yarnCols[Math.floor(r() * yarnCols.length)];
          if (k < 0.5) {
            const rr = 0.13 + r() * 0.04;
            yarn.push({ p: [x + rr, sy + rr, -D + 0.42], s: [rr, rr, rr], c });
            x += rr * 2 + 0.05;
          } else if (k < 0.78) {
            bodies.push({ p: [x + 0.15, sy + 0.15, -D + 0.42], s: [0.15, 0.16, 0.13], c });
            bodies.push({ p: [x + 0.15, sy + 0.4, -D + 0.42], s: [0.11, 0.11, 0.1], c });
            bodies.push({ p: [x + 0.07, sy + 0.5, -D + 0.42], s: [0.04, 0.04, 0.04], c });
            bodies.push({ p: [x + 0.23, sy + 0.5, -D + 0.42], s: [0.04, 0.04, 0.04], c });
            x += 0.36;
          } else {
            bags.push({ p: [x + 0.17, sy + 0.17, -D + 0.42], s: [0.32, 0.32, 0.12], c });
            x += 0.4;
          }
        }
      }
    }
    // keranjang benang di lantai dan boneka besar di dekat pintu
    for (let i = 0; i < 4; i++) yarn.push({ p: [3.55 + (i % 2) * 0.26 - 0.13, 1.12 + Math.floor(i / 2) * 0.16, -1.25 + (i < 2 ? 0 : 0.1)], s: [0.13, 0.13, 0.13], c: yarnCols[(i + 2) % yarnCols.length] });
    return { yarn, bodies, bags };
  }, [shop.slug, yarnCols]);

  const slats = useMemo(() => Array.from({ length: 11 }, (_, i) => -4.62 + i * 0.145), []);

  return (
    <group position={position}>
      {/* dalam toko */}
      <mesh position={[0, H / 2, -D]}>
        <planeGeometry args={[SHOP_W - 0.2, H]} />
        <M c={bg} r={0.95} />
      </mesh>
      <mesh position={[0.6, 0.011, -D / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SHOP_W - 1.6, D]} />
        <M c="#E8D6BF" r={0.6} />
      </mesh>
      <mesh position={[0.6, H - 0.01, -D / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SHOP_W - 1.6, D]} />
        <M c="#FFFFFF" r={1} />
      </mesh>
      <mesh position={[SHOP_W / 2 - 0.25, H / 2, -D / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[D, H]} />
        <M c={bg} r={1} />
      </mesh>
      {[-1.4, 0.6, 2.6].map((x) => (
        <group key={x} position={[x, H - 0.35, -1.4]}>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.34, 4]} />
            <M c="#333" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.05, 0.2, 0.16, 16, 1, true]} />
            <meshStandardMaterial color={accent} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.06, 0]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshBasicMaterial color="#FFF1C9" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* rak dinding */}
      {[-1.75, 1.15].map((sx) => (
        <group key={sx}>
          <mesh position={[sx, 1.85, -D + 0.2]}>
            <boxGeometry args={[2.1, 2.5, 0.06]} />
            <M c={readable(bg) === "#FFFFFF" ? "#2A3B44" : "#FFFFFF"} r={0.9} />
          </mesh>
          {[0.92, 1.72, 2.52].map((sy) => (
            <mesh key={sy} position={[sx, sy, -D + 0.4]}>
              <boxGeometry args={[2.1, 0.05, 0.42]} />
              <M c="#C99A6B" r={0.7} />
            </mesh>
          ))}
        </group>
      ))}
      <Many geo={sphere} items={items.yarn} />
      <Many geo={sphere} items={items.bodies} />
      <Many geo={box} items={items.bags} />
      {/* meja kasir & boneka besar */}
      <group position={[3.4, 0, -1.25]}>
        <RoundedBox args={[1.4, 0.95, 0.7]} radius={0.06} position={[0, 0.48, 0]}>
          <M c={accent} r={0.6} />
        </RoundedBox>
        <mesh position={[0, 0.97, 0]}>
          <boxGeometry args={[1.5, 0.05, 0.8]} />
          <M c="#F7F2EA" r={0.4} />
        </mesh>
      </group>
      <group position={[-1.2, 0, -0.95]} scale={1.55}>
        <Shopkeeper seed={seed} girl={(seed >> 3) % 2 === 0} apron={accent} position={[0, 0, 0]} />
      </group>
      {variant === 0 && (
        <>
      {/* papan nama */}
        <group position={[0, H + 0.48, 0.12]}>
          <RoundedBox args={[SHOP_W, 0.96, 0.42]} radius={0.06}>
            <M c={accent} r={0.5} />
          </RoundedBox>
          <mesh position={[0, 0, 0.215]}>
            <planeGeometry args={[SHOP_W - 0.7, (SHOP_W - 0.7) * (112 / 1024)]} />
            <meshBasicMaterial map={sign} transparent toneMapped={false} />
          </mesh>
        </group>
        {/* panel kayu bilah + lencana inisial */}
        <mesh position={[-3.9, H / 2, 0.02]}>
          <boxGeometry args={[1.62, H, 0.12]} />
          <M c="#9C6A43" r={0.8} />
        </mesh>
        <Many
          geo={box}
          items={slats.map((x, i) => ({ p: [x + 0.07, H / 2, 0.1] as [number, number, number], s: [0.11, H, 0.06] as [number, number, number], c: i % 2 ? "#C8955F" : "#B98450" }))}
        />
        <mesh position={[-3.9, 2.55, 0.15]}>
          <circleGeometry args={[0.6, 40]} />
          <meshBasicMaterial map={badge} transparent toneMapped={false} />
        </mesh>
        </>
      )}
      {variant !== 0 && (
        <>
          {/* papan nama */}
          <group position={[0, H + 0.48, 0.12]}>
            <RoundedBox args={[SHOP_W, 0.96, 0.42]} radius={variant === 2 ? 0.4 : 0.05}>
              <M c={variant === 3 ? "#1E1A22" : variant === 1 ? ink : accent} r={0.45} m={variant === 3 ? 0.3 : 0} />
            </RoundedBox>
            <mesh position={[0, 0, 0.215]}>
              <planeGeometry args={[SHOP_W - 0.7, (SHOP_W - 0.7) * (112 / 1024)]} />
              <meshBasicMaterial map={sign} transparent toneMapped={false} />
            </mesh>
          </group>
          {/* panel samping: ubin/marmer + lencana */}
          <mesh position={[-3.9, H / 2, 0.06]}>
            <boxGeometry args={[1.62, H, 0.14]} />
            <meshStandardMaterial map={tiles} roughness={variant === 3 ? 0.25 : 0.8} />
          </mesh>
          <mesh position={[-3.9, 2.55, 0.15]}>
            <circleGeometry args={[0.6, 40]} />
            <meshBasicMaterial map={badge} transparent toneMapped={false} />
          </mesh>
          {variant === 1 && (
            /* kanopi bergaris */
            <group position={[0.68, H - 0.15, 0.55]} rotation={[0.42, 0, 0]}>
              {Array.from({ length: 10 }, (_, i) => (
                <mesh key={i} position={[-3.4 + i * 0.755, 0, 0]}>
                  <boxGeometry args={[0.755, 0.04, 1.1]} />
                  <M c={i % 2 ? "#FFFFFF" : accent} r={0.9} />
                </mesh>
              ))}
              {Array.from({ length: 10 }, (_, i) => (
                <mesh key={`f${i}`} position={[-3.4 + i * 0.755, -0.08, 0.55]} rotation={[-0.42, 0, 0]}>
                  <cylinderGeometry args={[0.375, 0.375, 0.04, 16, 1, false, Math.PI / 2, Math.PI]} />
                  <M c={i % 2 ? "#FFFFFF" : accent} r={0.9} />
                </mesh>
              ))}
            </group>
          )}
          {variant === 2 && (
            /* untaian bendera segitiga + lampu tabung */
            <group>
              {Array.from({ length: 14 }, (_, i) => {
                const x = -2.95 + i * 0.55;
                const y = 3.75 - Math.sin(((i + 0.5) / 14) * Math.PI) * 0.35;
                return (
                  <mesh key={i} position={[x, y, 0.2]} rotation={[0, 0, Math.PI]}>
                    <coneGeometry args={[0.16, 0.32, 3]} />
                    <M c={[accent, "#F2A93B", "#FFFFFF", "#8FD0C5"][i % 4]} r={0.9} />
                  </mesh>
                );
              })}
              <mesh position={[-3.35, H / 2, 0.16]}>
                <boxGeometry args={[0.07, H - 0.6, 0.07]} />
                <meshStandardMaterial color="#FFFFFF" emissive={accent} emissiveIntensity={1.2} toneMapped={false} />
              </mesh>
            </group>
          )}
          {variant === 3 && (
            /* lampu dinding & papan kapur */
            <group>
              {[-4.6, -3.2].map((x) => (
                <group key={x} position={[x, 3.2, 0.2]}>
                  <mesh>
                    <cylinderGeometry args={[0.09, 0.13, 0.26, 16]} />
                    <M c="#C9963E" m={0.7} r={0.3} />
                  </mesh>
                  <mesh position={[0, 0.16, 0]}>
                    <sphereGeometry args={[0.07, 10, 8]} />
                    <meshBasicMaterial color="#FFF1C9" toneMapped={false} />
                  </mesh>
                </group>
              ))}
              <group position={[3.4, 0, 1.0]} rotation={[0, -0.3, 0]}>
                <mesh position={[0, 0.55, 0]} rotation={[-0.15, 0, 0]}>
                  <boxGeometry args={[0.7, 0.95, 0.05]} />
                  <M c="#2B2B2B" r={0.95} />
                </mesh>
                <mesh position={[0, 0.62, 0.035]} rotation={[-0.15, 0, 0]}>
                  <planeGeometry args={[0.5, 0.14]} />
                  <meshBasicMaterial color="#F7DFA0" toneMapped={false} />
                </mesh>
              </group>
            </group>
          )}
        </>
      )}
      {/* pot bunga di depan etalase (gaya kanopi & lengkung) */}
      {(variant === 1 || variant === 2) &&
        [-2.7, 4.1].map((x, i) => (
          <group key={x} position={[x, 0, 0.75]}>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.28, 0.22, 0.6, 16]} />
              <M c={i ? accent : ink} r={0.7} />
            </mesh>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} position={[Math.cos(k * 1.6) * 0.12, 0.75 + (k % 2) * 0.15, Math.sin(k * 1.6) * 0.12]}>
                <icosahedronGeometry args={[0.2, 0]} />
                <meshStandardMaterial color={k % 2 ? "#4E9A62" : "#6DB86A"} flatShading />
              </mesh>
            ))}
            <mesh position={[0.1, 1.05, 0.05]}>
              <sphereGeometry args={[0.07, 8, 6]} />
              <M c="#F59AB0" />
            </mesh>
          </group>
        ))}
      {/* bingkai kaca */}
      {[-3.09, 0.55, 2.05, SHOP_W / 2 - 0.08].map((x) => (
        <mesh key={x} position={[x, H / 2, 0.02]}>
          <boxGeometry args={[0.1, H, 0.12]} />
          <M c={frame} r={0.35} m={0.4} />
        </mesh>
      ))}
      <mesh position={[0.68, 3.45, 0.02]}>
        <boxGeometry args={[7.55, 0.08, 0.12]} />
        <M c={frame} r={0.35} m={0.4} />
      </mesh>
      <mesh position={[0.68, 0.07, 0.08]}>
        <boxGeometry args={[7.6, 0.14, 0.3]} />
        <M c={frame} r={0.5} />
      </mesh>
      <mesh position={[0.68, H / 2 + 0.07, 0.01]}>
        <planeGeometry args={[7.55, H - 0.14]} />
        <meshStandardMaterial color="#E6F4FF" transparent opacity={0.13} roughness={0.05} metalness={0.2} depthWrite={false} />
      </mesh>
      {[1.15, 1.45].map((x) => (
        <mesh key={x} position={[x, 1.5, 0.1]}>
          <boxGeometry args={[0.035, 0.8, 0.035]} />
          <M c="#D7D2C8" m={0.8} r={0.25} />
        </mesh>
      ))}
      {/* keset di depan pintu */}
      <mesh position={[1.3, 0.012, 0.75]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 0.9]} />
        <M c={accent} r={1} />
      </mesh>
      {!shop.published && (
        <group position={[3.1, 0, 1.05]} rotation={[0, -0.25, 0]}>
          <mesh position={[0, 0.85, 0]}>
            <planeGeometry args={[0.8, 1.0]} />
            <meshBasicMaterial map={standee} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.85, -0.02]}>
            <boxGeometry args={[0.86, 1.06, 0.03]} />
            <M c={ink} />
          </mesh>
          <mesh position={[0, 0.17, -0.12]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.05, 0.5, 0.04]} />
            <M c={ink} />
          </mesh>
        </group>
      )}
    </group>
  );
}
