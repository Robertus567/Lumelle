"use client";
/**
 * Objek 3D interaktif yang ringan untuk halaman profil web (Tentang, FAQ, Masuk/Daftar).
 * Semua model dibuat dari bentuk dasar three.js oleh kode ini sendiri, tanpa file model atau tekstur luar.
 *
 * varian:
 *  - "meja": meja putar berisi karya handmade (rajutan, lilin aroma, vas gerabah, mobil kayu, sabun, ram sulam).
 *            Seret untuk memutar, ketuk benda supaya melompat dan namanya muncul.
 *  - "tanya": tanda tanya 3D yang mengikuti kursor, dikelilingi benda kerajinan kecil. Ketuk untuk berputar.
 *  - "logo":  huruf L dari rantai simpul (logo Lumelle) dengan kilau cahaya, benda-benda kecil mengorbit.
 */
import { Canvas, useFrame, useThree, type ThreeEvent, type ThreeElements } from "@react-three/fiber";
import { OrbitControls, RoundedBox, ContactShadows } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { play } from "@/lib/client/sfx";

export type CraftVariant = "meja" | "tanya" | "logo";
type Pick = (name: string) => void;

const C = {
  berry: "#B23D72",
  berryDeep: "#8E2457",
  pink: "#E8708F",
  gold: "#F2A93B",
  teal: "#1E7C74",
  iris: "#6A4FB0",
  cream: "#FBF5EC",
  wood: "#C98E5A",
  woodDark: "#9A6234",
  clay: "#C9673F",
};

/* ---------- benda kerajinan ---------- */

function Yarn({ color = C.pink }: { color?: string }) {
  const rings = useMemo(() => Array.from({ length: 7 }, (_, i) => new THREE.Euler((i * Math.PI) / 7, (i * 1.3) % Math.PI, i * 0.4)), []);
  return (
    <group>
      <mesh castShadow>
        <sphereGeometry args={[0.42, 24, 18]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      {rings.map((r, i) => (
        <mesh key={i} rotation={r}>
          <torusGeometry args={[0.425, 0.018, 6, 40]} />
          <meshStandardMaterial color={new THREE.Color(color).multiplyScalar(0.82)} roughness={0.9} />
        </mesh>
      ))}
      {[-0.22, 0.22].map((x, i) => (
        <group key={i} position={[x * 0.4, 0.38, 0]} rotation={[0.3, 0, i ? -0.55 : 0.55]}>
          <mesh>
            <cylinderGeometry args={[0.018, 0.018, 0.95, 8]} />
            <meshStandardMaterial color={C.woodDark} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshStandardMaterial color={C.gold} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Candle() {
  const flame = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const f = flame.current;
    if (!f) return;
    const t = clock.elapsedTime;
    f.scale.set(1 + Math.sin(t * 13) * 0.06, 1 + Math.sin(t * 9.3) * 0.12, 1);
    f.rotation.z = Math.sin(t * 5.1) * 0.08;
  });
  return (
    <group>
      <mesh castShadow position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.6, 28, 1, true]} />
        <meshPhysicalMaterial color="#FFE7C9" transparent opacity={0.45} roughness={0.15} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 0.48, 28]} />
        <meshStandardMaterial color="#F6EBDD" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.305, 0.305, 0.12, 28, 1, true]} />
        <meshStandardMaterial color={C.teal} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.53, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.1, 6]} />
        <meshStandardMaterial color="#3B2A20" />
      </mesh>
      <mesh ref={flame} position={[0, 0.65, 0]}>
        <coneGeometry args={[0.05, 0.17, 12]} />
        <meshStandardMaterial color="#FFD27A" emissive="#FFB13B" emissiveIntensity={2.4} />
      </mesh>
    </group>
  );
}

function Vase() {
  const geo = useMemo(() => {
    const pts = [
      [0.0, 0],
      [0.22, 0],
      [0.3, 0.12],
      [0.36, 0.35],
      [0.3, 0.58],
      [0.16, 0.74],
      [0.14, 0.86],
      [0.19, 0.95],
      [0.17, 0.96],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 32);
  }, []);
  return (
    <group>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color={C.clay} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <torusGeometry args={[0.355, 0.022, 6, 36]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <torusGeometry args={[0.35, 0.014, 6, 36]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      {/* ranting kering */}
      {[-0.4, 0.1, 0.5].map((r, i) => (
        <mesh key={i} position={[Math.sin(r) * 0.1, 1.15, 0]} rotation={[0, 0, r * 0.5]}>
          <cylinderGeometry args={[0.008, 0.01, 0.5, 5]} />
          <meshStandardMaterial color="#B59A6A" />
        </mesh>
      ))}
    </group>
  );
}

function ToyCar() {
  return (
    <group>
      <RoundedBox args={[0.78, 0.22, 0.4]} radius={0.06} position={[0, 0.2, 0]} castShadow>
        <meshStandardMaterial color={C.wood} roughness={0.7} />
      </RoundedBox>
      <RoundedBox args={[0.38, 0.2, 0.34]} radius={0.06} position={[-0.06, 0.38, 0]} castShadow>
        <meshStandardMaterial color={C.gold} roughness={0.7} />
      </RoundedBox>
      {[
        [-0.24, 0.21],
        [0.24, 0.21],
        [-0.24, -0.21],
        [0.24, -0.21],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.1, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 18]} />
          <meshStandardMaterial color={C.woodDark} />
        </mesh>
      ))}
    </group>
  );
}

