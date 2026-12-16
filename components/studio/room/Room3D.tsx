"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { CameraControls, CameraControlsImpl, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { Lock, Moon, Store, Sun } from "lucide-react";
import { navList, type StationKey } from "../nav";
import { useT } from "@/components/common/Lang";
import { SPOTS, ROOM, DOOR, BED, EXTRA_BLOCKS, WALK_ZONES, SIDE_BLOCKS, SIDE_ROOMS, ROOM_H2, DOOR_H, corners, center, type Vec } from "./layout";
import { Avatar, avatar, doorAnim, sleep, setSleep, useSleep } from "./Avatar";
import { useCamView, getCamView, setCamView } from "@/lib/client/camview";
import { SideRooms } from "./rooms";
import {
  RoomShell,
  WebsiteDesk,
  WallCalendar,
  Corkboard,
  ProductShelf,
  PricingDesk,
  MoneyCorner,
  StorageCabinet,
  TeamLockers,
  TravelDoor,
  FrontWall,
  Lounge,
  TeamTable,
  CozyCorner,
  Padlock,
} from "./objects";
import { Fox, grab } from "./Fox";
import { play } from "@/lib/client/sfx";
import { useSky, skyColor, skyNum, useXmas } from "@/lib/client/daynight";
import { ChristmasTree, Gifts, LightString, Wreath, Snow } from "@/components/world/xmas";

export type Insets = { top: number; right: number; bottom: number; left: number };
export type MoveInput = { f: number; s: number };

type Props = {
  focus: StationKey | null;
  mode: "lihat" | "jalan";
  locked: StationKey[];
  hiddenStations?: StationKey[];
  onPick: (k: StationKey) => void;
  paused: boolean;
  insets: Insets;
  move: React.RefObject<MoveInput>;
  notes: number;
  quality: "low" | "high";
  /** Dipasang di halaman lain (Beranda): roda mouse & sentuhan tetap menggulir halaman. */
  embed?: boolean;
  /** Pintu diklik: pergi ke toko (animasi terbang). */
  onTravel?: () => void;
  /** Bertambah tiap pulang dari mall: adegan masuk lewat pintu diputar lagi. */
  replayIntro?: number;
  /** Bertambah tiap tombol "pergi ke toko" di luar ruangan ditekan: karakter keluar pintu dulu. */
  exitRequest?: number;
};

const STATION_MESH: Record<StationKey, React.FC<{ notes?: number }>> = {
  website: WebsiteDesk,
  ringkasan: WallCalendar,
  pesanan: ({ notes }) => <Corkboard notes={notes} />,
  produk: ProductShelf,
  harga: PricingDesk,
  keuangan: MoneyCorner,
  persediaan: StorageCabinet,
  pengguna: TeamLockers,
  tugas: TeamTable,
  pengaturan: CozyCorner,
};

const v3 = (v: Vec) => new THREE.Vector3(...v);

/* ---------- Hitung jarak kamera supaya semua titik muat di area bebas layar ---------- */
function applyOffset(cam: THREE.PerspectiveCamera, W: number, H: number, ins: Insets) {
  const dx = ins.left - ins.right;
  const dy = ins.top - ins.bottom;
  const fw = W + Math.abs(dx);
  const fh = H + Math.abs(dy);
  cam.setViewOffset(fw, fh, dx >= 0 ? 0 : -dx, dy >= 0 ? 0 : -dy, W, H);
  cam.updateProjectionMatrix();
}

function fitDistance(points: THREE.Vector3[], target: THREE.Vector3, dir: THREE.Vector3, fov: number, W: number, H: number, ins: Insets, pad = 18) {
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.05, 300);
  applyOffset(cam, W, H, ins);
  const p = new THREE.Vector3();
  const ok = (d: number) => {
    cam.position.copy(target).addScaledVector(dir, d);
    cam.lookAt(target);
    cam.updateMatrixWorld();
    for (const pt of points) {
      p.copy(pt).project(cam);
      if (p.z > 1) return false;
      const x = ((p.x + 1) / 2) * W;
      const y = ((1 - p.y) / 2) * H;
      if (x < ins.left + pad || x > W - ins.right - pad || y < ins.top + pad || y > H - ins.bottom - pad) return false;
    }
    return true;
  };
  let lo = 0.5;
  let hi = 90;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

