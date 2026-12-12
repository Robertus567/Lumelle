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
/** Rumah ruang kerja Lumelle: di sisi timur jalan raya, tidak menghalangi jalan. */
export const HOME: [number, number, number] = [8, 0, 2];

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
  const stripes = useCanvasTex(
    64,
    64,
    (g) => {
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = "rgba(0,0,0,.12)";
      for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 7);
    },
    [],
    [1, 4]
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
    for (let x = -110; x <= 110; x += 11)
      for (let z = 58; z >= -56; z -= 12) {
        if (Math.abs(x - ROAD_X) < 8 || (Math.abs(x - HOME[0]) < 11 && Math.abs(z - HOME[2]) < 11) || r() < 0.12) continue;
        if (Math.hypot(x + 70, z - 40) < 30) continue; // danau & taman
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
    for (let x = -124; x <= 124; x += 13)
      for (let z = -68; z >= -140; z -= 14) {
        if (Math.abs(x - ROAD_X) < 9 || (Math.abs(x) < 38 && z < -114) || r() < 0.1) continue;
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
    // taman di tepi danau & pepohonan di pinggir kota
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI * 2;
      const d = 24 + r() * 9;
      const tx = -70 + Math.cos(a) * d;
      const tz = 40 + Math.sin(a) * d * 0.8;
      const s = 0.9 + r() * 0.9;
      trunks.push({ p: [tx, 0, tz], s: [s, 1.5 * s, s], c: "#8E5E3B" });
      crowns.push({ p: [tx, 2.5 * s, tz], s: [1.6 * s, 1.9 * s, 1.6 * s], c: ["#5DAA62", "#7DC273", "#F2A3B8", "#4E9A62"][Math.floor(r() * 4)] });
    }
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2;
      const d = 130 + r() * 110;
      const tx = Math.cos(a) * d;
      const tz = -50 + Math.sin(a) * d;
      const s = 1.2 + r() * 1.4;
      trunks.push({ p: [tx, 0, tz], s: [s, 1.5 * s, s], c: "#8E5E3B" });
      crowns.push({ p: [tx, 2.5 * s, tz], s: [1.7 * s, 2 * s, 1.7 * s], c: r() < 0.5 ? "#5DAA62" : r() < 0.8 ? "#4E9A62" : "#8FC874" });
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
        <planeGeometry args={[760, 760]} />
        <meshStandardMaterial color="#A9DB9B" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X, 0.02, -60]}>
        <planeGeometry args={[7, 240]} />
        <meshStandardMaterial map={road} roughness={0.9} />
      </mesh>
      {[22, -10, -42].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.015, z]}>
          <planeGeometry args={[5, 250]} />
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
      <group position={HOME}>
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
        {/* jalan setapak ke jalan raya & pagar taman */}
        <mesh position={[0, 0.03, 6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2, 4]} />
          <meshStandardMaterial color="#E7D3B8" />
        </mesh>
        <mesh position={[(ROAD_X + 3.5 - HOME[0]) / 2 - 0.5, 0.03, 8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[HOME[0] - ROAD_X - 3.5 + 1, 2]} />
          <meshStandardMaterial color="#E7D3B8" />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 5.6, 0.45, 2]}>
            <boxGeometry args={[0.15, 0.9, 10]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
        <mesh position={[0, 0.04, 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[11, 12]} />
          <meshStandardMaterial color="#B9E3A6" />
        </mesh>
        {[-3.8, 3.8].map((x) => (
          <group key={x} position={[x, 0, 6.2]}>
            {[0, 1, 2].map((k) => (
              <mesh key={k} position={[(k - 1) * 0.6, 0.35, 0]}>
                <sphereGeometry args={[0.35, 10, 8]} />
                <meshStandardMaterial color={["#E8708F", "#F2A93B", "#B9AEEB"][k]} roughness={0.9} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* danau & dermaga kecil */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-70, 0.035, 40]} scale={[1, 0.8, 1]}>
        <circleGeometry args={[22, 40]} />
        <meshStandardMaterial color="#7CC6E8" roughness={0.15} metalness={0.1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-70, 0.03, 40]} scale={[1, 0.8, 1]}>
        <circleGeometry args={[24, 40]} />
        <meshStandardMaterial color="#E8DCC0" />
      </mesh>
      <mesh position={[-52, 0.3, 40]}>
        <boxGeometry args={[8, 0.3, 2]} />
        <meshStandardMaterial color="#B98A5E" />
      </mesh>
      {[0, 1, 2].map((k) => (
        <group key={k} position={[-78 + k * 7, 0.2, 34 + k * 5]} rotation={[0, k, 0]}>
          <mesh>
            <boxGeometry args={[2.2, 0.5, 1]} />
            <meshStandardMaterial color={["#E8708F", "#F2A93B", "#FFFFFF"][k]} />
          </mesh>
        </group>
      ))}

      {/* ladang warna-warni & bukit di kejauhan */}
      {[
        [150, 40, "#F4D35E"],
        [175, -20, "#9BD17A"],
        [-160, -30, "#F2B5C4"],
        [-150, 90, "#F4D35E"],
        [140, -120, "#B9AEEB"],
        [-170, -150, "#9BD17A"],
      ].map(([x, z, c], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, i * 0.4]} position={[x as number, 0.02, z as number]}>
          <planeGeometry args={[46, 30]} />
          <meshStandardMaterial map={stripes} color={c as string} roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const d = 290 + (i % 3) * 25;
        return (
          <mesh key={i} position={[Math.cos(a) * d, -14, -60 + Math.sin(a) * d]} scale={[60 + (i % 4) * 12, 38 + (i % 3) * 10, 46]} geometry={geo.puff}>
            <meshStandardMaterial color={i % 2 ? "#8CCB84" : "#A6D98E"} roughness={1} flatShading />
          </mesh>
        );
      })}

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

      {/* taman kecil di kiri-kanan mal */}
      {[-40, 40].map((x) => (
        <group key={x} position={[x, 0, MALL_Z + 18]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <circleGeometry args={[9, 28]} />
            <meshStandardMaterial color="#BFE6A8" />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[2.2, 2.6, 1.2, 20]} />
            <meshStandardMaterial color="#F7F1E8" />
          </mesh>
          <mesh position={[0, 1.25, 0]}>
            <cylinderGeometry args={[1.9, 1.9, 0.1, 20]} />
            <meshStandardMaterial color="#7CC6E8" roughness={0.1} />
          </mesh>
        </group>
      ))}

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
