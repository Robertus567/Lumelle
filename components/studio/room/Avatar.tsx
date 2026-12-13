"use client";
/**
 * Karakter pemilik toko (orisinal Lumelle): perajin perempuan berkepang dua, bertopi kupluk rajut, dengan ransel berisi
 * gulungan benang. Dipakai untuk adegan masuk lewat pintu dan sebagai badan saat mode jalan
 * (kamera orang ketiga dari belakang bahu). Semua bentuk dari geometri sederhana, tanpa aset luar.
 */
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { play } from "@/lib/client/sfx";
import { useXmas } from "@/lib/client/daynight";

/** Posisi & gerak karakter, ditulis oleh adegan masuk / mode jalan, dibaca tiap frame oleh model. */
export const avatar = {
  x: 4.2,
  z: 2.6,
  /** arah hadap yang dituju (0 = menghadap -z, sama seperti kamera) */
  yaw: Math.PI - 0.5,
  /** kecepatan jalan saat ini (m/detik), untuk ayunan kaki */
  speed: 0,
  /** 0..1: melambaikan tangan */
  wave: 0,
  /** arah hadap yang tampil (dihaluskan) */
  shown: Math.PI - 0.5,
  /** saat masuk lewat pintu: bagian badan yang masih di luar dinding tidak digambar */
  clip: false,
  /** disembunyikan saat kamera orang pertama (POV) */
  hide: false,
  /** mode jalan: klik selalu diteruskan ke perabot/fitur (karakter tidak menghalangi) */
  walking: false,
  /** tinggi badan dari lantai (naik ke ranjang) */
  y: 0,
  /** 0 = berdiri, 1 = berbaring telentang */
  lie: 0,
};

/** Tidur di ranjang: awake → going (jalan ke samping ranjang) → lying (naik & berbaring) → asleep → rising (bangun). */
export type SleepPhase = "awake" | "going" | "lying" | "asleep" | "rising";
const sleepSubs = new Set<() => void>();
export const sleep = { phase: "awake" as SleepPhase };
export function setSleep(p: SleepPhase) {
  if (sleep.phase === p) return;
  sleep.phase = p;
  sleepSubs.forEach((f) => f());
}
export function useSleep() {
  return useSyncExternalStore(
    (cb) => {
      sleepSubs.add(cb);
      return () => void sleepSubs.delete(cb);
    },
    () => sleep.phase,
    () => "awake" as SleepPhase
  );
}
/** batas dinding pintu (x); badan di luar ini dipotong selama adegan masuk */
const DOOR_PLANE_X = 7.93;

/** Pintu depan bisa dibuka oleh adegan masuk (0 = tertutup, 1 = terbuka). */
export const doorAnim = { open: 0 };

const C = {
  skin: "#F3C9A6",
  blush: "#F09AA6",
  hair: "#4A2E26",
  hat: "#C2456F",
  hatRib: "#9B2C5E",
  pom: "#FBF4EA",
  hoodie: "#F2B441",
  hoodieDark: "#D9962A",
  pants: "#4B3F78",
  skirt: "#E8708F",
  skirtDark: "#C9506F",
  tie: "#F2A93B",
  shoe: "#F4B6C6",
  sole: "#C9C2B8",
  bag: "#1E7C74",
  bagFlap: "#17655E",
  yarn: "#E8708F",
  yarn2: "#8FD0C5",
  needle: "#DDB287",
  ink: "#2A2235",
};

function M({ c, r = 0.75 }: { c: string; r?: number }) {
  return <meshStandardMaterial color={c} roughness={r} />;
}

function shortAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function Avatar({ onPoke }: { onPoke?: () => void }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const phase = useRef(0);
  const blink = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const zzz = useRef<THREE.Group>(null);
  const xmas = useXmas();
  const gl = useThree((s) => s.gl);
  const zTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    g.font = "800 54px Fredoka, system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 8;
    g.strokeStyle = "#5B4BB5";
    g.strokeText("z", 32, 34);
    g.fillStyle = "#FFFFFF";
    g.fillText("z", 32, 34);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => zTex.dispose(), [zTex]);
  const clip = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1000), []);
  useEffect(() => {
    gl.localClippingEnabled = true;
    root.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m) m.clippingPlanes = [clip];
    });
  }, [gl, clip, xmas]);

  const shadowTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grd.addColorStop(0, "rgba(40,24,40,.55)");
    grd.addColorStop(0.6, "rgba(40,24,40,.25)");
    grd.addColorStop(1, "rgba(40,24,40,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => shadowTex.dispose(), [shadowTex]);

  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const g = root.current;
    if (!g) return;
    avatar.shown += shortAngle(avatar.yaw - avatar.shown) * Math.min(1, dt * 9);
    g.position.set(avatar.x, avatar.y, avatar.z);
    if (g.visible === avatar.hide) {
      g.visible = !avatar.hide;
      g.traverse((o) => {
        const m = o as THREE.Mesh & { raycast: THREE.Mesh["raycast"]; _rc?: THREE.Mesh["raycast"] };
        if (!m.isMesh) return;
        if (avatar.hide) {
          m._rc = m._rc ?? m.raycast;
          m.raycast = () => {};
        } else if (m._rc) m.raycast = m._rc;
      });
    }
    clip.constant = avatar.clip ? DOOR_PLANE_X : 1000;
    // berbaring: putar badan ke belakang (telentang) setelah menghadap arah ranjang
    g.rotation.set(avatar.lie * Math.PI * 0.5, avatar.shown, 0, "YXZ");
    if (shadow.current) shadow.current.visible = avatar.lie < 0.05;
    const asleep = avatar.lie > 0.95;
    if (zzz.current) {
      zzz.current.visible = asleep;
      if (asleep)
        zzz.current.children.forEach((c, i) => {
          const u = (s.clock.elapsedTime * 0.45 + i / 3) % 1;
          // ke atas (dunia) = -z lokal saat telentang
          c.position.set(0.12 * Math.sin(u * 6 + i), 1.45 + u * 0.35, -0.35 - u * 0.7);
          const sc = 0.12 + u * 0.14;
          c.scale.set(sc, sc, sc);
          ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.sin(u * Math.PI);
        });
    }

    const sp = Math.min(1.4, avatar.speed / 2.2);
    phase.current += dt * (4 + avatar.speed * 3.2) * (sp > 0.02 ? 1 : 0);
    const sw = Math.sin(phase.current) * 0.75 * sp;
    const t = s.clock.elapsedTime;
    if (legL.current) legL.current.rotation.x = sw;
    if (legR.current) legR.current.rotation.x = -sw;
    if (armL.current) {
      armL.current.rotation.x = -sw * 0.9;
      armL.current.rotation.z = 0.12;
    }
    if (armR.current) {
      const w = avatar.wave;
      armR.current.rotation.x = sw * 0.9 * (1 - w) + -0.2 * w;
      armR.current.rotation.z = -0.12 - w * (2.5 + Math.sin(t * 12) * 0.35);
    }
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(phase.current)) * 0.05 * sp + Math.sin(t * 2.2) * 0.006 * (1 - sp);
      body.current.rotation.x = -0.08 * sp;
    }
    if (head.current) {
      head.current.rotation.z = Math.sin(phase.current) * 0.05 * sp + Math.sin(t * 0.9) * 0.03 * (1 - sp);
      head.current.rotation.x = 0.06 * sp;
    }
    if (blink.current) blink.current.scale.y = asleep || (t % 3.7) < 0.12 ? 0.15 : 1;
    if (asleep && body.current) body.current.scale.set(1, 1, 1 + Math.sin(t * 1.6) * 0.025); // napas pelan
    else if (body.current && body.current.scale.z !== 1) body.current.scale.set(1, 1, 1);
  });

  const poke = (e: ThreeEvent<MouseEvent>) => {
    // Saat POV karakter tersembunyi di posisi kamera: jangan "menangkap" klik,
    // biarkan klik diteruskan ke perabot/fitur di depannya.
    if (avatar.hide || avatar.clip || avatar.walking) return;
    e.stopPropagation();
    avatar.wave = 1;
    play("pat");
    window.setTimeout(() => (avatar.wave = 0), 1300);
    onPoke?.();
  };

  return (
    <group ref={root} onClick={poke}>
      {/* bayangan lembut di lantai */}
      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.02]} renderOrder={1}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} toneMapped={false} />
      </mesh>

      {/* "z z z" melayang saat tidur */}
      <group ref={zzz} visible={false}>
        {[0, 1, 2].map((i) => (
          <sprite key={i}>
            <spriteMaterial map={zTex} transparent depthWrite={false} toneMapped={false} />
          </sprite>
        ))}
      </group>

      <group ref={body}>
        {/* kaki + sepatu (pinggul y 0.52) */}
        {([
          [legL, -0.1],
          [legR, 0.1],
        ] as const).map(([ref, x]) => (
          <group key={x} ref={ref} position={[x, 0.52, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.26, 4, 10]} />
              <M c={C.pants} />
            </mesh>
            <mesh position={[0, -0.46, -0.04]} castShadow>
              <boxGeometry args={[0.15, 0.1, 0.25]} />
              <M c={C.shoe} r={0.5} />
            </mesh>
            <mesh position={[0, -0.505, -0.04]}>
              <boxGeometry args={[0.16, 0.025, 0.26]} />
              <M c={C.sole} />
            </mesh>
          </group>
        ))}

        {/* badan: hoodie */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.26, 6, 14]} />
          <M c={C.hoodie} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <cylinderGeometry args={[0.215, 0.2, 0.08, 16]} />
          <M c={C.hoodieDark} />
        </mesh>
        {/* rok lipit mengembang */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.215, 0.31, 0.24, 18, 1, true]} />
          <meshStandardMaterial color={C.skirt} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.385, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.305, 0.014, 6, 24]} />
          <M c={C.skirtDark} />
        </mesh>
        {/* kantong depan */}
        <mesh position={[0, 0.7, -0.18]} rotation={[0.12, 0, 0]}>
          <boxGeometry args={[0.24, 0.1, 0.04]} />
          <M c={C.hoodieDark} />
        </mesh>
        {/* tudung di punggung */}
        <mesh position={[0, 1.0, 0.15]} rotation={[0.5, 0, 0]}>
          <torusGeometry args={[0.13, 0.05, 8, 16]} />
          <M c={C.hoodieDark} />
        </mesh>

        {/* ransel berisi benang (terlihat jelas dari belakang) */}
        <group position={[0, 0.82, 0.22]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.36, 0.16]} />
            <M c={C.bag} r={0.6} />
          </mesh>
          <mesh position={[0, 0.1, 0.085]}>
            <boxGeometry args={[0.33, 0.16, 0.02]} />
            <M c={C.bagFlap} r={0.6} />
          </mesh>
          <mesh position={[0, 0.06, 0.1]}>
            <boxGeometry args={[0.06, 0.05, 0.02]} />
            <M c="#F2A93B" r={0.4} />
          </mesh>
          <mesh position={[-0.07, 0.22, -0.01]}>
            <sphereGeometry args={[0.085, 14, 10]} />
            <M c={C.yarn} />
          </mesh>
          <mesh position={[0.07, 0.21, 0.01]}>
            <sphereGeometry args={[0.07, 14, 10]} />
            <M c={C.yarn2} />
          </mesh>
          {[-0.02, 0.03].map((x, i) => (
            <mesh key={x} position={[x, 0.3, -0.02]} rotation={[0, 0, i ? -0.35 : 0.3]}>
              <cylinderGeometry args={[0.008, 0.008, 0.3, 6]} />
              <M c={C.needle} r={0.5} />
            </mesh>
          ))}
          {/* tali ransel */}
          {[-0.11, 0.11].map((x) => (
            <mesh key={x} position={[x, 0.02, -0.16]} rotation={[0.1, 0, 0]}>
              <boxGeometry args={[0.04, 0.36, 0.2]} />
              <M c={C.bagFlap} />
            </mesh>
          ))}
        </group>

        {/* lengan (bahu y 0.98) */}
        {([
          [armL, -0.25],
          [armR, 0.25],
        ] as const).map(([ref, x]) => (
          <group key={x} ref={ref} position={[x, 0.98, 0]}>
            <mesh position={[0, -0.17, 0]} castShadow>
              <capsuleGeometry args={[0.058, 0.22, 4, 10]} />
              <M c={C.hoodie} />
            </mesh>
            <mesh position={[0, -0.36, 0]}>
              <sphereGeometry args={[0.062, 12, 10]} />
              <M c={C.skin} />
            </mesh>
          </group>
        ))}

        {/* kepala */}
        <group ref={head} position={[0, 1.3, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.27, 28, 20]} />
            <M c={C.skin} r={0.6} />
          </mesh>
          {/* rambut: menutup belakang & samping */}
          <mesh rotation={[0.55, 0, 0]} scale={[1.04, 1.02, 1.04]}>
            <sphereGeometry args={[0.27, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.68]} />
            <M c={C.hair} r={0.85} />
          </mesh>
          {/* dua kepang panjang dengan ikat rambut */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.2, -0.12, 0.08]} rotation={[0.18, 0, sd * 0.12]}>
              {[0, 1, 2, 3].map((i) => (
                <mesh key={i} position={[0, -i * 0.085, 0]} scale={[1, 0.9, 1]}>
                  <sphereGeometry args={[0.058 - i * 0.006, 12, 10]} />
                  <M c={C.hair} r={0.85} />
                </mesh>
              ))}
              <mesh position={[0, -0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.032, 0.014, 6, 12]} />
                <M c={C.tie} r={0.5} />
              </mesh>
              <mesh position={[0, -0.39, 0]} scale={[0.8, 1.3, 0.8]}>
                <sphereGeometry args={[0.04, 10, 8]} />
                <M c={C.hair} r={0.85} />
              </mesh>
            </group>
          ))}
          {/* poni */}
          {[-0.1, 0, 0.1].map((x, i) => (
            <mesh key={x} position={[x, 0.1, -0.235]} rotation={[0.5, 0, (i - 1) * 0.3]} scale={[1, 0.7, 0.6]}>
              <sphereGeometry args={[0.07, 10, 8]} />
              <M c={C.hair} r={0.85} />
            </mesh>
          ))}
          {/* telinga */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.265, -0.02, 0]}>
              <sphereGeometry args={[0.045, 10, 8]} />
              <M c={C.skin} />
            </mesh>
          ))}
          {/* wajah (menghadap -z) */}
          <group ref={blink} position={[0, -0.01, -0.255]}>
            {[-0.085, 0.085].map((x) => (
              <mesh key={x} position={[x, 0, 0]} scale={[1, 1.3, 0.6]}>
                <sphereGeometry args={[0.028, 10, 8]} />
                <meshStandardMaterial color={C.ink} roughness={0.3} />
              </mesh>
            ))}
            {/* bulu mata */}
            {[-1, 1].map((sd) => (
              <mesh key={sd} position={[sd * 0.115, 0.03, 0.005]} rotation={[0, 0, sd * -0.6]}>
                <boxGeometry args={[0.03, 0.009, 0.01]} />
                <meshStandardMaterial color={C.ink} />
              </mesh>
            ))}
          </group>
          {[-0.14, 0.14].map((x) => (
            <mesh key={x} position={[x, -0.07, -0.225]} rotation={[0, x > 0 ? 0.45 : -0.45, 0]}>
              <circleGeometry args={[0.035, 14]} />
              <meshBasicMaterial color={C.blush} transparent opacity={0.75} />
            </mesh>
          ))}
          <mesh position={[0, -0.075, -0.262]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.03, 0.008, 6, 12, Math.PI]} />
            <meshStandardMaterial color={C.ink} />
          </mesh>

          {/* kupluk rajut + pompom (atau topi Santa saat mode Natal) */}
          {xmas ? (
            // topi Santa yang membungkus kepala seperti kupluk, jadi rambut tidak menembus
            <group position={[0, 0.07, 0.01]}>
              <mesh castShadow>
                <sphereGeometry args={[0.29, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
                <M c="#D9394A" r={0.7} />
              </mesh>
              <group position={[0, 0.2, 0.04]} rotation={[0.35, 0, -0.25]}>
                <mesh position={[0, 0.11, 0]} castShadow>
                  <coneGeometry args={[0.17, 0.3, 18]} />
                  <M c="#D9394A" r={0.7} />
                </mesh>
                <mesh position={[0, 0.28, 0]}>
                  <sphereGeometry args={[0.065, 14, 10]} />
                  <M c="#FFFFFF" r={1} />
                </mesh>
              </group>
              <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[0.28, 0.062, 12, 32]} />
                <M c="#FFFFFF" r={1} />
              </mesh>
            </group>
          ) : (
            <group position={[0, 0.07, 0.01]}>
              <mesh castShadow>
                <sphereGeometry args={[0.285, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
                <M c={C.hat} r={0.95} />
              </mesh>
              <mesh position={[0, 0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.272, 0.045, 10, 28]} />
                <M c={C.hatRib} r={0.95} />
              </mesh>
              <mesh position={[0, 0.3, 0]} castShadow>
                <sphereGeometry args={[0.075, 14, 10]} />
                <M c={C.pom} r={1} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}
