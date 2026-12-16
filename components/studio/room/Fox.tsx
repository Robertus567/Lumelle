"use client";
import { useLang } from "@/components/common/Lang";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { SPOTS, EXTRA_BLOCKS, ROOM } from "./layout";
import { play } from "@/lib/client/sfx";
import { useXmas } from "@/lib/client/daynight";
import { SantaHat } from "@/components/world/xmas";

/** Penanda bersama: saat rubah sedang dipegang, kamera tidak ikut berputar. */
export const grab = { active: false };

const C = { fur: "#F2843A", furDeep: "#DA6624", white: "#FFF7EE", dark: "#3A2A2E", pink: "#F7A3B9", earIn: "#FFC9C2", heart: "#F0577F", scarf: "#9B2C5E", charm: "#F2A93B" };
const BOUNDS = { x0: -6.6, x1: 6.6, z0: -4.8, z1: 5.0 };
const BLOCKS: [number, number, number][] = [...Object.values(SPOTS).flatMap((s) => s.block ?? []), ...EXTRA_BLOCKS];

function clear(x: number, z: number, pad = 0.38) {
  if (x < BOUNDS.x0 || x > BOUNDS.x1 || z < BOUNDS.z0 || z > BOUNDS.z1) return false;
  return BLOCKS.every(([bx, bz, r]) => Math.hypot(x - bx, z - bz) > r + pad);
}
function pathClear(ax: number, az: number, bx: number, bz: number) {
  const d = Math.hypot(bx - ax, bz - az);
  const n = Math.max(2, Math.ceil(d / 0.25));
  for (let i = 1; i <= n; i++) if (!clear(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 0.3)) return false;
  return true;
}