/* ---------- Kamera: mode lihat (terbang ke benda) ---------- */
function ViewRig({ focus, insets, enabled, embed }: { focus: StationKey | null; insets: Insets; enabled: boolean; embed?: boolean }) {
  const ref = useRef<CameraControls>(null);
  const { size, camera } = useThree();
  const token = useRef(0);

  useEffect(() => {
    applyOffset(camera as THREE.PerspectiveCamera, size.width, size.height, insets);
  }, [camera, size.width, size.height, insets]);

  useEffect(() => {
    const c = ref.current;
    if (!c || !embed) return;
    const A = CameraControlsImpl.ACTION;
    c.mouseButtons.wheel = A.NONE;
    c.mouseButtons.right = A.NONE;
    c.mouseButtons.middle = A.NONE;
    c.touches.one = A.NONE;
    c.touches.two = A.NONE;
    c.touches.three = A.NONE;
  }, [embed]);

  useEffect(() => {
    const c = ref.current;
    if (!c || !enabled) return;
    const my = ++token.current;
    const W = size.width;
    const H = size.height;
    const cam = camera as THREE.PerspectiveCamera;
    let target: THREE.Vector3;
    let dir: THREE.Vector3;
    let points: THREE.Vector3[];
    if (focus && focus !== "ringkasan") {
      const s = SPOTS[focus];
      target = v3(center(s.box));
      dir = v3(s.dir).normalize();
      points = corners(s.box).map(v3);
    } else {
      const all = Object.values(SPOTS).flatMap((s) => corners(s.box));
      const box = new THREE.Box3().setFromPoints(all.map(v3));
      target = box.getCenter(new THREE.Vector3());
      target.y = 1.2;
      const freeAspect = Math.max(0.3, (W - insets.left - insets.right) / Math.max(1, H - insets.top - insets.bottom));
      const t = THREE.MathUtils.clamp((freeAspect - 0.55) / (1.7 - 0.55), 0, 1);
      dir = new THREE.Vector3().lerpVectors(new THREE.Vector3(0.02, 1.55, 1), new THREE.Vector3(0.16, 0.6, 1), t).normalize();
      // Layar HP tegak: pandang lebih dari atas supaya lantai kosong di depan tidak memenuhi layar
      if (freeAspect < 0.75) {
        const tall = THREE.MathUtils.clamp((0.75 - freeAspect) / 0.3, 0, 1);
        dir = new THREE.Vector3().lerpVectors(dir, new THREE.Vector3(0, 2.8, 1).normalize(), tall).normalize();
        target.z -= 1.0 * tall;
      }
      points = all.map(v3);
    }
    const d = fitDistance(points, target, dir, cam.fov, W, H, insets, focus ? 24 : 12);
    const pos = target.clone().addScaledVector(dir, d);
    // Jangan menembus dinding saat fokus ke benda di dinding samping
    pos.x = THREE.MathUtils.clamp(pos.x, -ROOM.x + 0.3, ROOM.x - 0.3);
    c.minAzimuthAngle = -Infinity;
    c.maxAzimuthAngle = Infinity;
    c.minPolarAngle = 0;
    c.maxPolarAngle = Math.PI;
    c.minDistance = 0.1;
    c.maxDistance = 200;
    if (handoff.look) {
      // lanjut mulus dari akhir adegan masuk
      void c.setLookAt(cam.position.x, cam.position.y, cam.position.z, handoff.look.x, handoff.look.y, handoff.look.z, false);
      handoff.look = null;
    }
    void c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, true).then(() => {
      if (token.current !== my) return;
      const az = Math.atan2(dir.x, dir.z);
      const polar = Math.acos(THREE.MathUtils.clamp(dir.y, -1, 1));
      c.minAzimuthAngle = az - 0.5;
      c.maxAzimuthAngle = az + 0.5;
      c.minPolarAngle = Math.max(0.15, polar - 0.35);
      c.maxPolarAngle = Math.min(1.45, polar + 0.2);
      c.minDistance = d * 0.55;
      c.maxDistance = d * 1.25;
    });
  }, [focus, insets, size.width, size.height, camera, enabled]);

  return (
    <CameraControls
      ref={ref}
      enabled={enabled}
      makeDefault
      smoothTime={0.55}
      draggingSmoothTime={0.12}
      truckSpeed={0}
      dollySpeed={0.4}
    />
  );
}

/* ---------- Kamera: mode jalan (WASD/panah, seret untuk menoleh) ---------- */
/* ---------- Dekorasi mode Natal di ruang tamu ---------- */
const XMAS_TREE: Vec = [7.0, 0, -5.15];
const XMAS_TREE_BLOCK: [number, number, number] = [7.0, -5.15, 1.0];

function RoomXmas({ quality }: { quality: "high" | "low" }) {
  return (
    <group>
      <ChristmasTree position={XMAS_TREE} scale={1.05} />
      <Gifts position={XMAS_TREE} scale={0.95} />
      <LightString from={[-7.8, 5.75, ROOM.zBack + 0.12]} to={[7.8, 5.75, ROOM.zBack + 0.12]} count={44} sag={0.28} />
      <LightString from={[-ROOM.x + 0.08, 5.55, ROOM.zBack + 0.2]} to={[-ROOM.x + 0.08, 5.55, 4.6]} count={30} sag={0.25} />
      <LightString from={[ROOM.x - 0.08, 5.55, ROOM.zBack + 0.2]} to={[ROOM.x - 0.08, 5.55, 4.6]} count={30} sag={0.25} />
      <Wreath position={[DOOR.center[0] - 0.06, 1.75, DOOR.center[2] + 1.05]} rotation={[0, -Math.PI / 2, 0]} scale={0.6} />
      <Snow box={[-ROOM.x, ROOM.x, 6.5, ROOM.zBack, ROOM.zFront]} count={quality === "high" ? 380 : 220} size={0.07} speed={0.8} />
    </group>
  );
}

/** Ruang yang boleh ditempati kamera orang ketiga: x0, x1, z0, z1, tinggi plafon. */
const CAM_ZONES: [number, number, number, number, number][] = (() => {
  const m = 0.15;
  const z: [number, number, number, number, number][] = [[-ROOM.x + m, ROOM.x - m, ROOM.zBack + m, ROOM.zFront - m, ROOM.h - 0.4]];
  for (const r of SIDE_ROOMS) {
    const [x0, x1, z0, z1] = r.box;
    z.push([x0 + m, x1 - m, z0 + m, z1 - m, ROOM_H2 - 0.25]);
    const d = r.door;
    if (d.axis === "x") z.push([d.at - 0.6, d.at + 0.6, d.from + 0.12, d.to - 0.12, DOOR_H - 0.15]);
    else z.push([d.from + 0.12, d.to - 0.12, d.at - 0.6, d.at + 0.6, DOOR_H - 0.15]);
  }
  return z;
})();
const camOk = (x: number, y: number, z: number) => CAM_ZONES.some(([x0, x1, z0, z1, h]) => x >= x0 && x <= x1 && z >= z0 && z <= z1 && y <= h);

const HEAD_Y = 1.32;
const CAM_DIST = 3.0;

/** Layar tegak (HP) butuh kamera sedikit lebih jauh supaya karakter tidak memenuhi layar. */
function chaseDist(aspect: number, base = CAM_DIST) {
  return base + (aspect < 1 ? (1 - aspect) * 3.2 : 0);
}

/** Posisi kamera orang ketiga di belakang karakter, didekatkan bila menabrak dinding. */
function chaseCam(out: THREE.Vector3, ax: number, az: number, yaw: number, pitch: number, dist = CAM_DIST) {
  const cp = Math.cos(pitch);
  const fx = -Math.sin(yaw) * cp;
  const fy = Math.sin(pitch);
  const fz = -Math.cos(yaw) * cp;
  const ty = HEAD_Y + 0.25;
  for (let d = dist; d >= 0.55; d -= 0.08) {
    out.set(ax - fx * d, ty - fy * d, az - fz * d);
    if (camOk(out.x, out.y, out.z)) return out;
  }
  return out.set(ax - fx * 0.55, ty - fy * 0.55, az - fz * 0.55);
}

