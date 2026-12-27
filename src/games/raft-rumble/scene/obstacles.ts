import * as THREE from 'three';
import { DECK } from '../sim/config';
import { gateGap, rightOf, type Course, type Obstacle } from '../sim/course';
import type { SimState } from '../sim/types';
import { at, discard, hash, paint, painted, paintedShiny, paintedToon, weld } from './kit';

const PINK = '#ff5f9e', DEEP = '#d9327a', CREAM = '#fff4ea', YELLOW = '#ffd24d';
const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
const foamGeo = new THREE.RingGeometry(1, 1.32, 20).rotateX(-Math.PI / 2);
foamGeo.userData.shared = true;

const swirlMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uWay: { value: 1 } },
  vertexShader: 'varying vec2 vP; void main() { vP = position.xz; vec3 p = position; p.y -= (1.0 - clamp(length(vP), 0.0, 1.0)) * 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
  fragmentShader: 'uniform float uTime; uniform float uWay; varying vec2 vP; void main() { float r = length(vP); float a = atan(vP.y, vP.x) * uWay; float b = sin(a * 3.0 + log(r + 0.05) * 7.0 + uTime * -6.0); vec3 c = mix(vec3(0.02, 0.36, 0.52), vec3(0.85, 1.0, 1.0), smoothstep(0.35, 0.6, b)); gl_FragColor = vec4(c, smoothstep(1.0, 0.75, r) * 0.9);\n#include <colorspace_fragment>\n}',
});

/** A bar along x made of alternating bands. */
function candy(len: number, r: number, a: string, b: string, bands = Math.max(2, Math.round(len / 0.9))) {
  return Array.from({ length: bands }, (_, i) => paint(new THREE.CylinderGeometry(r, r, len / bands, 12), i % 2 ? b : a, at(-len / 2 + (i + 0.5) * (len / bands), 0, 0, 1, 1, 1, 0, 0, Math.PI / 2)));
}
const ball = (r: number, colour: string, x = 0, y = 0, z = 0) => paint(new THREE.SphereGeometry(r, 12, 9), colour, at(x, y, z));

function rockShape(o: Obstacle) {
  const g = new THREE.IcosahedronGeometry(o.r * 1.12, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.86 + hash(Math.round(x * 50) + o.phase * 99, Math.round(y * 50) + Math.round(z * 50) * 3) * 0.26;
    p.setXYZ(i, x * k, y * k * 1.15 + o.r * 0.2, z * k);
  }
  g.computeVertexNormals();
  const cap = new THREE.IcosahedronGeometry(o.r * 0.62, 1);
  return weld([paint(g, hash(o.id) > 0.5 ? '#8d7bb8' : '#7a6ca8'), paint(cap, '#8fd39a', at(0, o.r * 1.0, 0, 1, 0.45, 1))]);
}

interface Live { o: Obstacle; g: THREE.Group; move?: (t: number) => void }