type State = "walk" | "idle" | "pet" | "held" | "place";
const LINES_BY = {
  id: { hover: "Kiko · ketuk untuk elus, tahan untuk gendong", pet: "Kiko senang! ♥", held: "Usap Kiko untuk mengelus · lepas untuk turunkan", heldJoy: "Hehe, geli! ♥", near: "Kiko" },
  en: { hover: "Kiko · tap to pet, hold to pick up", pet: "Kiko is happy! ♥", held: "Stroke Kiko to pet · let go to put down", heldJoy: "Hehe, that tickles! ♥", near: "Kiko" },
};
const SCALE = 1.25;
const HELD_DIST = 1.55;
const HEARTS = 8;

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.15, -0.35, -0.55, -0.1, -0.55, 0.2);
  s.bezierCurveTo(-0.55, 0.48, -0.2, 0.6, 0, 0.32);
  s.bezierCurveTo(0.2, 0.6, 0.55, 0.48, 0.55, 0.2);
  s.bezierCurveTo(0.55, -0.1, 0.15, -0.35, 0, -0.5);
  return new THREE.ShapeGeometry(s, 10);
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function Fox({ mode, label, enabled = true }: { mode: "lihat" | "jalan"; label: React.RefObject<HTMLDivElement | null>; enabled?: boolean }) {
  const LINES = LINES_BY[useLang()];
  const xmas = useXmas();
  const root = useRef<THREE.Group>(null);
  const bodyG = useRef<THREE.Group>(null);
  const headG = useRef<THREE.Group>(null);
  const tailG = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const ears = useRef<(THREE.Group | null)[]>([]);
  const eyes = useRef<(THREE.Group | null)[]>([]);
  const lids = useRef<(THREE.Mesh | null)[]>([]);
  const blush = useRef<(THREE.Mesh | null)[]>([]);
  const hearts = useRef<(THREE.Mesh | null)[]>([]);
  const heartLife = useRef<number[]>(Array(HEARTS).fill(9));
  const heartSeed = useRef<number[]>(Array.from({ length: HEARTS }, (_, i) => i * 1.7));
  const { camera, gl, size } = useThree();
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean; cancel?: () => void } | null;
  const heartGeo = useMemo(() => heartShape(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  // wajah Kiko menghadap +z: ikuti arah kamera lalu dongakkan sedikit ke arah kita (ia dipegang di bawah tengah layar)
  const flip = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.22), []);
  const qTmp = useMemo(() => new THREE.Quaternion(), []);
  const qRoll = useMemo(() => new THREE.Quaternion(), []);
  const free = useMemo(() => {
    const pts: [number, number][] = [];
    for (let x = BOUNDS.x0; x <= BOUNDS.x1; x += 0.6) for (let z = BOUNDS.z0; z <= BOUNDS.z1; z += 0.6) if (clear(x, z)) pts.push([x, z]);
    return pts;
  }, []);
  const s = useRef({
    state: "idle" as State,
    t: 0,
    x: 1.4,
    z: 3.2,
    y: 0,
    h: Math.PI * 0.8,
    tx: 1.4,
    tz: 3.2,
    wait: 1.2,
    phase: 0,
    hover: false,
    line: "",
    joy: 0,
    lift: 0,
    from: [0, 0, 0] as [number, number, number],
  });
  const press = useRef<{ x: number; y: number; lx: number; ly: number; rub: number; lifted: boolean; prevEnabled: boolean; timer: number } | null>(null);

  const nearestFree = (x: number, z: number) => free.reduce((a, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? p : a), free[0]);

  const pickTarget = () => {
    const st = s.current;
    for (let i = 0; i < 24; i++) {
      let p: [number, number];
      if (mode === "jalan" && Math.random() < 0.45) {
        // sesekali mendekati kamu saat mode jalan
        camera.getWorldDirection(tmp);
        p = [camera.position.x + tmp.x * 1.4 + (Math.random() - 0.5), camera.position.z + tmp.z * 1.4 + (Math.random() - 0.5)];
        if (!clear(p[0], p[1])) continue;
      } else p = free[Math.floor(Math.random() * free.length)];
      if (Math.hypot(p[0] - st.x, p[1] - st.z) < 1.2) continue;
      if (pathClear(st.x, st.z, p[0], p[1])) {
        st.tx = p[0];
        st.tz = p[1];
        st.state = "walk";
        return;
      }
    }
    st.wait = 1;
  };

  const burst = (n: number) => {
    const L = heartLife.current;
    let k = 0;
    for (let i = 0; i < HEARTS && k < n; i++) {
      if (L[i] > 1.2 || L[i] < -1) {
        L[i] = -k * 0.12;
        heartSeed.current[i] = Math.random() * Math.PI * 2;
        k++;
      }
    }
  };

  const setNdc = (cx: number, cy: number) => {
    const r = gl.domElement.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  };

  const release = () => {
    const p = press.current;
    if (!p) return;
    window.clearTimeout(p.timer);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (controls) controls.enabled = p.prevEnabled;
    grab.active = false;
    press.current = null;
  };
  const lift = () => {
    const st = s.current;
    if (!press.current || press.current.lifted) return;
    press.current.lifted = true;
    st.state = "held";
    st.t = 0;
    st.lift = 0;
    st.from = [st.x, st.y, st.z];
    play("lift");
  };
  function onMove(e: PointerEvent) {
    const p = press.current;
    if (!p) return;
    setNdc(e.clientX, e.clientY);
    if (!p.lifted && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) lift();
    else if (p.lifted) {
      // digendong: usapan jari = mengelus
      p.rub += Math.hypot(e.clientX - p.lx, e.clientY - p.ly);
      if (p.rub > 110) {
        p.rub = 0;
        s.current.joy = 1.1;
        burst(2);
        play("pat");
      }
    }
    p.lx = e.clientX;
    p.ly = e.clientY;
  }
  function onUp() {
    const p = press.current;
    if (!p) return;
    const st = s.current;
    if (p.lifted) {
      // turunkan di lantai: di titik yang ditunjuk (mode lihat) atau di depan kaki (mode jalan)
      let gx = st.x;
      let gz = st.z;
      if (mode === "jalan") {
        camera.getWorldDirection(fwd);
        fwd.y = 0;
        fwd.normalize();
        gx = camera.position.x + fwd.x * 1.25;
        gz = camera.position.z + fwd.z * 1.25;
      } else {
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(plane, tmp)) {
          gx = tmp.x;
          gz = tmp.z;
        }
      }
      gx = THREE.MathUtils.clamp(gx, BOUNDS.x0, BOUNDS.x1);
      gz = THREE.MathUtils.clamp(gz, BOUNDS.z0, BOUNDS.z1);
      if (!clear(gx, gz, 0.15)) [gx, gz] = nearestFree(gx, gz);
      st.from = [st.x, st.y, st.z];
      st.tx = gx;
      st.tz = gz;
      st.state = "place";
      st.t = 0;
    } else {
      st.state = "pet";
      st.t = 0;
      st.joy = 1.8;
      burst(5);
      play("pat");
    }
    release();
  }
  useEffect(() => () => release(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (!enabled) return;
    e.stopPropagation();
    if (press.current) return;
    grab.active = true;
    const prevEnabled = controls ? controls.enabled : true;
    if (controls) {
      controls.enabled = false;
      controls.cancel?.();
    }
    const { clientX: x, clientY: y } = e.nativeEvent;
    setNdc(x, y);
    press.current = { x, y, lx: x, ly: y, rub: 0, lifted: false, prevEnabled, timer: window.setTimeout(lift, 330) };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const st = s.current;
    st.t += dt;
    st.joy = Math.max(0, st.joy - dt);
    const g = root.current;
    if (!g) return;

    let speed = 0;
    let heldPose = false;
    if (st.state === "idle") {
      st.wait -= dt;
      if (st.wait <= 0) pickTarget();
    } else if (st.state === "walk") {
      const dx = st.tx - st.x;
      const dz = st.tz - st.z;
      const d = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz);
      let diff = want - st.h;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      st.h += diff * Math.min(1, dt * 5);
      speed = Math.abs(diff) > 1.2 ? 0.2 : 1.05;
      if (d < 0.12) {
        st.state = "idle";
        st.wait = 1.6 + Math.random() * 3;
      } else {
        const nx = st.x + Math.sin(st.h) * speed * dt;
        const nz = st.z + Math.cos(st.h) * speed * dt;
        if (clear(nx, nz, 0.15)) {
          st.x = nx;
          st.z = nz;
        } else {
          st.state = "idle";
          st.wait = 0.4;
        }
      }
    } else if (st.state === "pet") {
      // melompat kecil lalu duduk manis sambil goyang kepala
      st.y = st.t < 0.38 ? Math.sin((st.t / 0.38) * Math.PI) * 0.16 : 0;
      if (st.t > 2) {
        st.state = "idle";
        st.y = 0;
        st.wait = 1.2;
      }
    } else if (st.state === "held") {
      // digendong: melayang tepat di depan layar, seperti dipeluk di tangan kita
      heldPose = true;
      st.lift = Math.min(1, st.lift + dt / 0.35);
      camera.getWorldDirection(fwd);
      // jangan sampai menembus dinding saat kamera dekat tembok
      let dist = HELD_DIST;
      const lim = (p: number, d: number, lo: number, hi: number) => (d > 1e-4 ? (hi - p) / d : d < -1e-4 ? (lo - p) / d : Infinity);
      dist = Math.min(
        dist,
        lim(camera.position.x, fwd.x, -ROOM.x + 0.3, ROOM.x - 0.3) - 0.35,
        lim(camera.position.z, fwd.z, ROOM.zBack + 0.3, ROOM.zFront - 0.3) - 0.35,
        lim(camera.position.y, fwd.y, 0.3, ROOM.h - 0.3) - 0.2
      );
      dist = Math.max(0.75, dist);
      tmp.copy(camera.position).addScaledVector(fwd, dist);
      // sedikit di bawah tengah layar & mengikuti jari
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      tmp.addScaledVector(up, -0.5 * SCALE * 0.62 - 0.12 + ndc.y * 0.08).addScaledVector(right, ndc.x * 0.12);
      const k = ease(st.lift);
      st.x = THREE.MathUtils.lerp(st.from[0], tmp.x, k);
      st.y = THREE.MathUtils.lerp(st.from[1], tmp.y, k) + Math.sin(st.t * 2.4) * 0.012;
      st.z = THREE.MathUtils.lerp(st.from[2], tmp.z, k);
      qTmp.copy(camera.quaternion).multiply(flip);
      qRoll.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(st.t * 1.8) * 0.06 + ndc.x * -0.12);
      qTmp.multiply(qRoll);
      g.quaternion.slerp(qTmp, k < 1 ? 0.25 : 1 - Math.exp(-dt * 14));
      const e = new THREE.Euler().setFromQuaternion(g.quaternion, "YXZ");
      st.h = e.y;
    } else if (st.state === "place") {
      // diturunkan pelan ke lantai dengan lengkung kecil
      const u = Math.min(1, st.t / 0.6);
      const k = ease(u);
      st.x = THREE.MathUtils.lerp(st.from[0], st.tx, k);
      st.z = THREE.MathUtils.lerp(st.from[2], st.tz, k);
      st.y = THREE.MathUtils.lerp(st.from[1], 0, k) + Math.sin(u * Math.PI) * 0.25;
      const want = Math.atan2(camera.position.x - st.x, camera.position.z - st.z);
      let diff = want - st.h;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      st.h += diff * Math.min(1, dt * 8);
      if (u >= 1) {
        st.y = 0;
        play("drop");
        st.state = "pet";
        st.t = 0.38;
        st.joy = 1;
        burst(3);
      }
    }

    g.position.set(st.x, st.y, st.z);
    if (!heldPose) {
      // kembali tegak dari pose digendong
      qTmp.setFromAxisAngle(new THREE.Vector3(0, 1, 0), st.h);
      if (st.state === "place") g.quaternion.slerp(qTmp, 1 - Math.exp(-dt * 10));
      else g.quaternion.copy(qTmp);
    }

    // animasi tubuh
    const walking = st.state === "walk" && speed > 0.3;
    st.phase += dt * (walking ? 13 : 0);
    const sitting = st.state === "pet" && st.t > 0.38;
    const happy = st.state === "pet" || st.joy > 0;
    legs.current.forEach((l, i) => {
      if (!l) return;
      const side = i % 2 === 0 ? 1 : -1;
      const front = i < 2;
      const pair = front ? 1 : -1;
      l.rotation.x = heldPose
        ? (front ? -0.5 : 0.35) + Math.sin(st.t * 5 + i * 1.3) * (st.joy > 0 ? 0.45 : 0.18)
        : walking
          ? Math.sin(st.phase) * 0.62 * side * pair
          : sitting && !front
            ? -1.1
            : 0;
    });
    if (bodyG.current) {
      bodyG.current.position.y = walking
        ? Math.abs(Math.sin(st.phase)) * 0.025
        : st.state === "idle"
          ? Math.sin(st.t * 2.2) * 0.006
          : sitting
            ? -0.05
            : 0;
      bodyG.current.rotation.x = THREE.MathUtils.damp(bodyG.current.rotation.x, sitting ? -0.38 : heldPose ? -0.15 : 0, 10, dt);
      bodyG.current.rotation.z = heldPose ? Math.sin(st.t * 3) * (st.joy > 0 ? 0.12 : 0.04) : 0;
    }
    if (headG.current) {
      const nuzzle = happy ? Math.sin(st.t * 9) * 0.2 : 0;
      headG.current.rotation.y = st.state === "idle" ? Math.sin(st.t * 0.9) * 0.45 : heldPose ? ndc.x * 0.35 : 0;
      headG.current.rotation.z = nuzzle;
      headG.current.rotation.x = THREE.MathUtils.damp(headG.current.rotation.x, sitting ? 0.32 : heldPose ? -ndc.y * 0.25 : 0, 10, dt);
    }
    ears.current.forEach((e, i) => {
      if (!e) return;
      const sx = i === 0 ? -1 : 1;
      // telinga merunduk saat dielus, sesekali berkedut
      const twitch = st.state === "idle" && Math.sin(st.t * 1.3 + i * 2) > 0.97 ? 0.25 : 0;
      e.rotation.z = THREE.MathUtils.damp(e.rotation.z, -sx * (happy ? 0.75 : 0.3 + twitch), 12, dt);
    });
    if (tailG.current) {
      const fast = happy ? 12 : st.state === "idle" ? 4 : heldPose ? 7 : 3;
      tailG.current.rotation.y = Math.sin(st.t * fast) * (happy ? 0.75 : 0.35);
      tailG.current.rotation.x = THREE.MathUtils.damp(tailG.current.rotation.x, heldPose ? 0.35 : sitting ? -0.2 : -0.85, 8, dt);
    }
    // mata: berbinar biasa, jadi ^ ^ saat senang; kedip sesekali
    const blink = !happy && (st.t % 3.7) < 0.12;
    eyes.current.forEach((e) => e && e.scale.set(1, blink ? 0.1 : 1, 1));
    eyes.current.forEach((e) => e && (e.visible = !happy));
    lids.current.forEach((l) => l && (l.visible = happy));
    blush.current.forEach((b) => b && b.scale.setScalar(happy ? 1.35 : 1));
    if (shadow.current) {
      const k = 1 / (1 + st.y * 1.6);
      shadow.current.position.set(st.x, 0.012, st.z);
      shadow.current.scale.setScalar(k);
      shadow.current.visible = !heldPose;
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.28 * k;
    }

    // hati yang melayang saat dielus
    const hs = heldPose ? 0.55 : 1;
    const top = (heldPose ? 0.55 : 0.95) * SCALE * (heldPose ? 0.9 : 1);
    hearts.current.forEach((h, i) => {
      if (!h) return;
      const life = (heartLife.current[i] += dt);
      const on = life >= 0 && life < 1.2;
      h.visible = on;
      if (!on) return;
      const a = heartSeed.current[i];
      tmp.set(Math.cos(a) * 0.28 * hs, top + life * 0.6 * hs, Math.sin(a) * 0.12 * hs).applyQuaternion(heldPose ? camera.quaternion : qTmp.identity());
      h.position.set(st.x + tmp.x, st.y + tmp.y, st.z + tmp.z);
      h.quaternion.copy(state.camera.quaternion);
      const sc = 0.11 * hs * Math.min(1, life * 6) * (1 - Math.max(0, life - 0.8) * 2.4) * (1 + Math.sin(life * 18) * 0.08);
      h.scale.setScalar(Math.max(0.001, sc));
    });

    // label nama di atas rubah
    const el = label.current;
    if (el) {
      tmp.set(st.x, st.y + 0.5, st.z).project(camera);
      el.dataset.sx = String(Math.round(((tmp.x + 1) / 2) * size.width));
      el.dataset.sy = String(Math.round(((1 - tmp.y) / 2) * size.height));
      const near = mode === "jalan" && camera.position.distanceTo(g.position) < 4;
      const line = heldPose ? (st.joy > 0 ? LINES.heldJoy : LINES.held) : st.state === "pet" ? LINES.pet : st.hover ? LINES.hover : near ? LINES.near : "";
      if (line !== st.line) {
        st.line = line;
        if (line) el.textContent = line;
        el.style.opacity = line ? "1" : "0";
      }
      if (line) {
        let x: number;
        let y: number;
        if (heldPose) {
          // saat digendong, pesan di bagian atas layar supaya tidak menutupi Kiko
          x = size.width / 2;
          y = Math.min(110, size.height * 0.16);
        } else {
          tmp.set(st.x, st.y + 1.15 * SCALE, st.z).project(camera);
          x = ((tmp.x + 1) / 2) * size.width;
          y = ((1 - tmp.y) / 2) * size.height;
        }
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.visibility = !heldPose && tmp.z > 1 ? "hidden" : "visible";
      }
    }
  });

  const fur = <meshStandardMaterial color={C.fur} roughness={0.8} />;
  const deep = <meshStandardMaterial color={C.furDeep} roughness={0.85} />;
  const white = <meshStandardMaterial color={C.white} roughness={0.9} />;
  const dark = <meshStandardMaterial color={C.dark} roughness={0.45} />;
  const glossy = <meshStandardMaterial color="#1E1418" roughness={0.15} metalness={0.1} />;
  const spark = <meshBasicMaterial color="#FFFFFF" toneMapped={false} />;

  return (
    <>
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#3b2418" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <group
        ref={root}
        onPointerDown={onDown}
        onClick={(e) => e.stopPropagation()}
        onPointerOver={(e) => {
          e.stopPropagation();
          s.current.hover = true;
          document.body.style.cursor = "grab";
        }}
        onPointerOut={() => {
          s.current.hover = false;
          document.body.style.cursor = "";
        }}
      >
        <group scale={SCALE}>
          <group ref={bodyG}>
            {/* badan bulat */}
            <mesh position={[0, 0.27, -0.02]} scale={[0.16, 0.15, 0.21]}>
              <sphereGeometry args={[1, 20, 16]} />
              {fur}
            </mesh>
            {/* bulu dada */}
            <mesh position={[0, 0.27, 0.13]} scale={[0.11, 0.115, 0.09]}>
              <sphereGeometry args={[1, 16, 12]} />
              {white}
            </mesh>
            {/* syal rajut + liontin benang */}
            <mesh position={[0, 0.375, 0.135]} rotation={[1.25, 0, 0]}>
              <torusGeometry args={[0.095, 0.03, 10, 24]} />
              <meshStandardMaterial color={C.scarf} roughness={0.95} />
            </mesh>
            <mesh position={[0.045, 0.31, 0.215]} rotation={[0.3, 0, 0.35]} scale={[1, 1.4, 0.5]}>
              <sphereGeometry args={[0.035, 10, 8]} />
              <meshStandardMaterial color={C.scarf} roughness={0.95} />
            </mesh>
            <mesh position={[-0.035, 0.31, 0.225]}>
              <sphereGeometry args={[0.028, 12, 10]} />
              <meshStandardMaterial color={C.charm} roughness={0.9} />
            </mesh>
            {/* kepala besar (gaya chibi) */}
            <group ref={headG} position={[0, 0.5, 0.17]}>
              {xmas && <SantaHat position={[0.02, 0.15, -0.02]} scale={1.05} />}
              <mesh scale={[0.2, 0.175, 0.175]}>
                <sphereGeometry args={[1, 24, 18]} />
                {fur}
              </mesh>
              {/* pipi berbulu */}
              {[-1, 1].map((sx) => (
                <mesh key={`c${sx}`} position={[sx * 0.17, -0.06, 0.02]} rotation={[0, 0, sx * (Math.PI / 2 + 0.45)]}>
                  <coneGeometry args={[0.06, 0.13, 8]} />
                  {white}
                </mesh>
              ))}
              {/* moncong */}
              <mesh position={[0, -0.065, 0.11]} scale={[0.105, 0.072, 0.085]}>
                <sphereGeometry args={[1, 16, 12]} />
                {white}
              </mesh>
              <mesh position={[0, -0.035, 0.19]} scale={[1.25, 0.9, 1]}>
                <sphereGeometry args={[0.022, 12, 10]} />
                {glossy}
              </mesh>
              {/* mulut ω */}
              {[-1, 1].map((sx) => (
                <mesh key={`m${sx}`} position={[sx * 0.016, -0.074, 0.188]} rotation={[0, 0, Math.PI]}>
                  <torusGeometry args={[0.016, 0.0045, 6, 12, Math.PI]} />
                  {dark}
                </mesh>
              ))}
              {[-1, 1].map((sx, i) => (
                <group key={sx}>
                  {/* mata besar berbinar */}
                  <group
                    ref={(m) => {
                      eyes.current[i] = m;
                    }}
                    position={[sx * 0.078, 0.022, 0.148]}
                  >
                    <mesh scale={[0.9, 1.08, 0.6]}>
                      <sphereGeometry args={[0.036, 16, 12]} />
                      {glossy}
                    </mesh>
                    <mesh position={[0.011, 0.014, 0.02]}>
                      <sphereGeometry args={[0.012, 8, 6]} />
                      {spark}
                    </mesh>
                    <mesh position={[-0.01, -0.012, 0.02]}>
                      <sphereGeometry args={[0.006, 6, 5]} />
                      {spark}
                    </mesh>
                  </group>
                  {/* mata senang ^ ^ */}
                  <mesh
                    ref={(m) => {
                      lids.current[i] = m;
                    }}
                    position={[sx * 0.078, 0.012, 0.158]}
                    visible={false}
                  >
                    <torusGeometry args={[0.026, 0.0065, 6, 14, Math.PI]} />
                    {dark}
                  </mesh>
                  {/* pipi merona */}
                  <mesh
                    ref={(m) => {
                      blush.current[i] = m;
                    }}
                    position={[sx * 0.125, -0.035, 0.128]}
                    rotation={[0, sx * 0.5, 0]}
                    scale={[1, 0.6, 0.35]}
                  >
                    <sphereGeometry args={[0.03, 10, 8]} />
                    <meshStandardMaterial color={C.pink} roughness={0.9} transparent opacity={0.85} />
                  </mesh>
                  {/* telinga besar */}
                  <group
                    ref={(m) => {
                      ears.current[i] = m;
                    }}
                    position={[sx * 0.1, 0.13, -0.02]}
                    rotation={[0, 0, -sx * 0.3]}
                  >
                    <mesh position={[0, 0.085, 0]} scale={[1, 1, 0.55]}>
                      <coneGeometry args={[0.075, 0.2, 10]} />
                      {fur}
                    </mesh>
                    <mesh position={[0, 0.075, 0.022]} scale={[1, 1, 0.3]}>
                      <coneGeometry args={[0.048, 0.14, 10]} />
                      <meshStandardMaterial color={C.earIn} roughness={0.9} />
                    </mesh>
                    <mesh position={[0, 0.165, 0]} scale={[1, 1, 0.55]}>
                      <coneGeometry args={[0.032, 0.05, 10]} />
                      {dark}
                    </mesh>
                  </group>
                </group>
              ))}
              {/* jambul kecil */}
              <mesh position={[0, 0.17, 0.05]} rotation={[0.6, 0, 0]}>
                <coneGeometry args={[0.035, 0.08, 8]} />
                {fur}
              </mesh>
            </group>
            {/* ekor besar mengembang */}
            <group ref={tailG} position={[0, 0.3, -0.19]} rotation={[-0.85, 0, 0]}>
              <mesh position={[0, 0, -0.08]} scale={[0.07, 0.07, 0.1]}>
                <sphereGeometry args={[1, 12, 10]} />
                {fur}
              </mesh>
              <mesh position={[0, 0, -0.2]} scale={[0.115, 0.115, 0.14]}>
                <sphereGeometry args={[1, 16, 12]} />
                {deep}
              </mesh>
              <mesh position={[0, 0, -0.32]} scale={[0.1, 0.1, 0.1]}>
                <sphereGeometry args={[1, 14, 10]} />
                {fur}
              </mesh>
              <mesh position={[0, 0, -0.41]} scale={[0.072, 0.072, 0.075]}>
                <sphereGeometry args={[1, 12, 10]} />
                {white}
              </mesh>
            </group>
          </group>
          {/* kaki mungil (berporos di pangkal supaya bisa melangkah) */}
          {[
            [0.08, 0.11],
            [-0.08, 0.11],
            [0.085, -0.13],
            [-0.085, -0.13],
          ].map(([x, z], i) => (
            <group
              key={i}
              ref={(m) => {
                legs.current[i] = m;
              }}
              position={[x, 0.17, z]}
            >
              <mesh position={[0, -0.075, 0]}>
                <cylinderGeometry args={[0.036, 0.032, 0.15, 10]} />
                {dark}
              </mesh>
              <mesh position={[0, -0.15, 0.012]} scale={[1, 0.7, 1.2]}>
                <sphereGeometry args={[0.04, 10, 8]} />
                {dark}
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {Array.from({ length: HEARTS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            hearts.current[i] = m;
          }}
          geometry={heartGeo}
          visible={false}
          renderOrder={5}
        >
          <meshBasicMaterial color={i % 3 === 1 ? "#FF8FB0" : C.heart} transparent opacity={0.95} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}
