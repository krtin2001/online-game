import * as THREE from 'three';
import { DS, rightOf, type Course } from '../sim/course';
import { at, discard, hash, paint, painted, weld } from './kit';

const S0 = -40;
const CHUNK = 20;
const LAND = ['#e9836f', '#f29a7c', '#f7b48c', '#e58fa3', '#f6c39c'];

const water = new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: { value: 0 } },
  fog: true,
  vertexShader: /* glsl */ `
    attribute vec4 aRiver; // lateral metres, distance along, half width, falling
    attribute float aRough;
    uniform float uTime;
    varying vec4 vRiver; varying float vRough; varying float vLift;
    #include <fog_pars_vertex>
    void main() {
      vRiver = aRiver; vRough = aRough;
      vec3 p = position;
      float amp = 0.05 + aRough * 0.16;
      vLift = sin(aRiver.y * 0.7 - uTime * 2.6 + aRiver.x * 0.5) + sin(aRiver.x * 1.1 + uTime * 1.7);
      p.y += vLift * amp;
      vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    varying vec4 vRiver; varying float vRough; varying float vLift;
    #include <fog_pars_fragment>
    float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      float x = vRiver.x, s = mod(vRiver.y, 1000.0), edge = vRiver.z - abs(x);
      vec3 deep = vec3(0.035, 0.60, 0.72), mid = vec3(0.09, 0.76, 0.80), pale = vec3(0.45, 0.93, 0.87);
      float run = uTime * (2.2 + vRough * 2.5);
      float swirl = noise(vec2(x * 0.45, s * 0.22 - run * 0.35));
      vec3 c = mix(deep, mid, smoothstep(0.25, 0.75, swirl + vLift * 0.08));
      c = mix(pale, c, smoothstep(0.2, 3.2, edge));
      // Long cartoon ripples sliding downstream
      float ripple = noise(vec2(x * 1.3 + swirl * 1.5, s * 0.42 - run));
      c = mix(c, vec3(0.80, 1.0, 0.97), smoothstep(0.70 - vRough * 0.12, 0.74 - vRough * 0.12, ripple) * 0.75);
      // Lacy foam along the banks
      float lace = noise(vec2(x * 1.6, s * 0.9 - run * 0.5)) * 0.9;
      c = mix(c, vec3(1.0), step(edge - 0.15, lace) * 0.92);
      // White water over a drop
      float fall = noise(vec2(x * 2.6, s * 0.5 - uTime * 6.0));
      c = mix(c, vec3(0.93, 1.0, 1.0), vRiver.w * smoothstep(0.25, 0.6, fall));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});

/** Trees, cacti and toadstools, all from the same few shapes. */
function plant(kind: number, x: number, y: number, z: number, k: number): THREE.BufferGeometry[] {
  const g: THREE.BufferGeometry[] = [];
  if (kind < 0.36) {
    g.push(paint(new THREE.CylinderGeometry(0.16, 0.26, 1.5, 5), '#8a5a45', at(x, y + 0.7 * k, z, k)));
    g.push(paint(new THREE.IcosahedronGeometry(1.05, 1), '#5cc98a', at(x, y + 2 * k, z, k, k * 0.95, k)), paint(new THREE.IcosahedronGeometry(0.7, 1), '#8be0a0', at(x + 0.55 * k, y + 2.6 * k, z + 0.2, k)));
  } else if (kind < 0.62) {
    g.push(paint(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 5), '#8a5a45', at(x, y + 0.4 * k, z, k)));
    for (let i = 0; i < 3; i++) g.push(paint(new THREE.ConeGeometry(1.05 - i * 0.27, 1.2, 7), ['#2f9e83', '#42b894', '#63d1a6'][i], at(x, y + (1.2 + i * 0.75) * k, z, k)));
  } else if (kind < 0.8) {
    g.push(paint(new THREE.CylinderGeometry(0.24, 0.32, 1, 7), '#fff1df', at(x, y + 0.5 * k, z, k)));
    g.push(paint(new THREE.SphereGeometry(0.85, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), '#f0608f', at(x, y + 0.9 * k, z, k)));
    for (const [a, b] of [[0, 0.5], [2, 0.45], [4, 0.55]]) g.push(paint(new THREE.IcosahedronGeometry(0.14, 0), '#fff8f1', at(x + Math.cos(a) * b * k, y + 1.52 * k, z + Math.sin(a) * b * k, k)));
  } else {
    g.push(paint(new THREE.CapsuleGeometry(0.34, 1.5, 3, 7), '#4fb87d', at(x, y + 1 * k, z, k)));
    g.push(paint(new THREE.CapsuleGeometry(0.2, 0.6, 3, 6), '#4fb87d', at(x + 0.6 * k, y + 1.3 * k, z, k)), paint(new THREE.IcosahedronGeometry(0.2, 0), '#ffd24d', at(x, y + 2.15 * k, z, k)));
  }
  return g;
}

/** Water, canyon and scenery, built a stretch at a time just ahead of the raft. */
export class River {
  readonly group = new THREE.Group();
  private chunks = new Map<number, THREE.Object3D[]>();
  constructor(private course: Course, private shadows: boolean) {}

  update(s: number, time: number) {
    water.uniforms.uTime.value = time % 600;
    const first = Math.max(0, Math.floor((s - 36 - S0) / (CHUNK * DS))), last = Math.floor((s + 135 - S0) / (CHUNK * DS));
    for (const [k, list] of this.chunks) if (k < first || k > last) { list.forEach(discard); this.chunks.delete(k); }
    let built = 0;
    for (let k = first; k <= last; k++) {
      if (this.chunks.has(k) || (k + 1) * CHUNK >= this.course.samples.length) continue;
      // One a frame once under way, so there's never a hitch.
      if (built++ > 0 && this.chunks.size > 3) break;
      const list = [this.water(k), this.land(k)];
      this.chunks.set(k, list);
      this.group.add(...list);
    }
  }
  dispose() { for (const list of this.chunks.values()) list.forEach(discard); this.chunks.clear(); }

  private water(k: number) {
    const ss = this.course.samples, cols = 9, pos: number[] = [], river: number[] = [], rough: number[] = [], index: number[] = [];
    for (let i = 0; i <= CHUNK; i++) {
      const c = ss[k * CHUNK + i], after = ss[Math.min(ss.length - 1, k * CHUNK + i + 1)], before = ss[Math.max(0, k * CHUNK + i - 1)];
      const [rx, rz] = rightOf(c.h);
      const falling = Math.max(before.y - c.y, c.y - after.y) > 0.5 ? 1 : 0;
      for (let j = 0; j < cols; j++) {
        const lat = (j / (cols - 1) - 0.5) * 2 * (c.hw + 1.4);
        pos.push(c.x + rx * lat, c.y, c.z + rz * lat);
        river.push(lat, k * CHUNK * DS + i * DS, c.hw, falling);
        rough.push(c.rough);
        if (i < CHUNK && j < cols - 1) { const a = i * cols + j; index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aRiver', new THREE.Float32BufferAttribute(river, 4));
    g.setAttribute('aRough', new THREE.Float32BufferAttribute(rough, 1));
    g.setIndex(index);
    return new THREE.Mesh(g, water);
  }

  private land(k: number) {
    const ss = this.course.samples;
    // Distance out from the water, height above it, and how much each step wobbles.
    const out = [-0.5, 0.35, 0.9, 2.4, 3.1, 6.5, 7.6, 13, 26], up = [-1.8, 0.35, 1.5, 1.8, 3.6, 4, 6.4, 7, 9], wob = [0, 0.3, 0.35, 0.6, 0.4, 1, 0.5, 1.5, 2];
    const pos: number[] = [], col: number[] = [], extras: THREE.BufferGeometry[] = [];
    const c1 = new THREE.Color();
    const point = (i: number, side: number, j: number) => {
      const c = ss[i], [rx, rz] = rightOf(c.h);
      const w = (hash(i * 3.1 + side * 7, j) - 0.5) * wob[j];
      const lat = side * (c.hw + out[j] + Math.abs(w));
      return [c.x + rx * lat, c.y + up[j] + w * 0.8, c.z + rz * lat] as const;
    };
    for (const side of [-1, 1]) for (let i = 0; i < CHUNK; i++) {
      const n = k * CHUNK + i;
      for (let j = 0; j < out.length - 1; j++) {
        const a = point(n, side, j), b = point(n + 1, side, j), c = point(n, side, j + 1), d = point(n + 1, side, j + 1);
        const flat = j === 2 || j === 4 || j >= 6;
        // Tops are grassy; faces show banded rock.
        c1.set(flat ? (hash(n, j) > 0.5 ? '#9ddc92' : '#8bd18b') : LAND[(j + Math.floor(hash(n * 0.13, j) * 2.4)) % LAND.length]);
        const v = 0.94 + hash(n, j + side) * 0.1;
        for (const q of side > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]) { pos.push(...q); col.push(c1.r * v, c1.g * v, c1.b * v); }
      }
      const roll = hash(n * 1.7, side * 5);
      if (roll > 0.42) { const j = roll > 0.72 ? 3 : 5; const [x, y, z] = point(n, side, j); const [x2, , z2] = point(n, side, j + 1); const u = j === 5 ? 0.35 : 0; extras.push(...plant(hash(n, side + 9), x + (x2 - x) * u, y - 0.1, z + (z2 - z) * u, 0.7 + hash(n, 3) * 0.6)); }
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    shape.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    shape.computeVertexNormals();
    const m = new THREE.Mesh(weld([shape, ...extras]), painted);
    m.receiveShadow = this.shadows;
    return m;
  }
}