function build(o: Obstacle, half: number): Live {
  const g = new THREE.Group();
  const [rx, rz] = rightOf(o.h);
  g.position.set(o.x, o.y, o.z);
  g.rotation.y = -o.h;
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material = paintedToon) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const foam = (r: number, x = 0) => { const m = new THREE.Mesh(foamGeo, foamMat); m.scale.setScalar(r); m.position.set(x, 0.12, 0); g.add(m); return m; };
  const slide = (t: number) => { const off = o.amp * Math.sin(o.w * t + o.phase); g.position.set(o.x + rx * off, o.y + Math.sin(t * 2 + o.phase) * 0.06, o.z + rz * off); return off; };
  switch (o.kind) {
    case 'rock': { add(rockShape(o), painted); const f = foam(o.r * 1.05); return { o, g, move: (t) => f.scale.setScalar(o.r * (1.05 + Math.sin(t * 3 + o.phase) * 0.07)) }; }
    case 'spikes': {
      const parts = candy(o.len, 0.42, PINK, CREAM).map((x) => x.applyMatrix4(at(0, 0.45, 0)));
      for (let x = -o.len / 2 + 0.45; x < o.len / 2; x += 0.8) for (const [ax, y, z] of [[0, 1.05, 0], [Math.PI / 2, 0.45, 0.6], [-Math.PI / 2, 0.45, -0.6]]) parts.push(paint(new THREE.ConeGeometry(0.2, 0.55, 6), DEEP, at(x, y, z, 1, 1, 1, ax)));
      parts.push(ball(0.62, DEEP, (-o.side * o.len) / 2, 0.45), ball(0.7, YELLOW, (o.side * o.len) / 2, 0.5));
      add(weld(parts), paintedShiny);
      return { o, g };
    }
    case 'log': {
      const bark = new THREE.CylinderGeometry(o.r, o.r * 0.94, o.len + o.r, 9).rotateZ(Math.PI / 2);
      const m = add(weld([paint(bark, '#a5683f'), paint(new THREE.CylinderGeometry(o.r * 0.82, o.r * 0.82, o.len + o.r + 0.06, 9).rotateZ(Math.PI / 2), '#f0cf9f'), paint(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 6), '#8a5434', at(o.len * 0.2, o.r * 1.1, 0, 1, 1, 1, 0, 0, 0.4)), ball(0.34, '#7fd08a', o.len * 0.27, o.r * 1.6, 0)]), painted);
      m.position.y = 0.15;
      return { o, g, move: (t) => { const off = slide(t); m.rotation.x = -off * 0.8; } };
    }
    case 'gate': {
      const wall = half + 1.5;
      const arms = [-1, 1].map((side) => { const m = add(weld([...candy(12, 0.5, side > 0 ? PINK : '#8a62da', CREAM), ball(0.72, YELLOW, -side * 6)]), paintedShiny); m.position.y = 0.55; return { m, side }; });
      for (const side of [-1, 1]) add(weld([paint(new THREE.CylinderGeometry(0.5, 0.62, 3.4, 8), '#7a4fd0', at(side * wall - o.lat, 1.2, 0)), ball(0.6, YELLOW, side * wall - o.lat, 3.1)]));
      return { o, g, move: (t) => { const gap = gateGap(o, t) / 2; for (const { m, side } of arms) m.position.x = side * (gap + o.r + 6); } };
    }
    case 'bridge': {
      const legs = [paint(new THREE.CylinderGeometry(o.r, o.r * 1.2, 5, 9), '#c9839a', at(0, 1.9, -o.len / 2)), paint(new THREE.CylinderGeometry(o.r, o.r * 1.2, 5, 9), '#c9839a', at(0, 1.9, o.len / 2)), paint(new THREE.BoxGeometry(o.r * 1.7, 4.4, o.len), '#d998aa', at(0, 1.6, 0))];
      foam(o.r * 1.5);
      if (o.lat <= 0) {
        // One pillar carries the walkway for the whole bridge.
        const span = half * 2 + 7, n = Math.round(span / 0.7);
        for (let i = 0; i < n; i++) { const x = -span / 2 + (i + 0.5) * (span / n), sag = 4.75 - Math.cos((x / span) * Math.PI) * -0.35; legs.push(paint(new THREE.BoxGeometry(span / n - 0.09, 0.2, 2.5), i % 2 ? '#d99a64' : '#e8b27c', at(x - o.lat, sag, 0, 1, 1, 1, 0, 0, (hash(i, o.id) - 0.5) * 0.08))); if (i % 4 === 0) for (const z of [-1.2, 1.2]) legs.push(paint(new THREE.CylinderGeometry(0.09, 0.09, 1, 5), '#8a5a45', at(x - o.lat, sag + 0.55, z))); }
        for (const z of [-1.2, 1.2]) legs.push(paint(new THREE.CylinderGeometry(0.06, 0.06, span, 5), '#fff4ea', at(-o.lat, 6, z, 1, 1, 1, 0, 0, Math.PI / 2)));
      }
      add(weld(legs), painted);
      return { o, g };
    }
    case 'platform': {
      const parts = [paint(new THREE.TorusGeometry(o.r - 0.35, 0.42, 9, 20).rotateX(Math.PI / 2), hash(o.id) > 0.5 ? '#ffb23e' : '#ff7fb0', at(0, 0.25, 0)), paint(new THREE.CylinderGeometry(o.r - 0.4, o.r - 0.4, 0.3, 18), CREAM, at(0, 0.28, 0)), ball(0.34, '#7a4fd0', 0, 0.62, 0)];
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; parts.push(ball(0.13, '#7a4fd0', Math.cos(a) * 0.7, 0.44, Math.sin(a) * 0.7)); }
      const m = add(weld(parts), paintedShiny);
      return { o, g, move: (t) => { slide(t); m.rotation.y = t * 0.4; } };
    }
    case 'spinner': {
      const turn = add(weld([...candy(o.len * 2, o.r, PINK, CREAM, 8), ...candy(o.len * 2, o.r, PINK, CREAM, 8).map((x) => x.applyMatrix4(at(0, 0, 0, 1, 1, 1, 0, Math.PI / 2))), ...[0, 1, 2, 3].map((i) => ball(0.72, YELLOW, Math.cos((i * Math.PI) / 2) * o.len, 0, Math.sin((i * Math.PI) / 2) * o.len))]), paintedShiny);
      turn.position.y = 0.5;
      add(weld([paint(new THREE.CylinderGeometry(0.8, 1, 1.8, 10), '#7a4fd0', at(0, 0.5, 0)), ball(0.62, YELLOW, 0, 1.6)]));
      return { o, g, move: (t) => { turn.rotation.y = o.h - (o.w * t + o.phase); } };
    }
    case 'sweeper': {
      add(weld([paint(new THREE.CylinderGeometry(o.r * 0.85, o.r * 1.1, 2.4, 10), '#7a4fd0', at(0, 0.6, 0)), ball(0.75, YELLOW, 0, 2), ball(0.13, '#35204d', -0.25, 2.1, 0.7), ball(0.13, '#35204d', 0.25, 2.1, 0.7), paint(new THREE.TorusGeometry(0.22, 0.05, 5, 8, Math.PI), '#35204d', at(0, 1.95, 0.72, 1, 1, 1, 0, 0, Math.PI))]));
      foam(o.r * 1.4);
      const arm = (k: number) => [...candy(o.len, 0.3, PINK, CREAM, 9).map((x) => x.applyMatrix4(at((k * o.len) / 2, 0, 0))), ball(0.46, YELLOW, k * o.len)];
      const turn = add(weld([...arm(1), ...(o.amp > 1 ? arm(-1) : [])]), paintedShiny);
      turn.position.y = DECK + 0.36;
      return { o, g, move: (t) => { turn.rotation.y = o.h - (o.w * t + o.phase); } };
    }
    default: {
      const mat = swirlMat.clone(); mat.userData.own = true; mat.uniforms.uWay.value = Math.sign(o.w);
      const m = new THREE.Mesh(new THREE.RingGeometry(0.02, 1, 36, 8).rotateX(-Math.PI / 2), mat);
      m.scale.set(o.r + 1, 1.6, o.r + 1); m.position.y = 0.2; g.add(m);
      return { o, g, move: (t) => { mat.uniforms.uTime.value = t; } };
    }
  }
}

