"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { SPOTS, EXTRA_BLOCKS } from "./layout";
import { play } from "@/lib/client/sfx";

/** Penanda bersama: saat rubah sedang dipegang, kamera tidak ikut berputar. */
export const grab = { active: false };

const C = { fur: "#EE7A33", furDeep: "#D2601F", white: "#FFF6EC", dark: "#3B2A2C", pink: "#F59AB0", heart: "#F0577F" };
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

type State = "walk" | "idle" | "pet" | "held" | "drop";
const LINES = {
  hover: "Kiko · ketuk untuk elus, tahan untuk angkat",
  pet: "Kiko senang! ♥",
  held: "Wiii, terbang!",
  near: "Kiko",
};

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.15, -0.35, -0.55, -0.1, -0.55, 0.2);
  s.bezierCurveTo(-0.55, 0.48, -0.2, 0.6, 0, 0.32);
  s.bezierCurveTo(0.2, 0.6, 0.55, 0.48, 0.55, 0.2);
  s.bezierCurveTo(0.55, -0.1, 0.15, -0.35, 0, -0.5);
  return new THREE.ShapeGeometry(s, 10);
}

export function Fox({ mode, label, enabled = true }: { mode: "lihat" | "jalan"; label: React.RefObject<HTMLDivElement | null>; enabled?: boolean }) {
  const root = useRef<THREE.Group>(null);
  const bodyG = useRef<THREE.Group>(null);
  const headG = useRef<THREE.Group>(null);
  const tailG = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const eyes = useRef<(THREE.Mesh | null)[]>([]);
  const hearts = useRef<(THREE.Mesh | null)[]>([]);
  const heartLife = useRef([9, 9, 9, 9, 9]);
  const { camera, gl, size } = useThree();
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean; cancel?: () => void } | null;
  const heartGeo = useMemo(() => heartShape(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const free = useMemo(() => {
    const pts: [number, number][] = [];
    for (let x = BOUNDS.x0; x <= BOUNDS.x1; x += 0.6) for (let z = BOUNDS.z0; z <= BOUNDS.z1; z += 0.6) if (clear(x, z)) pts.push([x, z]);
    return pts;
  }, []);
  const s = useRef({ state: "idle" as State, t: 0, x: 1.4, z: 3.2, y: 0, vy: 0, h: Math.PI * 0.8, tx: 1.4, tz: 3.2, wait: 1.2, phase: 0, hover: false, line: "" });
  const press = useRef<{ t: number; x: number; y: number; lifted: boolean; prevEnabled: boolean; timer: number } | null>(null);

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
    play("lift");
  };
  function onMove(e: PointerEvent) {
    const p = press.current;
    if (!p) return;
    setNdc(e.clientX, e.clientY);
    if (!p.lifted && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) lift();
  }
  function onUp() {
    const p = press.current;
    if (!p) return;
    const st = s.current;
    if (p.lifted) {
      st.state = "drop";
      st.vy = 0;
    } else {
      st.state = "pet";
      st.t = 0;
      heartLife.current = [0, -0.18, -0.36, -0.54, -0.72];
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
    setNdc(e.nativeEvent.clientX, e.nativeEvent.clientY);
    press.current = { t: performance.now(), x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, lifted: false, prevEnabled, timer: window.setTimeout(lift, 330) };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const st = s.current;
    st.t += dt;
    const g = root.current;
    if (!g) return;

    let speed = 0;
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
      st.y = Math.abs(Math.sin(st.t * 9)) * 0.13 * Math.max(0, 1 - st.t / 1.5);
      if (st.t > 1.6) {
        st.state = "idle";
        st.y = 0;
        st.wait = 1.2;
      }
    } else if (st.state === "held") {
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, tmp)) {
        const tx = THREE.MathUtils.clamp(tmp.x, BOUNDS.x0, BOUNDS.x1);
        const tz = THREE.MathUtils.clamp(tmp.z, BOUNDS.z0, BOUNDS.z1);
        st.x = THREE.MathUtils.damp(st.x, tx, 10, dt);
        st.z = THREE.MathUtils.damp(st.z, tz, 10, dt);
      }
      st.y = THREE.MathUtils.damp(st.y, 0.95, 9, dt);
      // menghadap kamera saat diangkat
      const want = Math.atan2(camera.position.x - st.x, camera.position.z - st.z);
      let diff = want - st.h;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      st.h += diff * Math.min(1, dt * 6);
    } else if (st.state === "drop") {
      st.vy -= 14 * dt;
      st.y += st.vy * dt;
      if (st.y <= 0) {
        if (st.vy < -2.2) {
          st.vy = -st.vy * 0.32;
          st.y = 0.001;
          play("drop");
        } else {
          st.y = 0;
          st.vy = 0;
          // jangan mendarat di dalam benda
          if (!clear(st.x, st.z, 0.1)) {
            const near = free.reduce((a, p) => (Math.hypot(p[0] - st.x, p[1] - st.z) < Math.hypot(a[0] - st.x, a[1] - st.z) ? p : a), free[0]);
            st.tx = near[0];
            st.tz = near[1];
            st.state = "walk";
          } else {
            st.state = "idle";
            st.wait = 0.9;
          }
        }
      }
    }

    g.position.set(st.x, st.y, st.z);
    g.rotation.y = st.h;

    // animasi tubuh
    const walking = st.state === "walk" && speed > 0.3;
    st.phase += dt * (walking ? 13 : 0);
    const held = st.state === "held";
    legs.current.forEach((l, i) => {
      if (!l) return;
      const side = i % 2 === 0 ? 1 : -1;
      const pair = i < 2 ? 1 : -1;
      l.rotation.x = held ? Math.sin(st.t * 7 + i) * 0.35 + 0.25 : walking ? Math.sin(st.phase) * 0.62 * side * pair : 0;
    });
    if (bodyG.current) {
      bodyG.current.position.y = walking ? Math.abs(Math.sin(st.phase)) * 0.025 : st.state === "idle" ? Math.sin(st.t * 2.2) * 0.006 : 0;
      bodyG.current.rotation.z = held ? Math.sin(st.t * 3.2) * 0.16 : 0;
      bodyG.current.rotation.x = held ? -0.2 : 0;
    }
    if (headG.current) {
      headG.current.rotation.y = st.state === "idle" ? Math.sin(st.t * 0.9) * 0.45 : 0;
      headG.current.rotation.z = st.state === "pet" ? Math.sin(st.t * 10) * 0.12 : 0;
    }
    if (tailG.current) {
      const fast = st.state === "pet" || st.state === "idle" ? 7 : 4;
      tailG.current.rotation.y = Math.sin(st.t * fast) * (st.state === "pet" ? 0.7 : 0.35);
      tailG.current.rotation.x = held ? 0.7 : -0.55;
    }
    const happy = st.state === "pet" || st.state === "held";
    eyes.current.forEach((e) => e && e.scale.set(1, happy ? 0.28 : 1, 1));
    if (shadow.current) {
      const k = 1 / (1 + st.y * 1.6);
      shadow.current.position.set(st.x, 0.012, st.z);
      shadow.current.scale.setScalar(k);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = 0.28 * k;
    }

    // hati yang melayang saat dielus
    hearts.current.forEach((h, i) => {
      if (!h) return;
      const life = (heartLife.current[i] += dt);
      const on = life >= 0 && life < 1.1;
      h.visible = on;
      if (!on) return;
      h.position.set(st.x + Math.sin(i * 2.1) * 0.22, st.y + 0.85 + life * 0.75, st.z + Math.cos(i * 2.1) * 0.12);
      h.quaternion.copy(state.camera.quaternion);
      const sc = 0.12 * Math.min(1, life * 6) * (1 - Math.max(0, life - 0.75) * 2.2);
      h.scale.setScalar(Math.max(0.001, sc));
    });

    // label nama di atas rubah
    const el = label.current;
    if (el) {
      tmp.set(st.x, st.y + 0.5, st.z).project(camera);
      el.dataset.sx = String(Math.round(((tmp.x + 1) / 2) * size.width));
      el.dataset.sy = String(Math.round(((1 - tmp.y) / 2) * size.height));
      const near = mode === "jalan" && camera.position.distanceTo(g.position) < 4;
      const line = st.state === "held" ? LINES.held : st.state === "pet" ? LINES.pet : st.hover ? LINES.hover : near ? LINES.near : "";
      if (line !== st.line) {
        st.line = line;
        if (line) el.textContent = line;
        el.style.opacity = line ? "1" : "0";
      }
      if (line) {
        tmp.set(st.x, st.y + 1.05, st.z).project(camera);
        const x = ((tmp.x + 1) / 2) * size.width;
        const y = ((1 - tmp.y) / 2) * size.height;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.visibility = tmp.z > 1 ? "hidden" : "visible";
      }
    }
  });

  const fur = <meshStandardMaterial color={C.fur} roughness={0.85} />;
  const white = <meshStandardMaterial color={C.white} roughness={0.9} />;
  const dark = <meshStandardMaterial color={C.dark} roughness={0.6} />;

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
        <group scale={1.35}>
          <group ref={bodyG}>
            {/* badan */}
            <mesh position={[0, 0.3, 0]} scale={[0.17, 0.15, 0.27]}>
              <sphereGeometry args={[1, 18, 14]} />
              {fur}
            </mesh>
            <mesh position={[0, 0.26, 0.14]} scale={[0.12, 0.115, 0.14]}>
              <sphereGeometry args={[1, 14, 12]} />
              {white}
            </mesh>
            {/* kepala */}
            <group ref={headG} position={[0, 0.48, 0.26]}>
              <mesh scale={[0.15, 0.135, 0.14]}>
                <sphereGeometry args={[1, 18, 14]} />
                {fur}
              </mesh>
              <mesh position={[0, -0.045, 0.06]} scale={[0.115, 0.07, 0.085]}>
                <sphereGeometry args={[1, 14, 10]} />
                {white}
              </mesh>
              <mesh position={[0, -0.035, 0.13]} scale={[0.058, 0.048, 0.085]}>
                <sphereGeometry args={[1, 12, 10]} />
                {white}
              </mesh>
              <mesh position={[0, -0.02, 0.215]}>
                <sphereGeometry args={[0.022, 10, 8]} />
                {dark}
              </mesh>
              {[-1, 1].map((sx, i) => (
                <group key={sx}>
                  <mesh
                    ref={(m) => {
                      eyes.current[i] = m;
                    }}
                    position={[sx * 0.058, 0.025, 0.122]}
                  >
                    <sphereGeometry args={[0.021, 10, 8]} />
                    {dark}
                  </mesh>
                  <mesh position={[sx * 0.095, -0.03, 0.098]} scale={[1, 0.6, 0.4]}>
                    <sphereGeometry args={[0.022, 8, 6]} />
                    <meshStandardMaterial color={C.pink} roughness={0.9} />
                  </mesh>
                  {/* telinga */}
                  <group position={[sx * 0.075, 0.12, -0.01]} rotation={[0, 0, -sx * 0.28]}>
                    <mesh position={[0, 0.06, 0]}>
                      <coneGeometry args={[0.058, 0.15, 4]} />
                      {fur}
                    </mesh>
                    <mesh position={[0, 0.11, 0.004]}>
                      <coneGeometry args={[0.025, 0.05, 4]} />
                      {dark}
                    </mesh>
                    <mesh position={[0, 0.05, 0.022]} scale={[0.6, 0.7, 0.4]}>
                      <coneGeometry args={[0.05, 0.12, 4]} />
                      {white}
                    </mesh>
                  </group>
                </group>
              ))}
            </group>
            {/* ekor */}
            <group ref={tailG} position={[0, 0.34, -0.23]} rotation={[-0.55, 0, 0]}>
              <mesh position={[0, 0, -0.09]} scale={[0.07, 0.07, 0.1]}>
                <sphereGeometry args={[1, 12, 10]} />
                {fur}
              </mesh>
              <mesh position={[0, 0, -0.21]} scale={[0.095, 0.095, 0.12]}>
                <sphereGeometry args={[1, 14, 10]} />
                <meshStandardMaterial color={C.furDeep} roughness={0.9} />
              </mesh>
              <mesh position={[0, 0, -0.33]} scale={[0.07, 0.07, 0.08]}>
                <sphereGeometry args={[1, 12, 10]} />
                {white}
              </mesh>
            </group>
          </group>
          {/* kaki (berporos di pangkal supaya bisa melangkah) */}
          {[
            [0.085, 0.15],
            [-0.085, 0.15],
            [0.085, -0.15],
            [-0.085, -0.15],
          ].map(([x, z], i) => (
            <group
              key={i}
              ref={(m) => {
                legs.current[i] = m;
              }}
              position={[x, 0.22, z]}
            >
              <mesh position={[0, -0.11, 0]}>
                <cylinderGeometry args={[0.032, 0.028, 0.22, 8]} />
                {dark}
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            hearts.current[i] = m;
          }}
          geometry={heartGeo}
          visible={false}
        >
          <meshBasicMaterial color={C.heart} transparent opacity={0.95} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}