/* ---------- Kamera: mode jalan orang ketiga (WASD/panah, seret untuk memutar kamera) ---------- */
/* ---------- Tidur di ranjang kamar ---------- */
/** Karakter berada di kamar tidur (tombol tidur hanya muncul di sini). */
const inBedroom = () => avatar.x < -8.2 && avatar.z > 0.8 && avatar.z < 6.4;

/** Mulai tidur: jalan ke samping ranjang dulu (lewat kaki ranjang bila perlu). */
export function requestSleep() {
  if (sleep.phase !== "awake" || !inBedroom()) return;
  play("click");
  setSleep("going");
}
export function requestWake() {
  if (sleep.phase === "asleep" || sleep.phase === "lying") setSleep("rising");
}
/** Langsung bangun tanpa animasi (ganti ke POV / keluar mode jalan). */
function wakeNow() {
  if (sleep.phase === "awake") return;
  avatar.x = BED.side[0];
  avatar.z = BED.side[1];
  avatar.y = 0;
  avatar.lie = 0;
  avatar.speed = 0;
  setSleep("awake");
}

/** Satu langkah adegan tidur. Mengembalikan true saat karakter selesai bangun. */
function sleepStep(dt: number, st: React.RefObject<{ t: number; path: [number, number][]; from: [number, number] }>) {
  const S = st.current;
  if (sleep.phase === "going") {
    if (!S.path.length) {
      // dari sisi lain ranjang: memutar lewat kaki ranjang
      S.path = avatar.z < 4.7 && avatar.x < -11.0 ? [[-10.85, avatar.z], [-10.85, BED.side[1]], BED.side] : avatar.z < 4.7 ? [[avatar.x, BED.side[1]], BED.side] : [BED.side];
    }
    const [tx, tz] = S.path[0];
    const dx = tx - avatar.x;
    const dz = tz - avatar.z;
    const d = Math.hypot(dx, dz);
    const step = 1.9 * dt;
    if (d <= step) {
      avatar.x = tx;
      avatar.z = tz;
      S.path.shift();
      if (!S.path.length) {
        S.t = 0;
        avatar.speed = 0;
        avatar.yaw = -Math.PI / 2; // kepala ke arah kepala ranjang
        setSleep("lying");
        play("pat");
      }
    } else {
      avatar.x += (dx / d) * step;
      avatar.z += (dz / d) * step;
      avatar.yaw = Math.atan2(-dx, -dz);
      avatar.speed = 1.9;
    }
    return false;
  }
  if (sleep.phase === "lying" || sleep.phase === "rising") {
    const up = sleep.phase === "lying";
    S.t = THREE.MathUtils.clamp(S.t + (up ? dt : -dt) / 1.3, 0, 1);
    const e = ease(S.t);
    // naik sedikit lalu rebah ke kasur
    avatar.x = THREE.MathUtils.lerp(BED.side[0], BED.lie[0], e);
    avatar.z = THREE.MathUtils.lerp(BED.side[1], BED.lie[1], e);
    avatar.y = BED.y * ease(seg(S.t, 0, 0.7)) + Math.sin(Math.PI * seg(S.t, 0, 0.7)) * 0.12;
    avatar.lie = ease(seg(S.t, 0.25, 1));
    avatar.yaw = -Math.PI / 2;
    avatar.shown = THREE.MathUtils.lerp(avatar.shown, -Math.PI / 2, Math.min(1, dt * 8));
    if (up && S.t >= 1) setSleep("asleep");
    if (!up && S.t <= 0) {
      avatar.y = 0;
      avatar.lie = 0;
      avatar.yaw = 0;
      S.path = [];
      setSleep("awake");
      return true;
    }
  }
  return false;
}

/** Tombol "Tidur" / "Bangun" di atas ranjang (hanya orang ketiga, saat karakter di kamar tidur). */
function BedButtonProjector({ el }: { el: React.RefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const e = el.current;
    if (!e) return;
    v.set(...BED.label);
    if (sleep.phase === "asleep") v.y = 1.95;
    v.project(camera);
    const x = THREE.MathUtils.clamp(((v.x + 1) / 2) * size.width, 70, size.width - 70);
    const y = THREE.MathUtils.clamp(((1 - v.y) / 2) * size.height, 80, size.height - 90);
    e.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    e.dataset.behind = v.z > 1 || !inBedroom() ? "1" : "0";
  });
  return null;
}