function Soaps() {
  const cols = ["#BFE3D5", "#F6C8D6", "#F8E0A8"];
  return (
    <group>
      {cols.map((c, i) => (
        <RoundedBox key={i} args={[0.56, 0.16, 0.38]} radius={0.05} position={[0, 0.08 + i * 0.165, 0]} rotation={[0, i * 0.25 - 0.2, 0]} castShadow>
          <meshStandardMaterial color={c} roughness={0.5} />
        </RoundedBox>
      ))}
      <mesh position={[0, 0.26, 0]}>
        <boxGeometry args={[0.07, 0.5, 0.4]} />
        <meshStandardMaterial color={C.berry} />
      </mesh>
    </group>
  );
}

function Hoop() {
  const flowers = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return [Math.cos(a) * 0.16, Math.sin(a) * 0.16, [C.pink, C.gold, C.iris, C.teal][i % 4]] as const;
      }),
    []
  );
  return (
    <group position={[0, 0.48, 0]} rotation={[0, 0, 0]}>
      <mesh castShadow>
        <torusGeometry args={[0.42, 0.04, 10, 40]} />
        <meshStandardMaterial color={C.wood} roughness={0.6} />
      </mesh>
      <mesh>
        <circleGeometry args={[0.4, 32]} />
        <meshStandardMaterial color="#FFFBF4" side={THREE.DoubleSide} />
      </mesh>
      {flowers.map(([x, y, c], i) => (
        <mesh key={i} position={[x, y, 0.02]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.02]}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <meshStandardMaterial color={C.berryDeep} />
      </mesh>
      <mesh position={[0, 0.47, 0]}>
        <boxGeometry args={[0.1, 0.08, 0.08]} />
        <meshStandardMaterial color={C.woodDark} />
      </mesh>
      <mesh position={[0, -0.48, 0]}>
        <boxGeometry args={[0.36, 0.06, 0.24]} />
        <meshStandardMaterial color={C.woodDark} />
      </mesh>
    </group>
  );
}

function Bear() {
  const fur = "#D9A36A";
  return (
    <group>
      <mesh position={[0, 0.3, 0]} castShadow>
        <sphereGeometry args={[0.3, 20, 16]} />
        <meshStandardMaterial color={fur} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <sphereGeometry args={[0.24, 20, 16]} />
        <meshStandardMaterial color={fur} roughness={0.95} />
      </mesh>
      {[-0.17, 0.17].map((x) => (
        <mesh key={x} position={[x, 0.92, 0]}>
          <sphereGeometry args={[0.085, 12, 10]} />
          <meshStandardMaterial color={fur} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 0.68, 0.2]}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshStandardMaterial color="#F3DDBF" />
      </mesh>
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.77, 0.21]}>
          <sphereGeometry args={[0.025, 8, 6]} />
          <meshStandardMaterial color="#2B2420" />
        </mesh>
      ))}
      <mesh position={[0, 0.72, 0.285]}>
        <sphereGeometry args={[0.03, 8, 6]} />
        <meshStandardMaterial color="#2B2420" />
      </mesh>
      {/* syal */}
      <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.18, 0.05, 8, 24]} />
        <meshStandardMaterial color={C.teal} roughness={0.9} />
      </mesh>
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 0.36, 0.05]}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshStandardMaterial color={fur} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

const ITEMS: { name: string; el: React.ReactNode }[] = [
  { name: "Rajutan & benang", el: <Yarn /> },
  { name: "Lilin aroma", el: <Candle /> },
  { name: "Vas gerabah", el: <Vase /> },
  { name: "Mainan kayu", el: <ToyCar /> },
  { name: "Sabun handmade", el: <Soaps /> },
  { name: "Sulam tangan", el: <Hoop /> },
  { name: "Boneka amigurumi", el: <Bear /> },
];

