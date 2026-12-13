"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { carGeos } from "./carGeo";
import { useNight, useSky, skyColor, useXmas } from "@/lib/client/daynight";
import { ChristmasTree, LightString, Snow } from "./xmas";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useCanvasTex, fitText } from "./tex";

type Inst = { p: [number, number, number]; s: [number, number, number]; c: string; r?: number };

/** Banyak benda sejenis dalam satu draw call (ringan untuk HP). */
function Instances({
  geo,
  items,
  rough = 0.85,
  metal = 0,
  map,
  flat,
  emissive,
  glow = 0,
  vcol,
  emap,
  basic,
}: {
  geo: THREE.BufferGeometry;
  items: Inst[];
  rough?: number;
  metal?: number;
  map?: THREE.Texture;
  flat?: boolean;
  emissive?: string;
  glow?: number;
  vcol?: boolean;
  /** peta cahaya malam (jendela menyala) */
  emap?: THREE.Texture | null;
  /** material tanpa cahaya (lampu yang menyala) */
  basic?: boolean;
}) {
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
  if (!items.length) return null;
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} frustumCulled={false}>
      {basic ? (
        <meshBasicMaterial vertexColors={vcol} toneMapped={false} />
      ) : emap ? (
        <meshStandardMaterial key="e" roughness={rough} metalness={metal} map={map} emissive="#FFFFFF" emissiveMap={emap} emissiveIntensity={1} />
      ) : (
        <meshStandardMaterial key="n" roughness={rough} metalness={metal} map={map} flatShading={flat} emissive={emissive} emissiveIntensity={glow} toneMapped={!emissive} vertexColors={vcol} />
      )}
    </instancedMesh>
  );
}

/** Banyak mobil sekaligus: bodi berwarna, kaca & roda gelap, lampu depan/belakang. */
function CarFleet({ items }: { items: Inst[] }) {
  const g = useMemo(() => carGeos(), []);
  const night = useNight();
  const dark = useMemo(() => items.map((it) => ({ ...it, c: "#262A33" })), [items]);
  const white = useMemo(() => items.map((it) => ({ ...it, c: "#FFFFFF" })), [items]);
  return (
    <>
      <Instances geo={g.body} items={items} rough={0.32} metal={0.25} />
      <Instances geo={g.dark} items={dark} rough={0.25} metal={0.1} />
      <Instances key={night ? "n" : "d"} geo={g.lights} items={white} rough={0.4} vcol basic={night} />
    </>
  );
}