function WalkRig({ move, insets }: { move: React.RefObject<MoveInput>; insets: Insets }) {
  const { camera, gl, size } = useThree();
  const yaw = useRef(avatar.yaw);
  const pitch = useRef(-0.3);
  const keys = useRef<Record<string, boolean>>({});
  const stepT = useRef(0);
  const sleepT = useRef({ t: 0, path: [] as [number, number][], from: [0, 0] as [number, number] });
  const look = useRef<number | null>(null);
  const want = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const camView = useCamView();
  const pov = camView === "pertama";
  const xmasOn = useXmas();
  const blocks = useMemo(
    () => [...Object.values(SPOTS).flatMap((s) => s.block ?? []), ...EXTRA_BLOCKS, ...SIDE_BLOCKS, ...(xmasOn ? [XMAS_TREE_BLOCK] : [])],
    [xmasOn]
  );

  useEffect(() => {
    applyOffset(camera as THREE.PerspectiveCamera, size.width, size.height, insets);
  }, [camera, size.width, size.height, insets]);

  useEffect(() => {
    // alat uji: posisi kamera bisa dibaca hanya jika mode debug dinyalakan di perangkat ini
    if (localStorage.getItem("lumelle_debug") === "1")
      Object.assign(window, { __cam: camera, __avatar: avatar, __walkYaw: (y: number, p?: number) => ((yaw.current = y), p !== undefined && (pitch.current = p)) });
  }, [camera]);

  useEffect(() => {
    // ganti sudut pandang: tetap menghadap arah yang sama
    pitch.current = pov ? -0.08 : -0.3;
    avatar.hide = pov;
    if (pov) wakeNow();
    return () => {
      avatar.hide = false;
    };
  }, [pov]);

  useEffect(() => {
    // kamera mulai tepat di belakang karakter (atau di matanya saat POV)
    avatar.walking = true;
    yaw.current = avatar.shown;
    pitch.current = getCamView() === "pertama" ? -0.08 : -0.3;
    avatar.wave = 0;
    const el = gl.domElement;
    // Hanya satu jari/kursor yang boleh memutar kamera. Jari lain (mis. di tombol arah) diabaikan.
    let lx = 0;
    let ly = 0;
    const down = (e: PointerEvent) => {
      if (look.current !== null) return;
      look.current = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
    };
    const mv = (e: PointerEvent) => {
      if (e.pointerId !== look.current) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      if (grab.active) return;
      const k = e.pointerType === "mouse" ? 0.0042 : Math.max(0.008, 3.4 / Math.max(320, window.innerWidth));
      if (Math.abs(dx) > 120 || Math.abs(dy) > 120) return; // lompatan aneh: abaikan
      yaw.current -= dx * k;
      if (getCamView() === "pertama") pitch.current = THREE.MathUtils.clamp(pitch.current - dy * k * 0.8, -0.9, 0.7);
      else pitch.current = THREE.MathUtils.clamp(pitch.current - dy * k * 0.7, -1.05, 0.12);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId === look.current) look.current = null;
    };
    const kd = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (k === "v" && !e.repeat) {
        // tombol V: ganti orang ketiga <-> orang pertama
        setCamView(getCamView() === "pertama" ? "ketiga" : "pertama");
        play("toggle");
        return;
      }
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        keys.current[k] = true;
        e.preventDefault();
      }
    };
    const ku = (e: KeyboardEvent) => (keys.current[e.key.toLowerCase()] = false);
    const blur = () => (keys.current = {});
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    window.addEventListener("blur", blur);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("blur", blur);
      avatar.speed = 0;
      avatar.walking = false;
      wakeNow();
    };
  }, [camera, gl]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const k = keys.current;
    let f = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) + (move.current?.f ?? 0);
    let s = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + (move.current?.s ?? 0);
    f = THREE.MathUtils.clamp(f, -1, 1);
    s = THREE.MathUtils.clamp(s, -1, 1);
    const mag = Math.min(1, Math.hypot(f, s));
    const speed = 2.6;
    if (sleep.phase !== "awake") {
      // tidur di ranjang: karakter dikendalikan adegan, kamera menatap ranjang
      if (sleep.phase === "asleep" && mag > 0.3) setSleep("rising");
      if (sleepStep(dt, sleepT)) {
        // selesai bangun: kamera kembali ke belakang bahu, menghadap arah kamera sekarang
        camera.getWorldDirection(lookAt);
        yaw.current = Math.atan2(-lookAt.x, -lookAt.z);
        avatar.yaw = yaw.current;
      }
      if (sleep.phase === "going") {
        stepT.current += dt;
        if (stepT.current > 0.42) {
          stepT.current = 0;
          play("step");
        }
      } else {
        const asp = size.width / size.height;
        const dist = 3.3 + Math.max(0, 1 - asp) * 1.6;
        want.set(2.4, 1.5, 1.6).normalize().multiplyScalar(dist).add(lookAt.set(...BED.look));
        want.x = Math.min(want.x, -8.35);
        want.z = Math.min(want.z, 6.1);
        camera.position.lerp(want, 1 - Math.exp(-dt * 2.2));
        lookAt.set(...BED.look);
        camera.lookAt(lookAt);
        return;
      }
    } else if (mag > 0.05 && !grab.active) {
      // arah jalan mengikuti arah kamera; karakter berbalik menghadap arah jalan
      const fx = -Math.sin(yaw.current);
      const fz = -Math.cos(yaw.current);
      const dx = fx * f + -fz * s;
      const dz = fz * f + fx * s;
      const len = Math.hypot(dx, dz) || 1;
      let nx = avatar.x + (dx / len) * mag * speed * dt;
      let nz = avatar.z + (dz / len) * mag * speed * dt;
      avatar.yaw = pov ? yaw.current : Math.atan2(-dx, -dz);
      const ox = avatar.x;
      const oz = avatar.z;
      const inside = (x: number, z: number) => WALK_ZONES.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
      if (!inside(nx, nz)) {
        if (inside(nx, oz)) nz = oz;
        else if (inside(ox, nz)) nx = ox;
        else {
          nx = ox;
          nz = oz;
        }
      }
      for (const [bx, bz, r] of blocks) {
        const ddx = nx - bx;
        const ddz = nz - bz;
        const dist = Math.hypot(ddx, ddz);
        if (dist < r) {
          nx = bx + (ddx / (dist || 1)) * r;
          nz = bz + (ddz / (dist || 1)) * r;
        }
      }
      if (!inside(nx, nz)) {
        nx = ox;
        nz = oz;
      }
      const moved = Math.hypot(nx - ox, nz - oz);
      avatar.x = nx;
      avatar.z = nz;
      avatar.speed = moved / Math.max(dt, 1e-4);
      // sambil berjalan, kamera pelan-pelan kembali ke sudut belakang bahu
      if (look.current === null) pitch.current += ((pov ? -0.08 : -0.3) - pitch.current) * Math.min(1, dt * (pov ? 2.5 : 1.5));
      stepT.current += dt * Math.min(1, avatar.speed / speed);
      if (stepT.current > 0.38) {
        stepT.current = 0;
        play("step");
      }
    } else {
      avatar.speed = 0;
    }
    if (pov) {
      // orang pertama: kamera di mata karakter, kepala sedikit naik-turun saat berjalan
      avatar.yaw = yaw.current;
      want.set(avatar.x, 1.55 + (avatar.speed > 0.1 ? Math.sin(performance.now() / 1000 * 11) * 0.025 : 0), avatar.z);
      camera.position.lerp(want, 1 - Math.exp(-dt * 16));
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, "YXZ"));
      camera.quaternion.slerp(q, 1 - Math.exp(-dt * 18));
      return;
    }
    chaseCam(want, avatar.x, avatar.z, yaw.current, pitch.current, chaseDist(size.width / size.height));
    // dekat dinding kamera langsung mendekat (tanpa menembus), selain itu mengikuti dengan halus
    const closer = want.distanceTo(lookAt.set(avatar.x, HEAD_Y, avatar.z)) < camera.position.distanceTo(lookAt);
    camera.position.lerp(want, 1 - Math.exp(-dt * (closer ? 14 : 7)));
    lookAt.set(avatar.x, HEAD_Y + 0.12, avatar.z);
    camera.lookAt(lookAt);
  });
  return null;
}

