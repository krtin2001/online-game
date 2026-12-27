import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Give a shape one flat colour, baked into its corners, so many shapes can share a material. */
export function paint(g: THREE.BufferGeometry, colour: string, m?: THREE.Matrix4): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  if (m) out.applyMatrix4(m);
  const c = new THREE.Color(colour), n = out.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  out.setAttribute('color', new THREE.BufferAttribute(a, 3));
  out.deleteAttribute('uv');
  return out;
}
const e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
export const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz));
export function weld(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts)!;
  parts.forEach((x) => x.dispose());
  return g;
}

const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1);
ramp.needsUpdate = true;
/** Three-step cartoon shading. */
export const toon = (colour: string) => new THREE.MeshToonMaterial({ color: colour, gradientMap: ramp });

/** Shared by everything painted with `paint`. */
export const painted = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const paintedToon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
export const paintedShiny = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x665566 });

/** Repeatable pseudo-random number from two numbers. */
export const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Free the geometry and one-off materials of something leaving the scene. */
export function discard(o: THREE.Object3D) {
  o.removeFromParent();
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    const mat = m.material as THREE.Material | undefined;
    if (mat?.userData?.own) { (mat as THREE.SpriteMaterial).map?.dispose(); mat.dispose(); }
  });
}