/** Benda yang bisa diketuk: melompat sambil berputar sekali, kursor berubah saat disorot. */
function Hoppable({ name, onPick, children, ...g }: { name: string; onPick?: Pick; children: React.ReactNode } & ThreeElements["group"]) {
  const ref = useRef<THREE.Group>(null);
  const hop = useRef(-1);
  const [hover, setHover] = useState(false);
  useFrame((_, dt) => {
    const o = ref.current;
    if (!o) return;
    const s = THREE.MathUtils.damp(o.scale.x, hover ? 1.1 : 1, 10, dt);
    o.scale.setScalar(s);
    if (hop.current >= 0) {
      hop.current += dt / 0.7;
      const u = Math.min(1, hop.current);
      o.position.y = Math.sin(u * Math.PI) * 0.55;
      o.rotation.y = u * Math.PI * 2;
      if (u >= 1) {
        hop.current = -1;
        o.position.y = 0;
        o.rotation.y = 0;
      }
    }
  });
  return (
    <group {...g}>
      <group
        ref={ref}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = "";
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (hop.current < 0) hop.current = 0;
          play("pat");
          onPick?.(name);
        }}
      >
        {children}
      </group>
    </group>
  );
}

/* ---------- varian: meja putar ---------- */

function Turntable({ onPick }: { onPick?: Pick }) {
  const R = 1.85;
  return (
    <group position={[0, -0.6, 0]}>
      <mesh receiveShadow position={[0, -0.12, 0]}>
        <cylinderGeometry args={[2.75, 2.85, 0.24, 64]} />
        <meshStandardMaterial color="#E9D3BC" roughness={0.75} />
      </mesh>
      <mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.45, 2.55, 64]} />
        <meshStandardMaterial color={C.berry} />
      </mesh>
      {ITEMS.map((it, i) => {
        const a = (i / ITEMS.length) * Math.PI * 2;
        return (
          <Hoppable key={it.name} name={it.name} onPick={onPick} position={[Math.sin(a) * R, 0, Math.cos(a) * R]} rotation={[0, a, 0]}>
            {it.el}
          </Hoppable>
        );
      })}
      {/* pusat: pot tanaman makrame */}
      <group>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.3, 0.5, 24]} />
          <meshStandardMaterial color={C.cream} roughness={0.8} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * 0.16, 0.78, Math.cos(a) * 0.16]} rotation={[Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]} castShadow>
              <sphereGeometry args={[0.2, 12, 10]} />
              <meshStandardMaterial color={i % 2 ? "#3F8F5A" : "#58A86E"} roughness={0.8} />
            </mesh>
          );
        })}
      </group>
      <ContactShadows position={[0, 0.005, 0]} scale={6} blur={2.2} opacity={0.35} far={1.6} resolution={256} frames={1} />
    </group>
  );
}

/* ---------- varian: tanda tanya ---------- */

function useTilt(strength = 0.45) {
  const ref = useRef<THREE.Group>(null);
  const spin = useRef(0);
  useFrame(({ pointer, clock }, dt) => {
    const o = ref.current;
    if (!o) return;
    o.rotation.x = THREE.MathUtils.damp(o.rotation.x, -pointer.y * strength * 0.6, 4, dt);
    const target = pointer.x * strength + spin.current;
    o.rotation.y = THREE.MathUtils.damp(o.rotation.y, target, 4, dt);
    o.position.y = Math.sin(clock.elapsedTime * 1.2) * 0.08;
  });
  return { ref, spin };
}

function Orbiters({ radius = 2.1, items = [0, 1, 4, 6], onPick }: { radius?: number; items?: number[]; onPick?: Pick }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.25;
  });
  return (
    <group ref={ref}>
      {items.map((k, i) => {
        const a = (i / items.length) * Math.PI * 2;
        const it = ITEMS[k];
        return (
          <Hoppable key={it.name} name={it.name} onPick={onPick} position={[Math.sin(a) * radius, -0.9 + (i % 2) * 0.5, Math.cos(a) * radius]} scale={0.7}>
            {it.el}
          </Hoppable>
        );
      })}
    </group>
  );
}

function Question({ onPick }: { onPick?: Pick }) {
  const { ref, spin } = useTilt();
  const mat = <meshPhysicalMaterial color={C.berry} roughness={0.25} clearcoat={1} clearcoatRoughness={0.2} />;
  return (
    <group>
      <group
        ref={ref}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          spin.current += Math.PI * 2;
          play("chime");
          onPick?.("Tanya apa saja!");
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        {/* lengkung "?" : dari kiri, lewat atas, ke kanan, lalu turun ke tengah bawah */}
        <mesh position={[0, 0.78, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <torusGeometry args={[0.5, 0.19, 20, 56, Math.PI * 1.5]} />
          {mat}
        </mesh>
        <mesh position={[-0.5, 0.78, 0]}>
          <sphereGeometry args={[0.19, 20, 16]} />
          {mat}
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <sphereGeometry args={[0.19, 20, 16]} />
          {mat}
        </mesh>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.19, 0.46, 24]} />
          {mat}
        </mesh>
        <mesh position={[0, -0.18, 0]}>
          <sphereGeometry args={[0.19, 20, 16]} />
          {mat}
        </mesh>
        <mesh position={[0, -0.72, 0]} castShadow>
          <sphereGeometry args={[0.23, 24, 18]} />
          <meshPhysicalMaterial color={C.gold} roughness={0.25} clearcoat={1} />
        </mesh>
      </group>
      <Orbiters onPick={onPick} />
    </group>
  );
}