function arch(course: Course, s: number, finish: boolean) {
  const c = course.at(s), g = new THREE.Group(), w = c.hw + 0.6;
  g.position.set(c.x, c.y, c.z); g.rotation.y = -c.h;
  const parts = [-1, 1].flatMap((k) => candy(6.2, 0.55, finish ? '#35204d' : '#8a62da', CREAM, 6).map((x) => x.applyMatrix4(at(k * w, 2.6, 0, 1, 1, 1, 0, 0, Math.PI / 2))));
  if (finish) { const n = 16; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) parts.push(paint(new THREE.BoxGeometry((w * 2) / n, 0.75, 0.3), (i + j) % 2 ? '#35204d' : '#ffffff', at(-w + (i + 0.5) * ((w * 2) / n), 5.4 + j * 0.75, 0))); }
  else { parts.push(...candy(w * 2, 0.45, YELLOW, CREAM, 12).map((x) => x.applyMatrix4(at(0, 5.7, 0)))); for (let i = 0; i < 9; i++) parts.push(paint(new THREE.ConeGeometry(0.4, 0.8, 3), ['#ff5f9e', '#8a62da', '#3ec6b8'][i % 3], at(-w + ((i + 0.5) * w * 2) / 9, 4.95, 0, 1, 1, 0.3, Math.PI))); }
  const m = new THREE.Mesh(weld(parts), paintedShiny);
  m.castShadow = true; g.add(m);
  return g;
}

interface Toy { x: number; z: number; vx: number; vz: number; s: number; m: THREE.Mesh; spin: number }

/** Everything in the water, brought in ahead of the raft and cleared away behind. */
export class Obstacles {
  readonly group = new THREE.Group();
  private live = new Map<number, Live>();
  private arches = new Map<number, THREE.Group>();
  private toys = new Map<number, Toy>();
  constructor(private course: Course) {}