/** Bintang (satu draw call) + bulan, hanya saat malam. */
function NightSky({ k = 1 }: { k?: number }) {
  const stars = useMemo(() => {
    const n = 700;
    const pos = new Float32Array(n * 3);
    const r = rng(42);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const e = 0.12 + r() * 1.3;
      const d = 470;
      pos[i * 3] = Math.cos(a) * Math.cos(e) * d;
      pos[i * 3 + 1] = Math.sin(e) * d;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * d - 60;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useEffect(() => () => stars.dispose(), [stars]);
  return (
    <group>
      <points geometry={stars}>
        <pointsMaterial color="#FFFFFF" size={1.8} sizeAttenuation={false} fog={false} transparent opacity={0.9 * k} />
      </points>
      <mesh position={[-160, 240, -380]}>
        <sphereGeometry args={[16, 24, 16]} />
        <meshBasicMaterial color="#FFF4D2" fog={false} toneMapped={false} transparent opacity={Math.min(1, k * 1.4)} />
      </mesh>
      <mesh position={[-160, 240, -382]}>
        <circleGeometry args={[30, 32]} />
        <meshBasicMaterial color="#9FB0FF" transparent opacity={0.12} fog={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

function rng(seed = 7) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Peta kota (sumbu -z = arah mal):
 *  z  90 … -40  : perumahan "Griya Lumelle" (timur) & "Cluster Pelangi" (barat), taman kota & danau di selatan
 *  z -40 … -72  : jalan lingkar, ruko, apartemen, masjid, sekolah
 *  z -72 … -122 : boulevard rendah ke mal (jalur pandang bersih, tanpa gedung tinggi)
 *  mal di MALL_Z; gedung pencakar langit hanya di sayap kiri-kanan (|x| ≥ 64) dan di belakang mal. */
export const MALL_Z = -150;
const MALL_FRONT = MALL_Z + 28;
const ROAD_X = -5;
const STREETS = [36, 12, -12];
/** Rumah ruang kerja Lumelle: di dalam perumahan, menghadap jalan cluster, tidak menghalangi jalan raya. */
export const HOME: [number, number, number] = [19, 0, 3];

const ASPHALT = "#5E636D";
const WALK = "#D9D4CB";

const HOME_CAR: Inst[] = [{ p: [5.1, 0.03, 2.4], s: [1, 1, 1], c: "#E8708F", r: Math.PI }];

export function Town() {
  const carG = useMemo(() => carGeos(), []);
  const sky = useSky();
  const night = sky.night;
  const cloudCol = skyColor(sky, "#FFFFFF", "#5E6690", "#FFB49A", 0.7);
  const xmas = useXmas();
  const geo = useMemo(() => {
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.5, 0);
    gableShape.lineTo(0.5, 0);
    gableShape.lineTo(0, 1);
    gableShape.closePath();
    const gable = new THREE.ExtrudeGeometry(gableShape, { depth: 1, bevelEnabled: false });
    gable.translate(0, 0, -0.5);
    gable.computeVertexNormals();
    const fronds = Array.from({ length: 7 }, (_, i) =>
      new THREE.BoxGeometry(0.42, 0.06, 2.4)
        .translate(0, 0, 1.2)
        .rotateX(0.5)
        .rotateY((i / 7) * Math.PI * 2)
    );
    fronds.push(new THREE.SphereGeometry(0.42, 8, 6) as unknown as THREE.BoxGeometry);
    const palm = mergeGeometries(fronds.map((g) => g.toNonIndexed()));
    return {
      box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
      gable,
      hip: new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0),
      trunk: new THREE.CylinderGeometry(0.16, 0.22, 1, 6).translate(0, 0.5, 0),
      palmTrunk: new THREE.CylinderGeometry(0.12, 0.2, 1, 6).translate(0, 0.5, 0),
      palm,
      crown: new THREE.IcosahedronGeometry(1, 0),
      puff: new THREE.SphereGeometry(1, 10, 8),
      dome: new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0),
    };
  }, []);

  /* ---------- tekstur kanvas kecil (tanpa file gambar) ---------- */
  const towerTex = useCanvasTex(
    64,
    128,
    (g) => {
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, 64, 128);
      for (let y = 5; y < 128; y += 12)
        for (let x = 4; x < 64; x += 15) {
          g.fillStyle = (x * 7 + y * 3) % 7 ? "#8FB0D3" : "#FFE6A8";
          g.fillRect(x, y, 11, 7);
        }
    },
    [],
    [1, 4]
  );
  const aptTex = useCanvasTex(
    64,
    64,
    (g) => {
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, 64, 64);
      for (let y = 6; y < 64; y += 16)
        for (let x = 5; x < 64; x += 18) {
          g.fillStyle = "#6F8FB2";
          g.fillRect(x, y, 12, 8);
          g.fillStyle = "#E9E4DA";
          g.fillRect(x - 1, y + 9, 14, 2);
        }
    },
    [],
    [1, 3]
  );
  const houseTex = useCanvasTex(
    128,
    64,
    (g) => {
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = "#3B4652";
      g.fillRect(12, 20, 26, 22);
      g.fillRect(90, 20, 26, 22);
      g.fillStyle = "#FFFFFF";
      g.fillRect(24, 20, 2, 22);
      g.fillRect(102, 20, 2, 22);
      g.fillStyle = "#B8322E";
      g.fillRect(56, 18, 16, 46);
      g.fillStyle = "#D9D9D9";
      g.fillRect(0, 58, 128, 6);
    },
    []
  );
  const rukoTex = useCanvasTex(
    64,
    128,
    (g) => {
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, 64, 128);
      for (const y of [10, 46]) {
        g.fillStyle = "#4B6A88";
        g.fillRect(8, y, 20, 24);
        g.fillRect(36, y, 20, 24);
      }
      g.fillStyle = "#9ED0EA";
      g.fillRect(6, 86, 52, 40);
      g.fillStyle = "#FFFFFF";
      g.fillRect(31, 86, 2, 40);
    },
    []
  );
  /* peta cahaya malam: dinding hitam, sebagian jendela menyala hangat */
  const lit = (i: number) => (i * 2654435761) % 100 < 62;
  const towerNight = useCanvasTex(
    64,
    128,
    (g) => {
      g.fillStyle = "#000000";
      g.fillRect(0, 0, 64, 128);
      let k = 0;
      for (let y = 5; y < 128; y += 12)
        for (let x = 4; x < 64; x += 15) {
          g.fillStyle = lit(k++) ? (k % 3 ? "#FFD27A" : "#CFE6FF") : "#0B1020";
          g.fillRect(x, y, 11, 7);
        }
    },
    [],
    [1, 4]
  );
  const aptNight = useCanvasTex(
    64,
    64,
    (g) => {
      g.fillStyle = "#000000";
      g.fillRect(0, 0, 64, 64);
      let k = 3;
      for (let y = 6; y < 64; y += 16)
        for (let x = 5; x < 64; x += 18) {
          g.fillStyle = lit(k++) ? "#FFCB73" : "#0B1020";
          g.fillRect(x, y, 12, 8);
        }
    },
    [],
    [1, 3]
  );
  const houseNight = useCanvasTex(
    128,
    64,
    (g) => {
      g.fillStyle = "#000000";
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = "#FFC56B";
      g.fillRect(12, 20, 26, 22);
      g.fillRect(90, 20, 26, 22);
      g.fillStyle = "#000000";
      g.fillRect(24, 20, 2, 22);
      g.fillRect(102, 20, 2, 22);
      g.fillStyle = "#3A1A10";
      g.fillRect(56, 18, 16, 46);
    },
    []
  );
  const rukoNight = useCanvasTex(
    64,
    128,
    (g) => {
      g.fillStyle = "#000000";
      g.fillRect(0, 0, 64, 128);
      for (const y of [10, 46]) {
        g.fillStyle = "#FFC977";
        g.fillRect(8, y, 20, 24);
        g.fillStyle = "#151A2A";
        g.fillRect(36, y, 20, 24);
      }
      g.fillStyle = "#FFE7B8";
      g.fillRect(6, 86, 52, 40);
    },
    []
  );

  const road = useCanvasTex(
    128,
    256,
    (g) => {
      g.fillStyle = ASPHALT;
      g.fillRect(0, 0, 128, 256);
      g.fillStyle = "#F2F2F2";
      for (const x of [31, 95]) g.fillRect(x, 0, 3, 110);
      g.fillStyle = "#F2C94C";
      g.fillRect(62, 0, 2, 256);
      g.fillRect(66, 0, 2, 256);
      g.fillStyle = "#E6E6E6";
      g.fillRect(0, 0, 4, 256);
      g.fillRect(124, 0, 4, 256);
    },
    [],
    [1, 26]
  );
  const paddy = useCanvasTex(
    64,
    64,
    (g) => {
      g.fillStyle = "#FFFFFF";
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = "rgba(0,0,0,.10)";
      for (let y = 0; y < 64; y += 8) g.fillRect(0, y, 64, 3);
      g.fillStyle = "rgba(120,90,40,.35)";
      g.fillRect(0, 0, 64, 2);
      g.fillRect(0, 0, 2, 64);
    },
    [],
    [3, 3]
  );
  const field = useCanvasTex(
    256,
    160,
    (g) => {
      g.fillStyle = "#6FBF5E";
      g.fillRect(0, 0, 256, 160);
      g.fillStyle = "#7DCB6A";
      for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 16, 160);
      g.strokeStyle = "#FFFFFF";
      g.lineWidth = 3;
      g.strokeRect(8, 8, 240, 144);
      g.beginPath();
      g.moveTo(128, 8);
      g.lineTo(128, 152);
      g.stroke();
      g.beginPath();
      g.arc(128, 80, 22, 0, Math.PI * 2);
      g.stroke();
    },
    []
  );
  const gateSign = (text: string, bg: string, fg: string) => (g: CanvasRenderingContext2D) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = fg;
    g.font = "700 58px Gloock, Georgia, serif";
    fitText(g, text, 256, 66, 470, 58);
  };
  const griya = useCanvasTex(512, 96, gateSign("GRIYA LUMELLE", "#F4EFE6", "#2E3440"), []);
  const pelangi = useCanvasTex(512, 96, gateSign("CLUSTER PELANGI", "#FFF6EA", "#9B2C5E"), []);
  const lumelleSign = useCanvasTex(512, 128, gateSign("Lumelle", "#9B2C5E", "#FFE7B0"), []);
  const mallSign = useCanvasTex(
    1024,
    160,
    (g) => {
      g.clearRect(0, 0, 1024, 160);
      g.shadowColor = "rgba(255,190,120,.9)";
      g.shadowBlur = 18;
      g.fillStyle = "#FFF4DF";
      g.font = "700 116px Gloock, Georgia, serif";
      fitText(g, "PLAZA KRIYA", 512, 118, 980, 116);
    },
    []
  );

  /* ---------- tata kota ---------- */
  const town = useMemo(() => {
    const r = rng(11);
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];

    const houses: Inst[] = [];
    const gables: Inst[] = [];
    const hips: Inst[] = [];
    const hedges: Inst[] = [];
    const palmsT: Inst[] = [];
    const palmsC: Inst[] = [];
    const trunks: Inst[] = [];
    const crowns: Inst[] = [];
    const cars: Inst[] = [];
    const ruko: Inst[] = [];
    const awnings: Inst[] = [];
    const apts: Inst[] = [];
    const towers: Inst[] = [];
    const roofs: Inst[] = [];
    const lamps: Inst[] = [];
    const carC = ["#E8708F", "#3E7CC2", "#F2A93B", "#FFFFFF", "#1E7C74", "#C9CED6", "#2B2F36"];
    const tree = (x: number, z: number, s: number, c?: string) => {
      trunks.push({ p: [x, 0, z], s: [s, 1.6 * s, s], c: "#8E5E3B" });
      crowns.push({ p: [x, 2.6 * s, z], s: [1.6 * s, 1.9 * s, 1.6 * s], c: c ?? pick(["#5DAA62", "#6DB86A", "#4E9A62", "#7DC273"]) });
    };
    const palm = (x: number, z: number, s = 1) => {
      palmsT.push({ p: [x, 0, z], s: [s, 5.2 * s, s], c: "#9C7A55", r: r() * 6 });
      palmsC.push({ p: [x, 5.2 * s, z], s: [s, s, s], c: pick(["#3F9A57", "#4DAA5E", "#2F8A4E"]), r: r() * 6 });
    };

    /* perumahan: baris rumah rapi menghadap jalan cluster */
    const cluster = (x0: number, x1: number, style: "griya" | "pelangi") => {
      const walls = style === "griya" ? ["#FFFFFF", "#F7F4EE", "#FFFFFF", "#F1EEE8"] : ["#FBE3E8", "#FFF1D6", "#DDF2EC", "#E6E1F7", "#DCEBFA"];
      const roofC = style === "griya" ? ["#3E4249", "#454B54", "#3A3F46"] : ["#D06A44", "#C2456E", "#2F7F78", "#D99A2B"];
      for (const sz of STREETS)
        for (const side of [-1, 1]) {
          const z = sz + side * 8.2;
          const face = side < 0 ? 0 : Math.PI; // depan rumah menghadap jalan
          for (let x = x0; x <= x1; x += 7.6) {
            const isHome = style === "griya" && Math.abs(x - HOME[0]) < 8 && Math.abs(z - HOME[2]) < 4;
            if (isHome) continue;
            const two = r() < 0.28;
            const w = 6;
            const h = two ? 6.2 : 3.6;
            const d = 7.2;
            const wall = pick(walls);
            houses.push({ p: [x, 0, z], s: [w, h, d], c: wall, r: face });
            if (style === "griya") gables.push({ p: [x, h, z], s: [w * 1.16, 2.2, d * 1.12], c: pick(roofC), r: face });
            else hips.push({ p: [x, h, z], s: [w * 1.22, 2.4, d * 1.18], c: pick(roofC), r: face });
            // pagar tanaman & palem di halaman depan
            const fz = z - side * 4.6;
            hedges.push({ p: [x - 2.2, 0, fz], s: [2.2, 0.8, 0.6], c: "#4F9E57" });
            if (r() < 0.55) palm(x + 2.4, fz + side * 0.6, 0.85 + r() * 0.3);
            if (r() < 0.35) cars.push({ p: [x + 1.2, 0.03, fz - side * 1.35], s: [1, 1, 1], c: pick(carC), r: face + Math.PI / 2 });
          }
        }
    };
    cluster(HOME[0] - 7.6, 74, "griya");
    cluster(-71, -18, "pelangi");

    /* ruko dua sisi jalan raya, menghadap jalan */
    const awnC = ["#E8708F", "#F2A93B", "#2F7F78", "#5B4BB5", "#3E7CC2", "#D06A44"];
    for (const sx of [-1, 1])
      for (let z = -46; z >= -70; z -= 6) {
        const x = ROAD_X + sx * 13;
        const face = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
        ruko.push({ p: [x, 0, z], s: [5.6, 10, 8], c: pick(["#FFFFFF", "#FFF1D6", "#E6F2F7", "#FBE3E8"]), r: face });
        awnings.push({ p: [x - sx * 4.4, 3.2, z], s: [1.4, 0.35, 5.2], c: pick(awnC) });
        roofs.push({ p: [x, 10, z], s: [5.8, 0.6, 8.2], c: "#E9E4DA" });
      }

    /* apartemen menengah di belakang ruko */
    for (const sx of [-1, 1])
      for (let z = -46; z >= -68; z -= 11) {
        const x = sx * (36 + r() * 6);
        if (sx < 0 && z < -50) continue; // sisi barat: sekolah & lapangan
        if (sx > 0 && z < -52) continue; // sisi timur: masjid
        apts.push({ p: [x, 0, z], s: [12, 16 + r() * 10, 9], c: pick(["#FFFFFF", "#F7EBDD", "#E4EEF6", "#F3E3EA"]) });
      }

    /* pencakar langit: hanya di sayap kota & di belakang mal */
    const glass = ["#CFE3F6", "#F7DCE6", "#E4DEF7", "#D6EFE7", "#FFFFFF", "#FCE9C8", "#BFD7EE"];
    for (const sx of [-1, 1])
      for (let x = 82; x <= 182; x += 22)
        for (let z = -50; z >= -220; z -= 24) {
          if (r() < 0.3) continue;
          const near = 1 - (x - 82) / 100;
          const h = 20 + r() * 40 + near * 22;
          towers.push({ p: [sx * (x + (r() - 0.5) * 3), 0, z + (r() - 0.5) * 3], s: [10 + r() * 3, h, 10 + r() * 3], c: pick(glass) });
        }
    // siluet kota di belakang mal: jarang & bertingkat supaya terasa luas, bukan tembok
    for (let x = -64; x <= 64; x += 26)
      for (let z = -205; z >= -265; z -= 30) {
        if (r() < 0.35) continue;
        towers.push({ p: [x + (r() - 0.5) * 8, 0, z], s: [11 + r() * 4, 30 + r() * 50, 11 + r() * 4], c: pick(glass) });
      }
    // taman & pepohonan di sela gedung supaya kota terasa hijau
    for (const sx of [-1, 1])
      for (let i = 0; i < 40; i++) tree(sx * (66 + r() * 120), -46 - r() * 170, 1.2 + r() * 0.8);

    /* boulevard menuju mal: palem & lampu taman, semuanya rendah */
    for (let z = 84; z > MALL_FRONT + 6; z -= 9) {
      for (const sx of [-1, 1]) {
        const x = ROAD_X + sx * 7.4;
        if (z < -74) palm(x, z, 1.15);
        else tree(x, z, 0.95, "#6DB86A");
        lamps.push({ p: [ROAD_X + sx * 6.4, 0, z + 4.5], s: [0.18, 5, 0.18], c: "#E9E4DA" });
      }
    }
    // pohon pembatas tiap cluster & jalan lingkar
    for (let x = -80; x <= 84; x += 8) {
      if (Math.abs(x - ROAD_X) < 10) continue;
      tree(x, 49, 1.05);
      tree(x, -33, 1.1);
    }
    for (let z = 48; z >= -32; z -= 8) {
      tree(84, z, 1.1);
      tree(-80, z, 1.1);
    }

    /* taman kota & danau di selatan */
    for (let i = 0; i < 60; i++) {
      const a = r() * Math.PI * 2;
      const d = 22 + r() * 10;
      tree(-44 + Math.cos(a) * d, 76 + Math.sin(a) * d * 0.6, 0.9 + r() * 0.8, pick(["#5DAA62", "#F2A3B8", "#7DC273", "#4E9A62"]));
    }
    for (let i = 0; i < 26; i++) tree(26 + (i % 7) * 7 + r() * 2, 64 + Math.floor(i / 7) * 7 + r() * 2, 1 + r() * 0.5, pick(["#5DAA62", "#F2A3B8", "#7DC273"]));

    /* parkiran depan mal (rendah, di kiri-kanan plaza) */
    for (const sx of [-1, 1])
      for (let x = 26; x <= 56; x += 3.2)
        for (const z of [-100, -107, -114])
          if (r() < 0.7) cars.push({ p: [sx * x, 0.05, z], s: [1, 1, 1], c: pick(carC) });

    /* hutan kecil & sawah di pinggir kota (rapi, berkelompok) */
    const groves: [number, number, number][] = [
      [125, 60, 26],
      [-130, 70, 28],
      [190, -60, 34],
      [-200, -40, 34],
      [110, 150, 30],
      [-120, 160, 30],
      [0, 175, 34],
    ];
    for (const [gx, gz, gr] of groves)
      for (let i = 0; i < 46; i++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * gr;
        tree(gx + Math.cos(a) * d, gz + Math.sin(a) * d, 1.3 + r() * 1.2, pick(["#4E9A62", "#3F8C55", "#5DAA62"]));
      }
    return { houses, gables, hips, hedges, palmsT, palmsC, trunks, crowns, cars, ruko, awnings, apts, towers, roofs, lamps };
  }, []);

  /* sirip LED pink fasad mal */
  const fins = useMemo(() => {
    const out: Inst[] = [];
    for (let x = 2; x <= 58; x += 1.6) out.push({ p: [x, 12.5, MALL_FRONT - 2.6], s: [0.35, 14 - (x / 58) * 4, 0.5], c: "#FF8CC0" });
    return out;
  }, []);

  const snowGables = useMemo(() => town.gables.map((g) => ({ ...g, c: "#F2F6FA" })), [town.gables]);
  const snowHips = useMemo(() => town.hips.map((g) => ({ ...g, c: "#F2F6FA" })), [town.hips]);
  const lampHeads = useMemo<Inst[]>(() => town.lamps.map((l) => ({ p: [l.p[0], l.s[1] - 0.05, l.p[2]], s: [0.7, 0.22, 0.7], c: "#FFF6DF" })), [town.lamps]);

  /* ---------- benda bergerak: mobil, pesawat, burung, awan ---------- */
  const traffic = useRef<THREE.InstancedMesh>(null);
  const trafficDark = useRef<THREE.InstancedMesh>(null);
  const trafficLights = useRef<THREE.InstancedMesh>(null);
  const lanes = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 18 }, (_, i) => ({
      x: ROAD_X + [-3.4, -1.2, 1.2, 3.4][i % 4],
      dir: i % 4 < 2 ? 1 : -1,
      z: 90 - r() * 200,
      v: 9 + r() * 6,
      c: ["#E8708F", "#3E7CC2", "#F2A93B", "#FFFFFF", "#1E7C74", "#5B4BB5"][i % 6],
    }));
  }, []);
  useLayoutEffect(() => {
    const m = traffic.current;
    if (!m) return;
    const col = new THREE.Color();
    lanes.forEach((l, i) => {
      m.setColorAt(i, col.set(l.c));
      trafficDark.current?.setColorAt(i, col.set("#262A33"));
      trafficLights.current?.setColorAt(i, col.set("#FFFFFF"));
    });
    for (const x of [m, trafficDark.current, trafficLights.current]) if (x?.instanceColor) x.instanceColor.needsUpdate = true;
  }, [lanes]);
  const planes = useRef<THREE.Group>(null);
  const birds = useRef<THREE.Group>(null);
  const clouds = useRef<THREE.Group>(null);
  const o3 = useMemo(() => new THREE.Object3D(), []);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const m = traffic.current;
    if (m) {
      lanes.forEach((l, i) => {
        l.z += l.dir * -l.v * dt;
        if (l.z < MALL_FRONT + 4) l.z = 90;
        if (l.z > 90) l.z = MALL_FRONT + 4;
        o3.position.set(l.x, 0.03, l.z);
        o3.scale.set(1, 1, 1);
        o3.rotation.set(0, l.dir === 1 ? 0 : Math.PI, 0);
        o3.updateMatrix();
        m.setMatrixAt(i, o3.matrix);
        trafficDark.current?.setMatrixAt(i, o3.matrix);
        trafficLights.current?.setMatrixAt(i, o3.matrix);
      });
      for (const x of [m, trafficDark.current, trafficLights.current]) if (x) x.instanceMatrix.needsUpdate = true;
    }
    if (planes.current)
      planes.current.children.forEach((p, i) => {
        const span = 900;
        p.position.x = ((((t * (36 + i * 10) + i * 400) % span) + span) % span) - span / 2;
        if (i % 2) p.position.x *= -1;
      });
    if (birds.current)
      birds.current.children.forEach((b, i) => {
        const a = t * 0.28 + i * 0.32;
        b.position.set(Math.cos(a) * (30 + (i % 3) * 3) + 6, 38 + Math.sin(t + i) * 1.5 + (i % 4), -20 + Math.sin(a) * 26);
        b.rotation.y = -a;
        const flap = Math.sin(t * 9 + i) * 0.6;
        (b.children[0] as THREE.Object3D).rotation.z = flap;
        (b.children[1] as THREE.Object3D).rotation.z = -flap;
      });
    if (clouds.current) clouds.current.position.x = ((t * 1.6) % 120) - 30;
  });

  const H = HOME;
  return (
    <group>
      {/* tanah, jalan raya 4 lajur, jalan lingkar & jalan cluster */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial color={xmas ? "#E8EFF3" : "#A6D896"} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X, 0.02, (95 + MALL_FRONT) / 2]}>
        <planeGeometry args={[9, 95 - MALL_FRONT]} />
        <meshStandardMaterial map={road} roughness={0.9} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X + sx * 6.4, 0.018, (95 + MALL_FRONT) / 2]}>
          <planeGeometry args={[3.6, 95 - MALL_FRONT]} />
          <meshStandardMaterial color={WALK} roughness={1} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.016, -40]}>
        <planeGeometry args={[8, 420]} />
        <meshStandardMaterial color={ASPHALT} roughness={0.9} />
      </mesh>
      {STREETS.map((z) => (
        <group key={z}>
          <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[(HOME[0] - 8 + 78) / 2 - 1, 0.015, z]}>
            <planeGeometry args={[5, 78 - HOME[0] + 10]} />
            <meshStandardMaterial color={ASPHALT} roughness={0.95} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[-44, 0.015, z]}>
            <planeGeometry args={[5, 66]} />
            <meshStandardMaterial color={ASPHALT} roughness={0.95} />
          </mesh>
        </group>
      ))}
      {/* jalan penghubung utara-selatan tiap cluster */}
      {[HOME[0] - 12, 78, -76, -12].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.014, 12]}>
          <planeGeometry args={[4.5, 60]} />
          <meshStandardMaterial color={ASPHALT} roughness={0.95} />
        </mesh>
      ))}

      <Instances geo={geo.box} items={town.houses} map={houseTex} rough={0.9} emap={night ? houseNight : null} />
      <Instances geo={geo.gable} items={xmas ? snowGables : town.gables} rough={0.6} flat />
      <Instances geo={geo.hip} items={xmas ? snowHips : town.hips} rough={0.6} flat />
      <Instances geo={geo.box} items={town.hedges} rough={1} />
      <Instances geo={geo.palmTrunk} items={town.palmsT} />
      <Instances geo={geo.palm} items={town.palmsC} flat rough={0.8} />
      <Instances geo={geo.trunk} items={town.trunks} />
      <Instances geo={geo.crown} items={town.crowns} flat />
      <CarFleet items={town.cars} />
      <Instances geo={geo.box} items={town.ruko} map={rukoTex} rough={0.8} emap={night ? rukoNight : null} />
      <Instances geo={geo.box} items={town.awnings} rough={0.7} />
      <Instances geo={geo.box} items={town.roofs} rough={0.9} />
      <Instances geo={geo.box} items={town.apts} map={aptTex} rough={0.8} emap={night ? aptNight : null} />
      <Instances geo={geo.box} items={town.towers} map={towerTex} rough={0.35} metal={0.15} emap={night ? towerNight : null} />
      <Instances geo={geo.box} items={town.lamps} rough={0.5} />
      <Instances key={night ? "ln" : "ld"} geo={geo.box} items={lampHeads} rough={0.4} emissive={night ? "#FFD98A" : undefined} glow={night ? 2.2 : 0} />

      {/* gapura perumahan */}
      {[
        { x: HOME[0] - 15, tex: griya, sx: 1 },
        { x: -12, tex: pelangi, sx: -1 },
      ].map(({ x, tex, sx }) =>
        [-1, 1].map((k) => (
          <group key={`${x}${k}`} position={[x, 0, 12 + k * 4.6]}>
            <mesh position={[0, 0.9, 0]}>
              <boxGeometry args={[2.2, 1.8, 3.6]} />
              <meshStandardMaterial color="#EDE7DC" roughness={0.9} />
            </mesh>
            <mesh position={[sx * -1.12, 1.05, 0]} rotation={[0, sx * -Math.PI / 2, 0]}>
              <planeGeometry args={[3.3, 0.62]} />
              <meshStandardMaterial map={tex} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.25, k * 2.2]}>
              <boxGeometry args={[2.4, 0.5, 0.8]} />
              <meshStandardMaterial color="#D9534F" roughness={0.9} />
            </mesh>
          </group>
        ))
      )}

      {/* rumah ruang kerja Lumelle: atap limas gelap, pagar pilar batu, carport pergola */}
      <group position={H}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[14.6, 13]} />
          <meshStandardMaterial color="#B5DFA2" />
        </mesh>
        <mesh position={[-1.2, 2.2, -1]}>
          <boxGeometry args={[9.2, 4.4, 7.6]} />
          <meshStandardMaterial color="#FAF7F2" roughness={0.9} />
        </mesh>
        <mesh position={[-1.2, 4.4 + 1.5, -1]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.86]}>
          <coneGeometry args={[7.4, 3, 4]} />
          <meshStandardMaterial color="#3B4048" roughness={0.6} flatShading />
        </mesh>
        <mesh position={[-1.2, 3.4 + 1.1, 2.9]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3.6, 2.2, 4]} />
          <meshStandardMaterial color="#3B4048" roughness={0.6} flatShading />
        </mesh>
        {/* pintu & jendela */}
        <mesh position={[-1.2, 1.2, 2.82]}>
          <planeGeometry args={[1.6, 2.4]} />
          <meshStandardMaterial color="#9B2C5E" />
        </mesh>
        {[-4.2, 1.8].map((x) => (
          <mesh key={x} position={[x, 2.1, 2.82]}>
            <planeGeometry args={[2.2, 1.6]} />
            <meshStandardMaterial color="#FFE7B0" emissive="#FFD27A" emissiveIntensity={0.55} />
          </mesh>
        ))}
        <mesh position={[-1.2, 4.95, 3.85]}>
          <planeGeometry args={[2.6, 0.65]} />
          <meshStandardMaterial map={lumelleSign} />
        </mesh>
        {/* carport + pergola putih */}
        <mesh position={[5.1, 0.03, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.2, 8.6]} />
          <meshStandardMaterial color="#C9C4BB" />
        </mesh>
        {[
          [6.9, 4.8],
          [6.9, -0.6],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 1.5, z]}>
            <boxGeometry args={[0.2, 3, 0.2]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[5.1, 3.05, -0.8 + i * 0.85]}>
            <boxGeometry args={[4.4, 0.12, 0.12]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
        <CarFleet items={HOME_CAR} />
        {/* pagar depan: pilar batu + pagar besi gelap */}
        {[-7.1, -3.6, 0.4, 3.0, 7.1].map((x) => (
          <mesh key={x} position={[x, 0.9, 6.3]}>
            <boxGeometry args={[0.7, 1.8, 0.7]} />
            <meshStandardMaterial color="#B9AE9C" roughness={1} />
          </mesh>
        ))}
        {[
          [-5.35, 3.1],
          [-1.6, 3.6],
        ].map(([x, w]) => (
          <group key={x} position={[x, 0, 6.3]}>
            <mesh position={[0, 0.35, 0]}>
              <boxGeometry args={[w, 0.7, 0.4]} />
              <meshStandardMaterial color="#D8CDBA" roughness={1} />
            </mesh>
            <mesh position={[0, 1.15, 0]}>
              <boxGeometry args={[w, 0.9, 0.06]} />
              <meshStandardMaterial color="#3A3F46" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[0, 0.95, -0.5]}>
              <boxGeometry args={[w - 0.2, 0.7, 0.7]} />
              <meshStandardMaterial color="#5BAA5E" roughness={1} />
            </mesh>
          </group>
        ))}
        <mesh position={[5.05, 0.9, 6.3]}>
          <boxGeometry args={[3.4, 1.6, 0.08]} />
          <meshStandardMaterial color="#E6E6E6" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* palem halaman & bunga benang */}
        <group position={[-6, 0, 3.6]}>
          <mesh position={[0, 3, 0]}>
            <cylinderGeometry args={[0.15, 0.24, 6, 6]} />
            <meshStandardMaterial color="#9C7A55" />
          </mesh>
          <mesh position={[0, 6, 0]} geometry={geo.palm} scale={1.2}>
            <meshStandardMaterial color="#3F9A57" flatShading />
          </mesh>
        </group>
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[-4 + k * 0.7, 0.35, 4.6]}>
            <sphereGeometry args={[0.35, 10, 8]} />
            <meshStandardMaterial color={["#E8708F", "#F2A93B", "#B9AEEB"][k]} roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* danau taman kota */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-44, 0.03, 76]} scale={[1, 0.6, 1]}>
        <circleGeometry args={[21, 40]} />
        <meshStandardMaterial color="#E8DCC0" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-44, 0.035, 76]} scale={[1, 0.6, 1]}>
        <circleGeometry args={[19, 40]} />
        <meshStandardMaterial color="#79C4E8" roughness={0.15} metalness={0.1} />
      </mesh>
      <mesh position={[-28, 0.3, 76]}>
        <boxGeometry args={[7, 0.3, 1.8]} />
        <meshStandardMaterial color="#B98A5E" />
      </mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[-52 + k * 7, 0.2, 72 + k * 3]} rotation={[0, k, 0]}>
          <boxGeometry args={[2.2, 0.5, 1]} />
          <meshStandardMaterial color={["#E8708F", "#F2A93B", "#FFFFFF"][k]} />
        </mesh>
      ))}

      {/* masjid berkubah (timur) */}
      <group position={[40, 0, -62]}>
        <mesh position={[0, 3.5, 0]}>
          <boxGeometry args={[16, 7, 16]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
        </mesh>
        <mesh position={[0, 7, 0]} geometry={geo.dome} scale={[6, 6.5, 6]}>
          <meshStandardMaterial color="#2F7F78" roughness={0.4} metalness={0.2} />
        </mesh>
        <mesh position={[9.5, 0, 6]} geometry={geo.cyl} scale={[0.9, 20, 0.9]}>
          <meshStandardMaterial color="#F7F1E8" />
        </mesh>
        <mesh position={[9.5, 20, 6]} geometry={geo.dome} scale={1.2}>
          <meshStandardMaterial color="#2F7F78" />
        </mesh>
      </group>

      {/* sekolah & lapangan bola (barat) */}
      <group position={[-38, 0, -60]}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[30, 18]} />
          <meshStandardMaterial map={field} roughness={1} />
        </mesh>
        <mesh position={[-22, 0, 0]} scale={[8, 8, 20]} geometry={geo.box}>
          <meshStandardMaterial color="#FFF1D6" map={aptTex} />
        </mesh>
        <mesh position={[-22, 8, 0]} scale={[8.6, 0.8, 20.6]} geometry={geo.box}>
          <meshStandardMaterial color="#D06A44" />
        </mesh>
      </group>

      {/* ============ Mal "Plaza Kriya": kaca, sirip LED pink, kanopi melengkung ============ */}
      <group position={[0, 0, MALL_Z]}>
        {/* podium */}
        <mesh position={[0, 5, 0]}>
          <boxGeometry args={[124, 10, 56]} />
          <meshStandardMaterial color="#F5F1EA" roughness={0.7} emissive="#FFF5EA" emissiveIntensity={0.12} />
        </mesh>
        {/* badan kaca atas */}
        <mesh position={[0, 19.5, -2]}>
          <boxGeometry args={[116, 19, 50]} />
          <meshStandardMaterial color="#A9CFEA" roughness={0.08} metalness={0.55} emissive="#CFE9FF" emissiveIntensity={0.22} />
        </mesh>
        {/* pita putih melengkung di tepi atap */}
        <mesh position={[0, 29.4, -2]}>
          <boxGeometry args={[119, 1.2, 53]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
        </mesh>
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 59.5, 29.4, -2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.6, 0.6, 53, 12]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
        {/* garis lantai kaca */}
        {[14, 19, 24].map((y) => (
          <mesh key={y} position={[0, y, 23.05]}>
            <boxGeometry args={[116.2, 0.25, 0.2]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
        {/* etalase kaca hangat di podium */}
        <mesh position={[0, 4.4, 28.05]}>
          <planeGeometry args={[110, 6.6]} />
          <meshStandardMaterial color="#FFE2B3" emissive="#FFC979" emissiveIntensity={night ? 1.5 : 0.45} roughness={0.2} />
        </mesh>
        {Array.from({ length: 23 }, (_, i) => (
          <mesh key={i} position={[-55 + i * 5, 4.4, 28.15]}>
            <boxGeometry args={[0.25, 6.8, 0.2]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
        {/* kanopi melengkung + tiang V */}
        <mesh position={[0, 10.2, 30]} geometry={geo.cyl} scale={[26, 0.9, 8]}>
          <meshStandardMaterial color="#FFFFFF" roughness={0.35} emissive="#FFF2DE" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 10.15, 30]} rotation={[-Math.PI / 2, 0, 0]} scale={[25, 7.6, 1]}>
          <circleGeometry args={[1, 48]} />
          <meshBasicMaterial color="#FFE3B5" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        {[-14, 14].map((x) => (
          <group key={x} position={[x, 0, 34]}>
            {[-1, 1].map((k) => (
              <mesh key={k} position={[k * 2, 5.1, 0]} rotation={[0, 0, k * 0.36]}>
                <boxGeometry args={[0.8, 10.8, 0.8]} />
                <meshStandardMaterial color="#F7F4EE" roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[0, 12.4, 33.2]}>
          <planeGeometry args={[30, 4.6]} />
          <meshBasicMaterial map={mallSign} transparent toneMapped={false} />
        </mesh>
        {/* nama di puncak gedung */}
        <mesh position={[-28, 26.2, 23.2]}>
          <planeGeometry args={[40, 6]} />
          <meshBasicMaterial map={mallSign} transparent toneMapped={false} />
        </mesh>
        {/* plaza depan, air mancur, taman */}
        <mesh position={[0, 0.025, 42]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[124, 26]} />
          <meshStandardMaterial color="#E7E1D6" roughness={0.9} />
        </mesh>
        {[-26, 26].map((x) => (
          <group key={x} position={[x, 0, 46]}>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[4.2, 4.6, 1, 28]} />
              <meshStandardMaterial color="#F7F1E8" />
            </mesh>
            <mesh position={[0, 1.02, 0]}>
              <cylinderGeometry args={[3.8, 3.8, 0.1, 28]} />
              <meshStandardMaterial color="#79C4E8" roughness={0.1} />
            </mesh>
            <mesh position={[0, 2.2, 0]}>
              <coneGeometry args={[0.8, 2.6, 12]} />
              <meshStandardMaterial color="#DDF3FF" transparent opacity={0.75} />
            </mesh>
          </group>
        ))}
        {[-44, -36, 36, 44].map((x) => (
          <mesh key={x} position={[x, 0.45, 40]}>
            <boxGeometry args={[6, 0.9, 10]} />
            <meshStandardMaterial color="#5DAA62" roughness={1} />
          </mesh>
        ))}
      </group>
      <Instances geo={geo.box} items={fins} emissive="#FF4F9E" glow={2.2} rough={0.4} />

      {/* sawah bertingkat & bukit di kejauhan */}
      {[
        [150, 20, "#B6E08A"],
        [160, 110, "#9BD17A"],
        [-165, 20, "#B6E08A"],
        [-160, 110, "#C7E89A"],
        [60, 140, "#9BD17A"],
        [-60, 140, "#B6E08A"],
      ].map(([x, z, c], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, (i % 3) * 0.12]} position={[x as number, 0.02, z as number]}>
          <planeGeometry args={[64, 44]} />
          <meshStandardMaterial map={paddy} color={c as string} roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const d = 330 + (i % 3) * 30;
        return (
          <mesh key={i} position={[Math.cos(a) * d, -16, -60 + Math.sin(a) * d]} scale={[70 + (i % 4) * 14, 44 + (i % 3) * 12, 52]} geometry={geo.puff}>
            <meshStandardMaterial color={i % 2 ? "#8CCB84" : "#A6D98E"} roughness={1} flatShading />
          </mesh>
        );
      })}

      {/* lalu lintas */}
      <instancedMesh ref={traffic} args={[carG.body, undefined, lanes.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.32} metalness={0.25} />
      </instancedMesh>
      <instancedMesh ref={trafficDark} args={[carG.dark, undefined, lanes.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.25} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={trafficLights} args={[carG.lights, undefined, lanes.length]} frustumCulled={false}>
        {night ? <meshBasicMaterial key="n" vertexColors toneMapped={false} /> : <meshStandardMaterial key="d" roughness={0.4} vertexColors />}
      </instancedMesh>

      {/* pesawat melintas */}
      <group ref={planes}>
        {[
          [0, 118, -40, 0],
          [0, 132, -190, 1],
        ].map(([x, y, z, k]) => (
          <group key={k} position={[x, y, z]} rotation={[0, k ? Math.PI : 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[1, 12, 4, 10]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
            </mesh>
            <mesh>
              <boxGeometry args={[3, 0.25, 17]} />
              <meshStandardMaterial color="#E9EEF5" />
            </mesh>
            <mesh position={[-6.4, 1.6, 0]}>
              <boxGeometry args={[2, 3, 0.25]} />
              <meshStandardMaterial color="#9B2C5E" />
            </mesh>
            <mesh position={[-6.4, 0.4, 0]}>
              <boxGeometry args={[1.6, 0.2, 6]} />
              <meshStandardMaterial color="#E9EEF5" />
            </mesh>
            <mesh position={[-36, 0, 0]}>
              <boxGeometry args={[56, 0.5, 0.5]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.45} />
            </mesh>
          </group>
        ))}
      </group>

      {/* kawanan burung */}
      <group ref={birds}>
        {Array.from({ length: 11 }, (_, i) => (
          <group key={i}>
            <mesh position={[0, 0, -0.45]}>
              <boxGeometry args={[0.12, 0.04, 0.9]} />
              <meshStandardMaterial color="#3A3F46" />
            </mesh>
            <mesh position={[0, 0, 0.45]}>
              <boxGeometry args={[0.12, 0.04, 0.9]} />
              <meshStandardMaterial color="#3A3F46" />
            </mesh>
          </group>
        ))}
      </group>

      {sky.k > 0.3 && <NightSky k={sky.k} />}
      {xmas && (
        <group>
          <Snow box={[-70, 70, 90, -70, 70]} count={700} size={0.55} speed={1.4} follow />
          {[-16, 16].map((x) => (
            <ChristmasTree key={x} position={[x, 0, MALL_FRONT + 11]} scale={5} />
          ))}
          <LightString from={[-60, 10.6, MALL_FRONT + 0.4]} to={[60, 10.6, MALL_FRONT + 0.4]} count={70} sag={0.6} size={0.28} />
          <ChristmasTree position={[HOME[0] - 6.2, 0, HOME[2] + 4.6]} scale={1.3} />
        </group>
      )}

      {/* awan */}
      <group ref={clouds}>
        {[
          [-60, 84, -20],
          [40, 92, -70],
          [-20, 98, -130],
          [80, 86, 20],
          [-110, 90, -90],
          [120, 96, -160],
        ].map(([x, y, z], i) => (
          <group key={i} position={[x, y, z]}>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} position={[k * 4 - 6, Math.sin(k * 2) * 1.2, (k % 2) * 2]} scale={4 + (k % 3)} geometry={geo.puff}>
                <meshStandardMaterial color={cloudCol} roughness={1} emissive="#FFFFFF" emissiveIntensity={0.25 - 0.22 * sky.k} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