/* ---------- Adegan masuk: karakter membuka pintu dan masuk ke ruang kerja ---------- */
/** Diputar sekali tiap kali halaman ruang kerja dibuka. */
let introPlayed = false;
/** Titik pandang terakhir adegan masuk, agar kamera mode lihat melanjutkan dengan mulus. */
const handoff: { look: THREE.Vector3 | null } = { look: null };

export const INTRO_LEN = 6.2;
const P0: [number, number] = [8.7, DOOR.center[2]];
const P1: [number, number] = [6.3, DOOR.center[2]];
const P2: [number, number] = [3.7, 3.0];
const ease = (t: number) => t * t * (3 - 2 * t);
const seg = (t: number, a: number, b: number) => THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);

function IntroRig({ onDone, insets }: { onDone: () => void; insets: Insets }) {
  const { camera, size } = useThree();
  const t = useRef(0);
  const done = useRef(false);
  const want = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const lookCur = useRef<THREE.Vector3 | null>(null);
  const sfx = useRef({ door: false, close: false, hi: false });

  useEffect(() => {
    applyOffset(camera as THREE.PerspectiveCamera, size.width, size.height, insets);
  }, [camera, size.width, size.height, insets]);

  useEffect(() => {
    camera.position.set(4.3, 2.05, -1.9);
    avatar.x = P0[0];
    avatar.z = P0[1];
    avatar.yaw = avatar.shown = Math.PI / 2;
    avatar.wave = 0;
    avatar.clip = true;
    doorAnim.open = 0;
    return () => {
      avatar.clip = false;
      doorAnim.open = 0;
      avatar.speed = 0;
      avatar.wave = 0;
      if (!done.current && introPlayed) {
        // dilewati: karakter langsung berdiri di tengah ruangan
        done.current = true;
        avatar.x = P2[0];
        avatar.z = P2[1];
        avatar.yaw = avatar.shown = Math.PI - 0.5;
      }
    };
  }, [camera]);

  useFrame((_, dtRaw) => {
    if (done.current) return;
    const dt = Math.min(dtRaw, 0.05);
    const now = (t.current += dt);
    // pintu: buka 0.2–0.9 dtk, tutup lagi 3.0–3.7 dtk
    doorAnim.open = ease(seg(now, 0.2, 0.9)) * (1 - ease(seg(now, 3.0, 3.7)));
    if (!sfx.current.door && now > 0.2) {
      sfx.current.door = true;
      play("open");
    }
    if (!sfx.current.close && now > 3.55) {
      sfx.current.close = true;
      play("thud");
    }
    // jalan: masuk lurus lewat pintu, lalu serong ke tengah ruangan
    const a = seg(now, 0.65, 2.55);
    const b = seg(now, 2.55, 4.6);
    const px = avatar.x;
    const pz = avatar.z;
    if (b > 0) {
      const e = b < 1 ? b : 1;
      avatar.x = P1[0] + (P2[0] - P1[0]) * e;
      avatar.z = P1[1] + (P2[1] - P1[1]) * e;
      avatar.yaw = b < 1 ? Math.atan2(-(P2[0] - P1[0]), -(P2[1] - P1[1])) : avatar.yaw;
    } else {
      avatar.x = P0[0] + (P1[0] - P0[0]) * a;
      avatar.z = P0[1];
      avatar.yaw = Math.PI / 2;
    }
    avatar.speed = Math.hypot(avatar.x - px, avatar.z - pz) / Math.max(dt, 1e-4);
    // akhir: berbalik ke kamera dan melambai
    if (now > 4.75) {
      avatar.yaw = Math.atan2(-(camera.position.x - avatar.x), -(camera.position.z - avatar.z));
      avatar.wave = now > 5.0 && now < 6.1 ? 1 : 0;
      if (!sfx.current.hi && now > 5.0) {
        sfx.current.hi = true;
        play("chime");
      }
    }
    if (now > 4.6) avatar.speed = 0;
    // kamera: menunggu di dalam menghadap pintu, lalu ikut dari belakang bahu
    if (now < 2.5) {
      want.set(4.3, 2.05, -1.9);
    } else {
      const yawBack = Math.atan2(-(P2[0] - P1[0]), -(P2[1] - P1[1]));
      chaseCam(want, avatar.x, avatar.z, yawBack, -0.33, chaseDist(size.width / size.height, 2.7));
    }
    camera.position.lerp(want, 1 - Math.exp(-dt * (now < 2.5 ? 6 : 2.6)));
    lookAt.set(avatar.x, HEAD_Y - 0.05, avatar.z);
    if (!lookCur.current) lookCur.current = lookAt.clone();
    lookCur.current.lerp(lookAt, 1 - Math.exp(-dt * 6));
    camera.lookAt(lookCur.current);
    if (now >= INTRO_LEN) finish();
  });

  const finish = () => {
    if (done.current) return;
    done.current = true;
    introPlayed = true;
    avatar.clip = false;
    doorAnim.open = 0;
    avatar.speed = 0;
    avatar.wave = 0;
    avatar.x = P2[0];
    avatar.z = P2[1];
    handoff.look = lookCur.current?.clone() ?? new THREE.Vector3(P2[0], HEAD_Y, P2[1]);
    onDone();
  };

  useEffect(() => {
    // lewati dengan tombol apa pun
    const skip = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish();
    };
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

/* ---------- Adegan keluar: karakter berjalan ke pintu dan keluar sebelum terbang ke mall ---------- */
const D_IN: [number, number] = [6.35, DOOR.center[2]];
const D_OUT: [number, number] = [8.9, DOOR.center[2]];

function OutroRig({ onDone, insets }: { onDone: () => void; insets: Insets }) {
  const { camera, size } = useThree();
  const t = useRef(0);
  const done = useRef(false);
  const want = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(), []);
  const lookCur = useRef<THREE.Vector3 | null>(null);
  const plan = useRef<{ a: [number, number]; legA: number } | null>(null);
  const sfx = useRef({ open: false, close: false });

  useEffect(() => {
    applyOffset(camera as THREE.PerspectiveCamera, size.width, size.height, insets);
  }, [camera, size.width, size.height, insets]);

  useEffect(() => {
    // dari ruangan tambahan langsung mulai di ruang tamu supaya tidak menembus dinding
    const inMain = Math.abs(avatar.x) < ROOM.x - 0.4 && avatar.z > ROOM.zBack && avatar.z < ROOM.zFront;
    const a: [number, number] = inMain ? [avatar.x, avatar.z] : [P2[0], P2[1]];
    avatar.x = a[0];
    avatar.z = a[1];
    avatar.wave = 0;
    avatar.hide = false;
    const dist = Math.hypot(D_IN[0] - a[0], D_IN[1] - a[1]);
    plan.current = { a, legA: Math.max(0.5, dist / 2.4) };
    const cam = new THREE.Vector3();
    camera.getWorldDirection(cam);
    lookCur.current = camera.position.clone().addScaledVector(cam, 4);
    return () => {
      avatar.clip = false;
      doorAnim.open = 0;
      avatar.speed = 0;
    };
  }, [camera]);

  useFrame((_, dtRaw) => {
    if (done.current || !plan.current) return;
    const dt = Math.min(dtRaw, 0.05);
    const now = (t.current += dt);
    const { a, legA } = plan.current;
    const t1 = legA; // sampai di depan pintu
    const tOpen = t1 + 0.55; // pintu terbuka
    const t2 = tOpen + 1.1; // sudah di luar
    const tEnd = t2 + 0.75; // pintu tertutup
    const px = avatar.x;
    const pz = avatar.z;
    if (now < t1) {
      const e = now / t1;
      avatar.x = a[0] + (D_IN[0] - a[0]) * e;
      avatar.z = a[1] + (D_IN[1] - a[1]) * e;
      avatar.yaw = Math.atan2(-(D_IN[0] - a[0]), -(D_IN[1] - a[1]));
    } else if (now < tOpen) {
      avatar.x = D_IN[0];
      avatar.z = D_IN[1];
      avatar.yaw = -Math.PI / 2; // menghadap +x (pintu)
    } else {
      const e = Math.min(1, (now - tOpen) / (t2 - tOpen));
      avatar.clip = true;
      avatar.x = D_IN[0] + (D_OUT[0] - D_IN[0]) * e;
      avatar.z = D_IN[1];
      avatar.yaw = -Math.PI / 2;
    }
    avatar.speed = Math.hypot(avatar.x - px, avatar.z - pz) / Math.max(dt, 1e-4);
    doorAnim.open = ease(seg(now, t1 - 0.15, tOpen)) * (1 - ease(seg(now, t2 + 0.05, tEnd)));
    if (!sfx.current.open && now > t1 - 0.15) {
      sfx.current.open = true;
      play("open");
    }
    if (!sfx.current.close && now > tEnd - 0.15) {
      sfx.current.close = true;
      play("thud");
    }
    // kamera: ikut dari belakang, lalu diam memandang karakter keluar pintu
    const fx = now < t1 ? avatar.x : D_IN[0];
    const fz = now < t1 ? avatar.z : D_IN[1];
    const yawC = now < t1 ? avatar.shown : -Math.PI / 2;
    chaseCam(want, fx, fz, yawC, -0.28, chaseDist(size.width / size.height, 2.9));
    camera.position.lerp(want, 1 - Math.exp(-dt * 3.2));
    lookAt.set(now < t1 ? avatar.x : DOOR.center[0], HEAD_Y - 0.1, now < t1 ? avatar.z : DOOR.center[2]);
    if (!lookCur.current) lookCur.current = lookAt.clone();
    lookCur.current.lerp(lookAt, 1 - Math.exp(-dt * 5));
    camera.lookAt(lookCur.current);
    if (now >= tEnd + 0.2) finish();
  });

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  useEffect(() => {
    const skip = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") finish();
    };
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

function skipIntro() {
  introPlayed = true;
}

export function shouldPlayIntro(embed?: boolean) {
  if (embed || introPlayed || typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  return true;
}

/* ---------- Stasiun yang bisa diklik ---------- */
function Station({
  k,
  locked,
  active,
  hovered,
  setHovered,
  onPick,
  children,
}: {
  k: StationKey;
  locked: boolean;
  active: boolean;
  hovered: boolean;
  setHovered: (k: StationKey | null) => void;
  onPick: (k: StationKey) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const c = useMemo(() => v3(center(SPOTS[k].box)), [k]);
  // Area klik tak terlihat seukuran benda: celah di antara kaki meja, di atas meja, dll. tetap terhitung klik
  const hit = useMemo(() => {
    const [lo, hi] = SPOTS[k].box;
    return { size: [hi[0] - lo[0] + 0.1, hi[1] - lo[1] + 0.1, hi[2] - lo[2] + 0.1] as Vec };
  }, [k]);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const t = hovered && !active ? 1.03 : 1;
    const s = THREE.MathUtils.damp(g.scale.x, t, 12, dt);
    g.scale.setScalar(s);
    // skala dari titik tengah benda, bukan dari titik nol dunia
    g.position.set(c.x * (1 - s), 0, c.z * (1 - s));
  });
  return (
    <group
      ref={ref}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setHovered(k);
        document.body.style.cursor = locked ? "not-allowed" : "pointer";
      }}
      onPointerOut={() => {
        setHovered(null);
        document.body.style.cursor = "";
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        // bukan klik, melainkan seret kamera (jari di layar sentuh lebih goyang dari mouse)
        if (e.delta > ((e.nativeEvent as PointerEvent).pointerType === "mouse" ? 8 : 16)) return;
        onPick(k);
      }}
    >
      {children}
      <mesh position={c} renderOrder={-1}>
        <boxGeometry args={hit.size} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ---------- Pintu: pergi ke tokomu ---------- */
function Door({ onTravel, label, mode }: { onTravel?: () => void; label: React.RefObject<HTMLDivElement | null>; mode: "lihat" | "jalan" }) {
  const [hot, setHot] = useState(false);
  const glow = useRef(0);
  const [g, setG] = useState(0);
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const t = hot ? 1 : 0;
    const n = glow.current + (t - glow.current) * Math.min(1, dt * 8);
    if (Math.abs(n - glow.current) > 0.01) {
      glow.current = n;
      setG(n);
    }
    const el = label.current;
    if (el) {
      v.set(...(DOOR.label as Vec));
      const dist = v.distanceTo(camera.position);
      v.project(camera);
      const half = el.offsetWidth / 2 + 10;
      const x = THREE.MathUtils.clamp(((v.x + 1) / 2) * size.width, half, Math.max(half, size.width - half));
      const y = THREE.MathUtils.clamp(((1 - v.y) / 2) * size.height, 60, size.height - 20);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.dataset.behind = v.z > 1 || (mode === "jalan" && dist > 7.5) ? "1" : "0";
    }
  });
  const go = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!onTravel) return;
    play("click");
    onTravel();
  };
  return (
    <group
      onClick={go}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHot(true);
        if (onTravel) document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHot(false);
        document.body.style.cursor = "";
      }}
    >
      <TravelDoor glow={g} />
    </group>
  );
}

