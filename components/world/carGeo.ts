import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Mobil low-poly buatan sendiri (ukuran nyata ± 1,8 × 1,5 × 3,9 m, depan menghadap -z).
 * Dipecah jadi 3 geometri supaya bisa di-instance dengan 3 draw call saja untuk ratusan mobil:
 *  - body  : bodi bawah membulat + atap (diwarnai per mobil)
 *  - dark  : kaca kabin + 4 roda + bumper
 *  - lights: lampu depan putih & lampu belakang merah (warna per-vertex)
 */
export type CarGeos = { body: THREE.BufferGeometry; dark: THREE.BufferGeometry; lights: THREE.BufferGeometry };

const clean = (g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== "position" && k !== "normal") n.deleteAttribute(k);
  return n;
};

function painted(g: THREE.BufferGeometry, hex: string) {
  const n = clean(g);
  const c = new THREE.Color(hex);
  const arr = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) {
    arr[i] = c.r;
    arr[i + 1] = c.g;
    arr[i + 2] = c.b;
  }
  n.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return n;
}

let cache: CarGeos | null = null;

export function carGeos(): CarGeos {
  if (cache) return cache;
  const lower = new RoundedBoxGeometry(1.8, 0.6, 3.9, 2, 0.16).translate(0, 0.55, 0);
  const hood = new RoundedBoxGeometry(1.72, 0.12, 1.0, 1, 0.05).translate(0, 0.86, -1.35);
  const roof = new RoundedBoxGeometry(1.5, 0.09, 1.55, 1, 0.04).translate(0, 1.42, 0.2);
  const body = mergeGeometries([lower, hood, roof].map(clean))!;

  // kaca kabin: trapesium (kaca depan & belakang miring) diekstrusi selebar mobil
  const prof = new THREE.Shape();
  prof.moveTo(-0.95, 0.84);
  prof.lineTo(1.3, 0.84);
  prof.lineTo(0.98, 1.38);
  prof.lineTo(-0.5, 1.38);
  prof.closePath();
  const glass = new THREE.ExtrudeGeometry(prof, { depth: 1.56, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.78, 0, 0);
  const parts: THREE.BufferGeometry[] = [glass];
  for (const x of [-0.8, 0.8])
    for (const z of [-1.22, 1.22]) parts.push(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14).rotateZ(Math.PI / 2).translate(x, 0.36, z));
  parts.push(new THREE.BoxGeometry(1.7, 0.16, 0.12).translate(0, 0.36, -1.94));
  parts.push(new THREE.BoxGeometry(1.7, 0.16, 0.12).translate(0, 0.36, 1.94));
  const dark = mergeGeometries(parts.map(clean))!;

  const lights = mergeGeometries([
    painted(new THREE.BoxGeometry(0.42, 0.14, 0.06).translate(-0.58, 0.68, -1.96), "#FFF4CF"),
    painted(new THREE.BoxGeometry(0.42, 0.14, 0.06).translate(0.58, 0.68, -1.96), "#FFF4CF"),
    painted(new THREE.BoxGeometry(0.46, 0.12, 0.06).translate(-0.56, 0.72, 1.96), "#E3343E"),
    painted(new THREE.BoxGeometry(0.46, 0.12, 0.06).translate(0.56, 0.72, 1.96), "#E3343E"),
  ])!;

  cache = { body, dark, lights };
  return cache;
}