/* ---------- varian: logo rantai ---------- */

function ChainL({ onPick }: { onPick?: Pick }) {
  const { ref, spin } = useTilt(0.6);
  const star = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (star.current) {
      star.current.rotation.y = Math.sin(clock.elapsedTime * 0.9) * 0.6;
      star.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.12);
    }
  });
  const starGeo = useMemo(() => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.1 : 0.34;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i) sh.lineTo(x, y);
      else sh.moveTo(x, y);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    g.center();
    return g;
  }, []);
  // jalur L: 4 simpul turun lalu 3 simpul ke kanan, berselang-seling 90° seperti rantai sungguhan
  const links = useMemo(() => {
    const out: { p: [number, number, number]; r: [number, number, number]; c: string }[] = [];
    const cols = [C.berryDeep, C.berry, "#C8457A", "#D94F7A", "#E46B6E", "#EC8A55", C.gold];
    for (let i = 0; i < 4; i++) out.push({ p: [-0.55, 1.2 - i * 0.62, 0], r: [0, i % 2 ? Math.PI / 2 : 0, 0], c: cols[i] });
    for (let i = 0; i < 3; i++) out.push({ p: [-0.05 + i * 0.62, -0.95, 0], r: [0, 0, Math.PI / 2 + (i % 2 ? 0 : 0)], c: cols[4 + i] });
    out[4].r = [Math.PI / 2, 0, Math.PI / 2];
    out[6].r = [Math.PI / 2, 0, Math.PI / 2];
    return out;
  }, []);
  return (
    <group>
      <group
        ref={ref}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          spin.current += Math.PI * 2;
          play("chime");
          onPick?.("Lumelle");
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        {links.map((l, i) => (
          <mesh key={i} position={l.p} rotation={l.r} scale={[0.72, 1, 1]} castShadow>
            <torusGeometry args={[0.34, 0.1, 14, 36]} />
            <meshPhysicalMaterial color={l.c} roughness={0.3} clearcoat={0.8} />
          </mesh>
        ))}
        <mesh ref={star} position={[0.95, 1.15, 0.1]} geometry={starGeo}>
          <meshStandardMaterial color="#FFE2A3" emissive="#FFC65A" emissiveIntensity={1.6} />
        </mesh>
      </group>
      <Orbiters radius={2.3} items={[1, 2, 3, 5]} onPick={onPick} />
    </group>
  );
}

/* ---------- kanvas ---------- */

/** Mundurkan kamera di layar sempit (HP tegak) supaya objek tidak terpotong di kiri-kanan. */
function Fit({ base, wide }: { base: [number, number, number]; wide: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const k = Math.max(1, wide / (size.width / Math.max(1, size.height)));
    camera.position.set(base[0] * k, base[1] * k, base[2] * k);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height, base, wide]);
  return null;
}

export default function Craft3D({ variant, onPick, active = true }: { variant: CraftVariant; onPick?: Pick; active?: boolean }) {
  const cam = useMemo<[number, number, number]>(() => (variant === "meja" ? [0, 3.1, 6.4] : [0, 0.4, 6.2]), [variant]);
  return (
    <Canvas
      shadows={false}
      dpr={[1, 1.6]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      camera={{ position: cam, fov: 38 }}
      onPointerMissed={() => (document.body.style.cursor = "")}
      style={{ touchAction: variant === "meja" ? "pan-y" : "auto" }}
    >
      <Fit base={cam} wide={variant === "meja" ? 1.5 : 1.25} />
      <hemisphereLight args={["#FFF6EC", "#C9B7D9", 1.1]} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#FFF1DF" />
      <directionalLight position={[-5, 2, -3]} intensity={0.5} color="#D7C6FF" />
      {variant === "meja" && (
        <>
          <Turntable onPick={onPick} />
          <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.9} minPolarAngle={0.9} maxPolarAngle={1.25} target={[0, -0.55, 0]} />
        </>
      )}
      {variant === "tanya" && <Question onPick={onPick} />}
      {variant === "logo" && <ChainL onPick={onPick} />}
    </Canvas>
  );
}