/* ---------- Label DOM yang mengikuti benda ---------- */
function LabelProjector({ els, mode }: { els: React.RefObject<Partial<Record<StationKey, HTMLElement | null>>>; mode: "lihat" | "jalan" }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    for (const [key, el] of Object.entries(els.current ?? {})) {
      if (!el) continue;
      const s = SPOTS[key as StationKey];
      v.set(...s.label);
      const dist = v.distanceTo(camera.position);
      v.project(camera);
      const behind = v.z > 1 || (mode === "jalan" && dist > 7.5);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.dataset.behind = behind ? "1" : "0";
    }
  });
  return null;
}

function ShadowOnce({ on }: { on: boolean }) {
  const { gl } = useThree();
  const n = useRef(0);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    n.current = 0;
  }, [gl, on]);
  useFrame(() => {
    if (n.current < 4) {
      gl.shadowMap.needsUpdate = true;
      n.current++;
    }
  });
  return null;
}

export default function Room3D({ focus, mode, locked, hiddenStations = [], onPick, paused, insets, move, notes, quality, embed, onTravel, replayIntro = 0, exitRequest = 0 }: Props) {
  const [hovered, setHovered] = useState<StationKey | null>(null);
  const [dpr, setDpr] = useState<number>(quality === "high" ? 1.6 : 1.25);
  const sky = useSky();
  const xmas = useXmas();
  const bg = skyColor(sky, "#F3E3DE", "#1C1B33", "#F7A98C", 0.55);
  const labelEls = useRef<Partial<Record<StationKey, HTMLElement | null>>>({});
  const foxLabel = useRef<HTMLDivElement>(null);
  const doorLabel = useRef<HTMLDivElement>(null);
  const bedLabel = useRef<HTMLDivElement>(null);
  const sleepPhase = useSleep();
  const camView = useCamView();
  const shadows = quality === "high";
  const lockedSet = useMemo(() => new Set(locked), [locked]);
  const lang = useT().lang;
  const visible = navList(lang).filter((n) => !hiddenStations.includes(n.key));
  const [intro, setIntro] = useState(() => shouldPlayIntro(embed));
  useEffect(() => {
    if (!replayIntro || embed) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    setIntro(true);
  }, [replayIntro, embed]);

  // pergi ke mall: karakter keluar lewat pintu dulu, baru terbang
  const [outro, setOutro] = useState(false);
  const exit = () => {
    if (!onTravel) return;
    if (paused || embed || outro || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      if (!outro) onTravel();
      return;
    }
    skipIntro();
    setIntro(false);
    setOutro(true);
  };
  const exitRef = useRef(exit);
  exitRef.current = exit;
  useEffect(() => {
    if (exitRequest) exitRef.current();
  }, [exitRequest]);
  const showBed = mode === "jalan" && camView === "ketiga" && !intro && !outro && !paused;
  const showLabels = !intro && !outro && (mode === "jalan" || !focus || focus === "ringkasan");

  useEffect(() => () => void (document.body.style.cursor = ""), []);

  const pick = (k: StationKey) => {
    play(lockedSet.has(k) ? "error" : "focus");
    onPick(k);
  };

  return (
    <div className="absolute inset-0">
      <Canvas
        shadows={shadows ? "soft" : false}
        dpr={dpr}
        frameloop={paused ? "never" : "always"}
        camera={{ fov: 46, near: 0.05, far: 120, position: [2, 9, 14] }}
        gl={{ antialias: quality === "high", powerPreference: "high-performance", preserveDrawingBuffer: false }}
        onPointerMissed={() => setHovered(null)}
        style={{ touchAction: embed ? "pan-y" : "none" }}
      >
        <color attach="background" args={[bg]} />
        <fog attach="fog" args={[bg, 26, 60]} />
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(quality === "high" ? 1.6 : 1.25)} flipflops={2} />
        <hemisphereLight args={[skyColor(sky, "#FFF6EC", "#B9B6EE", "#FFC49A", 0.5), skyColor(sky, "#C9A487", "#5B4656"), skyNum(sky, 1.15, 0.62)]} />
        <ambientLight intensity={skyNum(sky, 0.35, 0.22)} color={skyColor(sky, "#FFFFFF", "#C7C4FF")} />
        <directionalLight
          position={[-6, 11, 7]}
          intensity={skyNum(sky, 1.55, 0.42)}
          color={skyColor(sky, "#FFF1DE", "#AFC2FF", "#FF9C5E", 0.7)}
          castShadow={shadows}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-11}
          shadow-camera-right={11}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-camera-near={1}
          shadow-camera-far={40}
          shadow-bias={-0.0006}
          shadow-normalBias={0.03}
        />
        <pointLight position={[-1.1, 3.9, -2.0]} intensity={skyNum(sky, 6, 13)} distance={skyNum(sky, 7, 9)} color="#FFD9A0" />
        <pointLight position={[3.0, 3.9, -0.6]} intensity={skyNum(sky, 5, 11)} distance={skyNum(sky, 6, 8)} color="#FFD3DD" />
        {shadows && <ShadowOnce on={shadows} />}
        <Suspense fallback={null}>
          <RoomShell quality={quality} walk={mode === "jalan"} />
          {mode === "jalan" && <SideRooms />}
          {mode === "jalan" && <FrontWall />}
          <Lounge />
          <Door onTravel={onTravel ? exit : undefined} label={doorLabel} mode={mode} />
          <Fox mode={mode} label={foxLabel} enabled={!paused} />
          <Avatar />
          {xmas && <RoomXmas quality={quality} />}
          {visible.map((n) => {
            const Mesh = STATION_MESH[n.key];
            const isLocked = lockedSet.has(n.key);
            return (
              <Station
                key={n.key}
                k={n.key}
                locked={isLocked}
                active={focus === n.key}
                hovered={hovered === n.key}
                setHovered={setHovered}
                onPick={pick}
              >
                <Mesh notes={notes} />
                {isLocked && <Padlock position={[SPOTS[n.key].label[0], SPOTS[n.key].label[1] - 0.35, SPOTS[n.key].label[2] + 0.05]} />}
              </Station>
            );
          })}
        </Suspense>
        {outro ? (
          <OutroRig
            insets={insets}
            onDone={() => {
              setOutro(false);
              play("whoosh");
              onTravel?.();
            }}
          />
        ) : intro ? (
          <IntroRig onDone={() => setIntro(false)} insets={insets} />
        ) : mode === "jalan" ? (
          <WalkRig move={move} insets={insets} />
        ) : (
          <ViewRig focus={focus} insets={insets} enabled={!paused} embed={embed} />
        )}
        <LabelProjector els={labelEls} mode={mode} />
        {showBed && <BedButtonProjector el={bedLabel} />}
      </Canvas>

      {(intro || outro) && (
        <button
          type="button"
          onClick={() => {
            if (outro) {
              setOutro(false);
              play("whoosh");
              onTravel?.();
              return;
            }
            skipIntro();
            setIntro(false);
          }}
          className="absolute bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-ink/80 px-4 py-2 text-[0.85rem] font-semibold text-white shadow-[var(--shadow-2)] backdrop-blur hover:bg-ink"
        >
          {lang === "en" ? "Skip ›" : "Lewati ›"}
        </button>
      )}

      {/* Label nama fitur di atas benda */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden={!showLabels}>
        <div
          ref={foxLabel}
          className="absolute top-0 left-0 mb-1 whitespace-nowrap rounded-full bg-[#EE7A33] px-3 py-1 text-[0.8rem] font-semibold text-white opacity-0 shadow-[0_8px_20px_-10px_rgba(36,27,47,.7)] transition-opacity duration-200 will-change-transform"
        />
        {onTravel && (
          <div ref={doorLabel} className="absolute top-0 left-0 will-change-transform data-[behind=1]:invisible">
            <button
              type="button"
              tabIndex={showLabels ? 0 : -1}
              onClick={() => {
                play("click");
                exit();
              }}
              className={
                "mb-1.5 flex items-center gap-1.5 whitespace-nowrap rounded-full bg-marigold py-1.5 pr-3.5 pl-2 text-[0.88rem] font-semibold text-ink shadow-[0_10px_24px_-12px_rgba(36,27,47,.6)] transition-all duration-300 hover:scale-105 " +
                (showLabels ? "pointer-events-auto opacity-100" : "pointer-events-none translate-y-1 opacity-0")
              }
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-white">
                <Store size={13} />
              </span>
              {lang === "en" ? "Go to your shop" : "Pergi ke tokomu"}
            </button>
          </div>
        )}
        {showBed && (
          <div ref={bedLabel} data-behind="1" className="absolute top-0 left-0 will-change-transform data-[behind=1]:invisible">
            {(sleepPhase === "awake" || sleepPhase === "asleep") && (
              <button
                type="button"
                onClick={() => (sleepPhase === "awake" ? requestSleep() : (play("chime"), requestWake()))}
                className={
                  "pointer-events-auto mb-1.5 flex items-center gap-1.5 whitespace-nowrap rounded-full py-1.5 pr-3.5 pl-2 text-[0.88rem] font-semibold shadow-[0_10px_24px_-12px_rgba(36,27,47,.6)] transition-transform duration-200 hover:scale-105 " +
                  (sleepPhase === "awake" ? "bg-[#2E2A5A] text-white" : "bg-marigold text-ink")
                }
              >
                <span className={"grid h-6 w-6 place-items-center rounded-full " + (sleepPhase === "awake" ? "bg-[#5B4BB5] text-white" : "bg-ink text-white")}>
                  {sleepPhase === "awake" ? <Moon size={13} /> : <Sun size={13} />}
                </span>
                {sleepPhase === "awake" ? (lang === "en" ? "Sleep" : "Tidur") : lang === "en" ? "Wake up" : "Bangun"}
              </button>
            )}
          </div>
        )}
        {visible.map((n) => {
          const isLocked = lockedSet.has(n.key);
          const hot = hovered === n.key;
          return (
            <div
              key={n.key}
              ref={(el) => {
                labelEls.current[n.key] = el;
              }}
              className="absolute top-0 left-0 will-change-transform data-[behind=1]:invisible"
            >
              <button
                type="button"
                tabIndex={showLabels ? 0 : -1}
                onClick={() => pick(n.key)}
                onPointerEnter={() => setHovered(n.key)}
                onPointerLeave={() => setHovered(null)}
                className={
                  "mb-1.5 flex items-center gap-1.5 whitespace-nowrap rounded-full py-1.5 pr-3.5 pl-2 text-[0.88rem] font-semibold shadow-[0_10px_24px_-12px_rgba(36,27,47,.6)] transition-all duration-300 " +
                  (showLabels ? "pointer-events-auto opacity-100" : "pointer-events-none translate-y-1 opacity-0") +
                  (isLocked
                    ? " bg-[#ece8ef]/95 text-[#6f6880]"
                    : hot
                      ? " scale-105 bg-ink text-white"
                      : " bg-white/95 text-ink")
                }
              >
                <span
                  className="grid h-6 w-6 place-items-center rounded-full text-white"
                  style={{ background: isLocked ? "#8c8699" : n.accent }}
                >
                  {isLocked ? <Lock size={13} /> : <n.icon size={13} />}
                </span>
                {n.label}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
