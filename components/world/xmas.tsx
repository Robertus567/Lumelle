"use client";
/**
 * Dekorasi mode Natal, semua dibuat dari bentuk dasar three.js oleh kode sendiri (tanpa model/tekstur luar).
 * Ringan: lampu hias & ornamen memakai instancing, salju memakai satu Points yang digeser di CPU.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

type V3 = [number, number, number];
const BULBS = ["#FF4D5E", "#FFD45E", "#4FD18B", "#5EB4FF", "#FF8FD1"];

/** Bola-bola kecil dengan warna per-instance, material tanpa cahaya supaya tampak menyala. */
function Bulbs({ points, size = 0.07, colors = BULBS, blink = true }: { points: V3[]; size?: number; colors?: string[]; blink?: boolean }) {
  const a = useRef<THREE.InstancedMesh>(null);
  const b = useRef<THREE.InstancedMesh>(null);
  const halves = useMemo(() => [points.filter((_, i) => i % 2 === 0), points.filter((_, i) => i % 2 === 1)], [points]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    [a.current, b.current].forEach((m, h) => {
      if (!m) return;
      halves[h].forEach((p, i) => {
        o.position.set(...p);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, col.set(colors[(i * 2 + h) % colors.length]));
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
  }, [halves, colors]);
  const ma = useRef<THREE.MeshBasicMaterial>(null);
  const mb = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (!blink) return;
    const on = Math.floor(clock.elapsedTime * 1.6) % 2 === 0;
    if (ma.current) ma.current.color.setScalar(on ? 1 : 0.35);
    if (mb.current) mb.current.color.setScalar(on ? 0.35 : 1);
  });
  return (
    <>
      {halves.map((pts, h) =>
        pts.length ? (
          <instancedMesh key={h} ref={h ? b : a} args={[undefined, undefined, pts.length]} frustumCulled={false}>
            <sphereGeometry args={[size, 8, 6]} />
            <meshBasicMaterial ref={h ? mb : ma} toneMapped={false} />
          </instancedMesh>
        ) : null
      )}
    </>
  );
}

/** Untaian lampu yang melengkung di antara dua titik. */
export function LightString({ from, to, count = 28, sag = 0.35, size = 0.07 }: { from: V3; to: V3; count?: number; sag?: number; size?: number }) {
  const pts = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      out.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI * 3) ** 2 * sag, from[2] + (to[2] - from[2]) * t]);
    }
    return out;
  }, [from, to, count, sag]);
  const line = useMemo(() => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), new THREE.LineBasicMaterial({ color: "#2F4A33" })), [pts]);
  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    },
    [line]
  );
  return (
    <group>
      <primitive object={line} />
      <Bulbs points={pts} size={size} />
    </group>
  );
}

/** Pohon Natal: tiga kerucut, ornamen, lampu spiral, dan bintang di puncak. */
export function ChristmasTree({ position = [0, 0, 0] as V3, scale = 1, lights = true }: { position?: V3; scale?: number; lights?: boolean }) {
  const star = useRef<THREE.Mesh>(null);
  const starGeo = useMemo(() => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.09 : 0.22;
      if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
    g.center();
    return g;
  }, []);
  const spiral = useMemo(() => {
    const out: V3[] = [];
    const n = 46;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const y = 0.55 + t * 1.75;
      const r = 0.95 * (1 - t) + 0.12;
      const a = t * Math.PI * 9;
      out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return out;
  }, []);
  const ornaments = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i < 18; i++) {
      const t = (i * 0.618) % 1;
      const y = 0.6 + t * 1.5;
      const r = 0.92 * (1 - (y - 0.45) / 2.0) + 0.08;
      const a = i * 2.4;
      out.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    return out;
  }, []);
  useFrame(({ clock }) => {
    if (star.current) {
      star.current.rotation.y = clock.elapsedTime * 0.8;
    }
  });
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.32, 0.26, 0.4, 14]} />
        <meshStandardMaterial color="#B23D3D" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 0.3, 8]} />
        <meshStandardMaterial color="#7A4B2A" />
      </mesh>
      {[
        [0.65, 1.05, 1.05],
        [1.25, 0.82, 0.9],
        [1.8, 0.58, 0.75],
      ].map(([y, r, h], i) => (
        <mesh key={i} position={[0, y, 0]} castShadow>
          <coneGeometry args={[r, h, 12]} />
          <meshStandardMaterial color={i % 2 ? "#2E8A4F" : "#267A45"} roughness={0.85} flatShading />
        </mesh>
      ))}
      {lights && <Bulbs points={spiral} size={0.045} />}
      <Bulbs points={ornaments} size={0.075} colors={["#E23B4E", "#F2C14E", "#FFFFFF", "#3E7CC2"]} blink={false} />
      <mesh ref={star} position={[0, 2.25, 0]} geometry={starGeo}>
        <meshBasicMaterial color="#FFD95E" toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Kado bertumpuk dengan pita. */