  update(st: SimState, t: number, dt: number) {
    const s = st.raft.s, near = this.course.between(s - 34, s + 125);
    for (const [id, l] of this.live) if (l.o.s < s - 34 || l.o.s > s + 126) { discard(l.g); this.live.delete(id); }
    for (const o of near) {
      let l = this.live.get(o.id);
      if (!l) { l = build(o, this.course.at(o.s).hw); this.live.set(o.id, l); this.group.add(l.g); }
      l.move?.(t);
    }
    const marks: [number, boolean][] = this.course.checkpoints.slice(1).map((c) => [c, false]);
    if (Number.isFinite(this.course.finish)) marks.push([this.course.finish, true]);
    for (const [c, end] of marks) {
      const have = this.arches.get(c), want = c > s - 30 && c < s + 125;
      if (want && !have) { const g = arch(this.course, c, end); this.arches.set(c, g); this.group.add(g); }
      if (!want && have) { discard(have); this.arches.delete(c); }
    }
    this.float(st, t, dt);
  }

  /** Bath toys. Pure decoration: they bob about and get shoved aside. */
  private float(st: SimState, t: number, dt: number) {
    const r = st.raft, step = 17;
    for (let k = Math.ceil((r.s - 20) / step); k <= (r.s + 100) / step; k++) {
      if (k < 1 || this.toys.has(k) || hash(k, 4) < 0.35) continue;
      const c = this.course.at(k * step + hash(k) * 8), [rx, rz] = rightOf(c.h), lat = (hash(k, 2) - 0.5) * 1.6 * (c.hw - 1);
      const duck = hash(k, 7) > 0.45;
      const parts = duck ? [ball(0.42, '#ffd23e', 0, 0.2), ball(0.28, '#ffd23e', 0, 0.68, -0.22), paint(new THREE.ConeGeometry(0.12, 0.25, 6), '#ff8a3d', at(0, 0.66, -0.58, 1, 1, 1, -Math.PI / 2)), ball(0.05, '#35204d', 0.13, 0.76, -0.45), ball(0.05, '#35204d', -0.13, 0.76, -0.45)]
        : Array.from({ length: 6 }, (_, i) => paint(new THREE.SphereGeometry(0.52, 4, 10, (i * Math.PI) / 3, Math.PI / 3), ['#ff5f9e', '#ffffff', '#ffd24d', '#ffffff', '#3ec6b8', '#ffffff'][i], at(0, 0.25, 0)));
      const m = new THREE.Mesh(weld(parts), paintedShiny); m.castShadow = true;
      this.group.add(m);
      this.toys.set(k, { x: c.x + rx * lat, z: c.z + rz * lat, vx: 0, vz: 0, s: k * step, m, spin: hash(k, 5) * 6 });
    }
    for (const [k, y] of this.toys) {
      const q = this.course.project(y.x, y.z, y.s); y.s = q.s;
      if (y.s < r.s - 28) { discard(y.m); this.toys.delete(k); continue; }
      const c = this.course.at(y.s), dx = y.x - r.x, dz = y.z - r.z, d = Math.hypot(dx, dz) || 1;
      if (d < 3.3) { const out = (3.3 - d) * 26; y.vx += (dx / d) * out * dt + r.vx * 0.05; y.vz += (dz / d) * out * dt + r.vz * 0.05; }
      if (Math.abs(q.lat) > c.hw - 0.6) { const [rx, rz] = rightOf(c.h), k2 = -Math.sign(q.lat) * 5 * dt; y.vx += rx * k2; y.vz += rz * k2; }
      y.vx *= Math.exp(-1.2 * dt); y.vz *= Math.exp(-1.2 * dt);
      y.x += y.vx * dt; y.z += y.vz * dt; y.spin += (Math.hypot(y.vx, y.vz) * 0.5 + 0.2) * dt;
      y.m.position.set(y.x, c.y + Math.sin(t * 2.4 + k) * 0.09, y.z);
      y.m.rotation.set(Math.sin(t * 2 + k) * 0.14, y.spin, Math.cos(t * 1.7 + k) * 0.14);
    }
  }
  dispose() { for (const l of this.live.values()) discard(l.g); for (const a of this.arches.values()) discard(a); for (const y of this.toys.values()) discard(y.m); }
}
