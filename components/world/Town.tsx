"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useCanvasTex, fitText } from "./tex";

type Inst = { p: [number, number, number]; s: [number, number, number]; c: string; r?: number };

function Instances({ geo, items, rough = 0.85, map, flat }: { geo: THREE.BufferGeometry; items: Inst[]; rough?: number; map?: THREE.Texture; flat?: boolean }) {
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
    m.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} frustumCulled={false}>
      <meshStandardMaterial roughness={rough} map={map} flatShading={flat} />
    </instancedMesh>
  );
}

function rng(seed = 7) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export const MALL_Z = -150;
const ROAD_X = -5;

/** Kota kecil yang cerah: rumah ruang kerja, perumahan, gedung kota, dan mal. */
export function Town() {
  const geo = useMemo(
    () => ({
      box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      roof: new THREE.ConeGeometry(0.75, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
      trunk: new THREE.CylinderGeometry(0.18, 0.22, 1, 6).translate(0, 0.5, 0),
      crown: new THREE.IcosahedronGeometry(1, 0),
      puff: new THREE.SphereGeometry(1, 10, 8),
    }),
    []
  );
  const windows = useCanvasTex(
    64,
    128,
    (g) => {
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, 64, 128);
      for (let y = 6; y < 128; y += 16)
        for (let x = 6; x < 64; x += 20) {
          g.fillStyle = (x * 7 + y * 3) % 5 ? "#9DB8D6" : "#FFE6A8";
          g.fillRect(x, y, 13, 9);
        }
    },
    [],
    [1, 3]
  );
  const road = useCanvasTex(
    64,
    256,
    (g) => {
      g.fillStyle = "#8C93A0";
      g.fillRect(0, 0, 64, 256);
      g.fillStyle = "#FFFFFF";
      g.fillRect(29, 0, 6, 120);
      g.fillStyle = "#D6D9DE";
      g.fillRect(0, 0, 4, 256);
      g.fillRect(60, 0, 4, 256);
    },
    [],
    [1, 30]
  );
  const sign = useCanvasTex(
    1024,
    200,
    (g) => {
      g.fillStyle = "#9B2C5E";
      g.beginPath();
      g.roundRect(0, 0, 1024, 200, 40);
      g.fill();
      g.fillStyle = "#FFE7B0";
      fitText(g, "Plaza Kriya", 512, 108, 900, 140);
    },
    []
  );

  const town = useMemo(() => {
    const r = rng(11);
    const walls = ["#FBE3E8", "#FFF1D6", "#DDF2EC", "#E6E1F7", "#FFFFFF", "#FDE2CF", "#DCEBFA"];
    const roofs = ["#C2456E", "#E07A4C", "#2F7F78", "#5B4BB5", "#D99A2B", "#8E5E3B"];
    const bodies: Inst[] = [];
    const roofsI: Inst[] = [];
    const trunks: Inst[] = [];
    const crowns: Inst[] = [];
    const towers: Inst[] = [];
    const cars: Inst[] = [];
    for (let x = -66; x <= 66; x += 11)
      for (let z = 34; z >= -56; z -= 12) {
        if (Math.abs(x - ROAD_X) < 8 || (Math.abs(x) < 12 && Math.abs(z) < 11) || r() < 0.12) continue;
        const w = 5 + r() * 2.2;
        const d = 5 + r() * 2;
        const h = 3 + r() * 2.6;
        const px = x + (r() - 0.5) * 2;
        const pz = z + (r() - 0.5) * 2;
        bodies.push({ p: [px, 0, pz], s: [w, h, d], c: walls[Math.floor(r() * walls.length)] });
        roofsI.push({ p: [px, h, pz], s: [w * 0.95, 2 + r() * 1.4, d * 0.95], c: roofs[Math.floor(r() * roofs.length)] });
        if (r() < 0.7) {
          const tx = px + (r() < 0.5 ? -1 : 1) * (w / 2 + 1.4);
          const tz = pz + (r() - 0.5) * 4;
          const s = 1 + r() * 0.8;
          trunks.push({ p: [tx, 0, tz], s: [s, 1.6 * s, s], c: "#8E5E3B" });
          crowns.push({ p: [tx, 2.6 * s, tz], s: [1.7 * s, 1.9 * s, 1.7 * s], c: r() < 0.5 ? "#5DAA62" : "#7DC273" });
        }
      }
    const glass = ["#CFE3F6", "#F7DCE6", "#E4DEF7", "#D6EFE7", "#FFFFFF", "#FCE9C8"];
    for (let x = -72; x <= 72; x += 13)
      for (let z = -68; z >= -126; z -= 14) {
        if (Math.abs(x - ROAD_X) < 9 || (Math.abs(x) < 34 && z < -118) || r() < 0.1) continue;
        const h = 14 + r() * 34 + (Math.abs(x) < 30 ? 8 : 0);
        towers.push({ p: [x + (r() - 0.5) * 2, 0, z], s: [8 + r() * 2, h, 9 + r() * 2], c: glass[Math.floor(r() * glass.length)] });
      }
    // pepohonan tepi jalan
    for (let z = 40; z > -130; z -= 7) {
      for (const sx of [-1, 1]) {
        const tx = ROAD_X + sx * 5.2;
        trunks.push({ p: [tx, 0, z], s: [0.9, 1.4, 0.9], c: "#8E5E3B" });
        crowns.push({ p: [tx, 2.3, z], s: [1.4, 1.6, 1.4], c: "#6DB86A" });
      }
    }
    // mobil di parkiran mal
    const carC = ["#E8708F", "#3E7CC2", "#F2A93B", "#FFFFFF", "#1E7C74", "#5B4BB5"];
    for (let x = -24; x <= 24; x += 3.4)
      for (const z of [-124, -130])
        if (Math.abs(x) > 7 && r() < 0.65) cars.push({ p: [x, 0.05, z], s: [1.8, 1.1, 3.4], c: carC[Math.floor(r() * carC.length)] });
    return { bodies, roofsI, trunks, crowns, towers, cars };
  }, []);

  const clouds = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (clouds.current) clouds.current.position.x += dt * 1.5;
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}>
        <planeGeometry args={[520, 520]} />
        <meshStandardMaterial color="#A9DB9B" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X, 0.02, -60]}>
        <planeGeometry args={[7, 240]} />
        <meshStandardMaterial map={road} roughness={0.9} />
      </mesh>
      {[22, -10, -42].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.015, z]}>
          <planeGeometry args={[5, 150]} />
          <meshStandardMaterial color="#9AA1AC" roughness={0.9} />
        </mesh>
      ))}
      {/* plaza & parkiran mal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, -128]}>
        <planeGeometry args={[64, 16]} />
        <meshStandardMaterial color="#C9CDD3" roughness={0.9} />
      </mesh>

      <Instances geo={geo.box} items={town.bodies} />
      <Instances geo={geo.roof} items={town.roofsI} rough={0.7} flat />
      <Instances geo={geo.trunk} items={town.trunks} />
      <Instances geo={geo.crown} items={town.crowns} flat />
      <Instances geo={geo.box} items={town.towers} rough={0.4} map={windows} />
      <Instances geo={geo.box} items={town.cars} rough={0.4} />

      {/* rumah ruang kerja Lumelle */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 2.6, 0]}>
          <boxGeometry args={[9, 5.2, 8]} />
          <meshStandardMaterial color="#F3E3DE" roughness={0.9} />
        </mesh>
        <mesh position={[0, 5.2 + 1.7, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[7.2, 3.4, 4]} />
          <meshStandardMaterial color="#9B2C5E" roughness={0.6} flatShading />
        </mesh>
        <mesh position={[0, 1.2, 4.02]}>
          <planeGeometry args={[1.5, 2.4]} />
          <meshStandardMaterial color="#5B4BB5" />
        </mesh>
        {[-2.8, 2.8].map((x) => (
          <mesh key={x} position={[x, 2.9, 4.02]}>
            <planeGeometry args={[1.8, 1.4]} />
            <meshStandardMaterial color="#FFE7B0" emissive="#FFD27A" emissiveIntensity={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 0.03, 7]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2, 6]} />
          <meshStandardMaterial color="#E7D3B8" />
        </mesh>
      </group>

      {/* Mal "Plaza Kriya" */}
      <group position={[0, 0, MALL_Z]}>
        <mesh position={[0, 7, 0]}>
          <boxGeometry args={[60, 14, 28]} />
          <meshStandardMaterial color="#FFF3E6" roughness={0.8} emissive="#FFF3E6" emissiveIntensity={0.18} />
        </mesh>
        <mesh position={[0, 13.6, 0]}>
          <boxGeometry args={[60.6, 1.2, 28.6]} />
          <meshStandardMaterial color="#E8708F" roughness={0.6} />
        </mesh>
        <mesh position={[0, 6.2, 14.1]}>
          <boxGeometry args={[20, 12, 0.4]} />
          <meshStandardMaterial color="#9FD3EE" roughness={0.1} metalness={0.3} emissive="#BFE6FF" emissiveIntensity={0.25} />
        </mesh>
        {[-7, -2.4, 2.4, 7].map((x) => (
          <mesh key={x} position={[x, 6.2, 14.35]}>
            <boxGeometry args={[0.3, 12, 0.2]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
        <mesh position={[0, 15.8, 14.4]}>
          <planeGeometry args={[18, 3.5]} />
          <meshBasicMaterial map={sign} transparent toneMapped={false} />
        </mesh>
        {/* kanopi pintu masuk */}
        <mesh position={[0, 4.2, 16.2]}>
          <boxGeometry args={[12, 0.4, 4.4]} />
          <meshStandardMaterial color="#F2A93B" />
        </mesh>
        {[-16, -24, 16, 24].map((x) => (
          <mesh key={x} position={[x, 7, 14.1]}>
            <boxGeometry args={[5, 3, 0.2]} />
            <meshStandardMaterial color={x < 0 ? "#DDF2EC" : "#E6E1F7"} />
          </mesh>
        ))}
      </group>

      {/* awan */}
      <group ref={clouds}>
        {[
          [-60, 78, -20],
          [40, 86, -70],
          [-20, 92, -120],
          [70, 80, 10],
          [-90, 85, -90],
        ].map(([x, y, z], i) => (
          <group key={i} position={[x, y, z]}>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} position={[k * 4 - 6, Math.sin(k * 2) * 1.2, (k % 2) * 2]} scale={4 + (k % 3)} geometry={geo.puff}>
                <meshStandardMaterial color="#FFFFFF" roughness={1} emissive="#FFFFFF" emissiveIntensity={0.25} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