export function Gifts({ position = [0, 0, 0] as V3, scale = 1 }: { position?: V3; scale?: number }) {
  const items: { p: V3; s: V3; c: string; rib: string; r: number }[] = [
    { p: [0.55, 0, 0.35], s: [0.42, 0.34, 0.42], c: "#D9394A", rib: "#FFE08A", r: 0.3 },
    { p: [-0.5, 0, 0.45], s: [0.36, 0.28, 0.36], c: "#3E7CC2", rib: "#FFFFFF", r: -0.4 },
    { p: [0.1, 0, 0.7], s: [0.3, 0.42, 0.3], c: "#F2C14E", rib: "#D9394A", r: 0.1 },
    { p: [-0.15, 0, -0.55], s: [0.4, 0.3, 0.32], c: "#2E8A4F", rib: "#FFE08A", r: 0.6 },
  ];
  return (
    <group position={position} scale={scale}>
      {items.map((g, i) => (
        <group key={i} position={g.p} rotation={[0, g.r, 0]}>
          <mesh position={[0, g.s[1] / 2, 0]}>
            <boxGeometry args={g.s} />
            <meshStandardMaterial color={g.c} roughness={0.5} />
          </mesh>
          <mesh position={[0, g.s[1] / 2, 0]}>
            <boxGeometry args={[g.s[0] + 0.01, g.s[1] + 0.01, 0.06]} />
            <meshStandardMaterial color={g.rib} roughness={0.4} />
          </mesh>
          <mesh position={[0, g.s[1] / 2, 0]}>
            <boxGeometry args={[0.06, g.s[1] + 0.01, g.s[2] + 0.01]} />
            <meshStandardMaterial color={g.rib} roughness={0.4} />
          </mesh>
          <mesh position={[0, g.s[1] + 0.04, 0]} rotation={[0, 0, Math.PI / 4]}>
            <torusGeometry args={[0.06, 0.02, 6, 12]} />
            <meshStandardMaterial color={g.rib} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Karangan bunga Natal (wreath) dengan pita merah. Menghadap +z. */
export function Wreath({ position, rotation = [0, 0, 0] as V3, scale = 1 }: { position: V3; rotation?: V3; scale?: number }) {
  const berries = useMemo<V3[]>(() => Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.63) * 0.3, Math.sin(i * 0.63) * 0.3, 0.07]), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh>
        <torusGeometry args={[0.3, 0.09, 8, 20]} />
        <meshStandardMaterial color="#2E7A45" roughness={0.9} flatShading />
      </mesh>
      {berries.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <meshStandardMaterial color={i % 3 ? "#D9394A" : "#F2C14E"} />
        </mesh>
      ))}
      <mesh position={[0, -0.3, 0.08]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.16, 0.16, 0.05]} />
        <meshStandardMaterial color="#D9394A" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.1, -0.4, 0.07]} rotation={[0, 0, s * 0.35]}>
          <boxGeometry args={[0.07, 0.2, 0.03]} />
          <meshStandardMaterial color="#D9394A" />
        </mesh>
      ))}
    </group>
  );
}

/** Topi Santa kecil (dipasang di kepala Kiko). */
export function SantaHat({ position, scale = 1 }: { position: V3; scale?: number }) {
  return (
    <group position={position} scale={scale} rotation={[-0.35, 0, 0.18]}>
      <mesh position={[0, 0.1, 0]}>
        <coneGeometry args={[0.11, 0.24, 14]} />
        <meshStandardMaterial color="#D9394A" roughness={0.7} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.11, 0.035, 8, 18]} />
        <meshStandardMaterial color="#FFFFFF" roughness={1} />
      </mesh>
      <mesh position={[0, 0.23, 0]}>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshStandardMaterial color="#FFFFFF" roughness={1} />
      </mesh>
    </group>
  );
}

/**
 * Salju turun di dalam kotak [x0,x1]×[0,h]×[z0,z1]. Satu draw call; posisi digeser di CPU
 * (ratusan titik saja, murah). follow: kotak ikut kamera (untuk dunia luas seperti kota).
 */
export function Snow({ box, count = 400, size = 3, speed = 1, follow = false }: { box: [number, number, number, number, number]; count?: number; size?: number; speed?: number; follow?: boolean }) {
  const [x0, x1, h, z0, z1] = box;
  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = x0 + Math.random() * (x1 - x0);
      pos[i * 3 + 1] = Math.random() * h;
      pos[i * 3 + 2] = z0 + Math.random() * (z1 - z0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count, x0, x1, h, z0, z1]);
  useEffect(() => () => geo.dispose(), [geo]);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.5, "rgba(255,255,255,.75)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
    const t = new THREE.CanvasTexture(c);
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  const pts = useRef<THREE.Points>(null);
  useFrame(({ clock, camera }, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    const arr = a.array as Float32Array;
    const t = clock.elapsedTime;
    const d = Math.min(dt, 0.05);
    for (let i = 0; i < count; i++) {
      const k = i * 3;
      arr[k + 1] -= (0.6 + (i % 5) * 0.12) * speed * d * (h / 8);
      arr[k] += Math.sin(t * 0.7 + i) * 0.15 * d * speed * (h / 8);
      if (arr[k + 1] < 0) arr[k + 1] += h;
    }
    a.needsUpdate = true;
    if (follow && pts.current) pts.current.position.set(camera.position.x, camera.position.y - h * 0.6, camera.position.z);
  });
  return (
    <points ref={pts} geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} size={size} sizeAttenuation transparent depthWrite={false} color="#FFFFFF" fog={false} />
    </points>
  );
}
