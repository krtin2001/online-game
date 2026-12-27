import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { prefersLessMotion } from '@/utils/confetti';
import { RiverSound, sound } from '../audio';
import { COLOURS } from '../characters';
import { RAFT_R } from '../sim/config';
import { forward, rightOf, type Sample } from '../sim/course';
import type { SimEvent } from '../sim/types';
import type { Session } from '../play/session';
import { Critter } from './critter';
import { at, discard, paint, paintedShiny, painted, weld } from './kit';
import { Obstacles } from './obstacles';
import { River } from './river';

/** Which way the camera looks, so "up" on the stick is always "away from you". */
export const camera = { heading: 0, orbit: 0 };

const SKY = '#ffe9df';

class RaftModel {
  readonly group = new THREE.Group();
  private tube: THREE.Mesh;
  private squash = 0; private v = 0;
  constructor(shadows: boolean) {
    const n = 16, parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) parts.push(paint(new THREE.TorusGeometry(RAFT_R - 0.42, 0.42, 12, 5, (Math.PI * 2) / n), i % 2 ? '#fff6ee' : '#ff5f9e', new THREE.Matrix4().makeRotationX(-Math.PI / 2).multiply(new THREE.Matrix4().makeRotationZ((i / n) * Math.PI * 2))));
    this.tube = new THREE.Mesh(weld(parts), paintedShiny);
    this.tube.position.y = 0.34; this.tube.castShadow = shadows;
    const deck = [[2.3, '#ffd24d', 0.44], [1.75, '#fff0c9', 0.47], [1.2, '#ffb84d', 0.485], [0.62, '#fff6ee', 0.5]].map(([r, c, y]) => paint(new THREE.CylinderGeometry(r as number, r as number, 0.06, 28), c as string, at(0, (y as number) - 0.03, 0)));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; deck.push(paint(new THREE.TorusGeometry(0.2, 0.05, 6, 10, Math.PI), '#7a4fd0', at(Math.cos(a) * 2.32, 0.7, Math.sin(a) * 2.32, 1, 1, 1, 0, -a + Math.PI / 2))); }
    const floor = new THREE.Mesh(weld(deck), painted); floor.receiveShadow = shadows;
    this.group.add(this.tube, floor);
  }
  bump(n: number) { this.v -= Math.min(4, n * 0.5); }
  update(st: Session['view'], dt: number) {
    const r = st.raft, g = this.group;
    this.v += (-this.squash * 160 - this.v * 9) * dt; this.squash = THREE.MathUtils.clamp(this.squash + this.v * dt, -0.25, 0.25);
    g.position.set(r.x, r.y, r.z);
    g.rotation.set(0, 0, 0);
    g.rotateZ(-Math.atan(r.tx)); g.rotateX(Math.atan(r.tz)); g.rotateY(-r.yaw);
    // Goes saggy as the air runs out.
    const sag = 0.62 + 0.38 * (r.air / 100) - (st.phase === 'sinking' ? Math.min(0.35, st.phaseT * 0.3) : 0);
    this.tube.scale.set(1 - this.squash * 0.3, sag + this.squash, 1 - this.squash * 0.3);
  }
}

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; age: number; size: number; grow: number; g: number; floor: number }
/** One pool of little blobs does splashes, foam, farts, stars and confetti. */
class Bits {
  readonly mesh: THREE.InstancedMesh;
  private bits: (Bit | null)[]; private next = 0; private m = new THREE.Matrix4(); private c = new THREE.Color();
  constructor(private max: number) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ emissive: '#666666' }), max);
    this.mesh.frustumCulled = false; this.bits = Array(max).fill(null);
    for (let i = 0; i < max; i++) { this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); this.mesh.setColorAt(i, this.c); }
  }
  add(colour: string, b: Omit<Bit, 'age' | 'grow' | 'g' | 'floor'> & Partial<Bit>) { const i = this.next; this.next = (i + 1) % this.max; this.bits[i] = { age: 0, grow: 0, g: 12, floor: -1e9, ...b }; this.mesh.setColorAt(i, this.c.set(colour)); this.mesh.instanceColor!.needsUpdate = true; }
  update(dt: number) {
    for (let i = 0; i < this.max; i++) {
      const b = this.bits[i]; if (!b) continue;
      b.age += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.g < 1) { const k = Math.exp(-2.2 * dt); b.vx *= k; b.vz *= k; b.vy *= k; }
      if (b.age > b.life || b.y < b.floor) { this.bits[i] = null; this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); continue; }
      const u = b.age / b.life, s = (b.size + b.grow * u) * (u > 0.6 ? (1 - u) / 0.4 : 1);
      this.m.makeScale(s, b.floor > -1e8 && b.g === 0 ? s * 0.25 : s, s).setPosition(b.x, b.y, b.z); this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function Stage({ session, names, onQuality }: { session: Session; names: boolean; onQuality: (dpr: number) => void }) {
  const { scene, camera: cam, size, gl } = useThree();
  const calm = useMemo(prefersLessMotion, []);
  const world = useMemo(() => {
    const root = new THREE.Group();
    const river = new River(session.course, true), obstacles = new Obstacles(session.course), raft = new RaftModel(true), bits = new Bits(260);
    const critters = session.race.seats.map((s, i) => new Critter(s.profile, i, i === session.me, names));
    const sun = new THREE.DirectionalLight('#fff3dc', 2.5);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 24, bottom: -12, near: 1, far: 70 });
    root.add(river.group, obstacles.group, raft.group, bits.mesh, ...critters.map((c) => c.group), sun, sun.target, new THREE.HemisphereLight('#e8f6ff', '#d8a0a8', 1.75));
    const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying float vY; void main() { vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vY; void main() { vec3 c = mix(vec3(1.0, 0.82, 0.74), vec3(0.42, 0.78, 0.96), smoothstep(0.0, 0.42, vY)); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}' }));
    root.add(sky);
    return { root, river, obstacles, raft, bits, critters, sun, sky, rush: new RiverSound() };
  }, [session, names]);

  useEffect(() => {
    scene.add(world.root);
    scene.fog = new THREE.Fog(SKY, 62, 128);
    return () => {
      scene.remove(world.root);
      world.river.dispose(); world.obstacles.dispose(); world.critters.forEach((c) => c.dispose());
      discard(world.raft.group); world.bits.mesh.dispose(); world.bits.mesh.geometry.dispose(); (world.bits.mesh.material as THREE.Material).dispose(); world.sky.geometry.dispose(); (world.sky.material as THREE.Material).dispose(); world.sun.dispose(); world.rush.stop();
    };
  }, [scene, world]);

  // Drag with a mouse to look around; it drifts back when you let go.
  useEffect(() => {
    const el = gl.domElement; let from: number | null = null;
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse') { from = e.clientX - camera.orbit * -260; el.setPointerCapture(e.pointerId); } };
    const move = (e: PointerEvent) => { if (from !== null) camera.orbit = THREE.MathUtils.clamp((from - e.clientX) / 260, -1.1, 1.1); };
    const up = () => { from = null; look.current.held = false; };
    const hold = () => { if (from !== null) look.current.held = true; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointermove', hold); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointermove', hold); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); camera.orbit = 0; };
  }, [gl]);

  const look = useRef({ held: false, ready: false, pos: new THREE.Vector3(), aim: new THREE.Vector3(), shake: 0, heading: 0, foam: 0, slow: 0, frames: 0, spent: 0, dpr: gl.getPixelRatio(), y: 0 });

  const react = (e: SimEvent) => {
    const { bits, critters, raft } = world, c = critters[e.p];
    sound(e, session.me);
    const spray = (n: number, up: number, out: number, colours = ['#ffffff', '#c8fbf6', '#8df0ea']) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 1) * out; bits.add(colours[i % colours.length], { x: e.x + Math.cos(a) * 0.3, y: e.y + 0.1, z: e.z + Math.sin(a) * 0.3, vx: Math.cos(a) * v, vy: rnd(0.5, 1) * up, vz: Math.sin(a) * v, life: rnd(0.5, 1), size: rnd(0.07, 0.19) }); } };
    const shake = (n: number) => { if (!calm) look.current.shake = Math.min(1, Math.max(look.current.shake, n)); };
    switch (e.k) {
      case 'fart': {
        c?.fart();
        const dx = -Math.sin(e.n), dz = Math.cos(e.n), r = session.view.raft;
        for (let i = 0; i < 15; i++) bits.add(['#d8f58a', '#b9ec7e', '#f4ffc2', '#a8e6a1'][i % 4], { x: e.x, y: e.y + rnd(-0.1, 0.15), z: e.z, vx: r.vx * 0.8 + dx * rnd(1, 5) + rnd(-1, 1), vy: rnd(0.2, 1.7), vz: r.vz * 0.8 + dz * rnd(1, 5) + rnd(-1, 1), life: rnd(0.7, 1.4), size: rnd(0.08, 0.2), grow: rnd(0.2, 0.5), g: -0.4 });
        for (let i = 0; i < 5; i++) bits.add('#ffd24d', { x: e.x, y: e.y, z: e.z, vx: r.vx + dx * rnd(3, 7) + rnd(-2, 2), vy: rnd(2, 4), vz: r.vz + dz * rnd(3, 7) + rnd(-2, 2), life: 0.7, size: 0.08 });
        shake(0.22); break;
      }
      case 'jump': c?.kick(3.2); break;
      case 'land': c?.kick(-3); break;
      case 'splash': spray(20, 6.5, 3.2); break;
      case 'drop': raft.bump(e.n); for (let i = 0; i < 46; i++) { const a = rnd(0, 6.28), v = rnd(2, 6), r = session.view.raft; bits.add(['#ffffff', '#c8fbf6', '#8df0ea'][i % 3], { x: r.x + Math.cos(a) * RAFT_R, y: r.y + 0.1, z: r.z + Math.sin(a) * RAFT_R, vx: r.vx + Math.cos(a) * v, vy: rnd(3, 8), vz: r.vz + Math.sin(a) * v, life: rnd(0.6, 1.2), size: rnd(0.1, 0.26) }); } shake(0.75); break;
      case 'hit': raft.bump(e.n); spray(Math.min(16, 4 + e.n * 2), 4, 3.5, ['#ffffff', '#ffd24d', '#ff9ec4']); if (e.n > 2) shake(Math.min(0.9, e.n * 0.11)); break;
      case 'bank': raft.bump(e.n * 0.6); spray(6, 3, 2.5); if (e.n > 3) shake(e.n * 0.07); break;
      case 'whack': spray(9, 4, 4, ['#ffd24d', '#ffffff', '#ff5f9e']); shake(0.35); break;
      case 'bump': spray(4, 2.5, 2, ['#ffd24d', '#fff6ee']); break;
      case 'board': spray(8, 3, 1.5); break;
      case 'bubble': spray(10, 2, 3, ['#ffffff', '#dffcff']); break;
      case 'check': for (let i = 0; i < 26; i++) bits.add(['#ff5f9e', '#ffd24d', '#8a62da', '#3ec6b8'][i % 4], { x: e.x + rnd(-3, 3), y: e.y + 4, z: e.z + rnd(-2, 2), vx: rnd(-2, 2) + session.view.raft.vx, vy: rnd(1, 5), vz: rnd(-2, 2) + session.view.raft.vz, life: rnd(1, 1.7), size: rnd(0.07, 0.13), g: 6 }); break;
      case 'sink': spray(40, 7, 5); shake(0.9); break;
    }
  };

  const here = useMemo(() => ({}) as Sample, []);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1), L = look.current;
    session.frame(raw);
    const st = session.view, r = st.raft, { course } = session, t = st.t;
    for (const e of session.events.splice(0)) react(e);
    course.at(r.s, here);
    world.river.update(r.s, t + 10);
    world.obstacles.update(st, t, dt);
    world.raft.update(st, dt);
    st.players.forEach((p, i) => world.critters[i].update(p, r, st, t, dt));
    world.rush.update(st, here.rough, !session.paused);

    // A frill of foam round the raft, and streaks behind it.
    L.foam -= dt;
    if (L.foam <= 0 && !session.paused && st.phase !== 'count') {
      L.foam = 0.035;
      const v = Math.hypot(r.vx, r.vz) || 1, a = Math.atan2(-r.vz, -r.vx) + rnd(-1.5, 1.5);
      if (v > 2 && r.vy > -3) world.bits.add('#ffffff', { x: r.x + Math.cos(a) * (RAFT_R + 0.1), y: r.y + 0.14, z: r.z + Math.sin(a) * (RAFT_R + 0.1), vx: r.vx * 0.25, vy: 0, vz: r.vz * 0.25, life: rnd(0.5, 1), size: rnd(0.12, 0.24), grow: 0.3, g: 0, floor: -1e7 });
      for (const p of st.players) if (p.mode === 'swim') world.bits.add('#e6fffc', { x: p.x + rnd(-0.4, 0.4), y: p.y + 0.5, z: p.z + rnd(-0.4, 0.4), vx: p.vx * 0.5, vy: rnd(1.5, 3), vz: p.vz * 0.5, life: 0.4, size: rnd(0.05, 0.12) });
    }
    if (st.phase === 'won' && Math.random() < dt * 60) world.bits.add(['#ff5f9e', '#ffd24d', '#8a62da', '#3ec6b8', '#ffffff'][Math.floor(rnd(0, 5))], { x: r.x + rnd(-6, 6), y: r.y + rnd(5, 8), z: r.z + rnd(-6, 4), vx: rnd(-1, 1), vy: 0, vz: rnd(-1, 1), life: 2.4, size: rnd(0.07, 0.14), g: 2.5 });
    world.bits.update(session.paused ? 0 : dt);

    // Camera: behind the raft along the river, looking a little ahead, wider on tall screens.
    if (!L.held) camera.orbit *= Math.exp(-1.8 * dt);
    const ahead = course.at(r.s + 7).h, k = 1 - Math.exp(-2.6 * dt);
    L.heading = L.ready ? L.heading + Math.atan2(Math.sin(ahead - L.heading), Math.cos(ahead - L.heading)) * k : ahead;
    camera.heading = L.heading;
    const tall = size.width / size.height < 0.8;
    const win = st.phase === 'won' ? Math.min(1, st.phaseT / 1.5) : 0;
    const back = (tall ? 14.5 : 12) - win * 3.5, high = (tall ? 11.5 : 8.6) - win * 3.5;
    const [fx, fz] = forward(L.heading + camera.orbit + (calm ? 0 : win * Math.sin(st.phaseT * 0.5) * 0.7)), [cx, cz] = rightOf(L.heading);
    // Lean towards midstream so the canyon walls stay out of the way.
    const lat = course.project(r.x, r.z, r.s).lat;
    const y = (L.y = L.ready ? L.y + (r.y - L.y) * (1 - Math.exp(-5 * dt)) : r.y);
    const px = r.x - fx * back - cx * lat * 0.3, pz = r.z - fz * back - cz * lat * 0.3;
    const ease = L.ready && Math.hypot(L.pos.x - px, L.pos.z - pz) < 30 ? 1 - Math.exp(-7 * dt) : 1;
    L.pos.x += (px - L.pos.x) * ease; L.pos.z += (pz - L.pos.z) * ease; L.pos.y = y + high;
    const f = (tall ? 4.5 : 5.5) * (1 - win);
    L.aim.x += (r.x + fx * f - L.aim.x) * ease; L.aim.z += (r.z + fz * f - L.aim.z) * ease; L.aim.y = y + 0.8;
    L.ready = true;
    L.shake = Math.max(0, L.shake - dt * 1.7);
    const j = L.shake * L.shake * 0.55;
    cam.position.set(L.pos.x + rnd(-j, j), L.pos.y + rnd(-j, j), L.pos.z + rnd(-j, j));
    cam.lookAt(L.aim);
    const pc = cam as THREE.PerspectiveCamera, fov = tall ? 60 : 52;
    if (pc.fov !== fov) { pc.fov = fov; pc.updateProjectionMatrix(); }
    world.sky.position.copy(cam.position);
    world.sun.position.set(r.x + 13, r.y + 26, r.z + 9); world.sun.target.position.set(r.x, r.y, r.z - 5);

    // If frames are coming slowly, spend less on each: sharpness first, then shadows.
    L.frames++; L.spent += raw;
    if (L.spent > 1.5) {
      const fps = L.frames / L.spent; L.frames = 0; L.spent = 0;
      L.slow = fps < 42 ? L.slow + 1 : 0;
      if (L.slow >= 2) { L.slow = 0; if (L.dpr > 1) { L.dpr = Math.max(1, L.dpr - 0.35); onQuality(L.dpr); } else if (world.sun.castShadow) world.sun.castShadow = false; else if (L.dpr > 0.7) { L.dpr = 0.7; onQuality(0.7); } }
    }
  });
  return null;
}

export default function World({ session, names }: { session: Session; names: boolean }) {
  const setDpr = useRef<((n: number) => void) | null>(null);
  return (
    <Canvas shadows="percentage" dpr={Math.min(1.75, window.devicePixelRatio || 1)} camera={{ fov: 52, near: 0.3, far: 230, position: [0, 9, 12] }} gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={(s) => { s.gl.toneMapping = THREE.NoToneMapping; setDpr.current = s.setDpr; }} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} aria-label="The river">
      <Stage session={session} names={names} onQuality={(n) => setDpr.current?.(n)} />
    </Canvas>
  );
}

/** A character turning on the spot, for menus. */
function Podium({ profile, party }: { profile: { char: number; colour: number; hat: number; name: string }; party?: boolean }) {
  const { scene } = useThree();
  const critter = useMemo(() => new Critter(profile, 1, false, false), [profile]);
  const raft = useMemo(() => ({ x: 0, y: -0.53, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, tx: 0, tz: 0, ux: 0, uz: 0, s: 0, air: 100 }), []);
  useEffect(() => { scene.add(critter.group); return () => critter.dispose(); }, [scene, critter]);
  useFrame(({ clock, camera: c }, dt) => {
    const t = clock.elapsedTime; c.lookAt(0, 0.66, 0);
    const hop = Math.max(0, Math.sin(t * 1.7)) ** 6;
    critter.update({ x: 0, y: 0, z: 0, vx: hop > 0.4 ? 3 : 0, vy: 0, vz: 0, face: Math.PI + Math.sin(t * 0.8) * 0.5, mode: 'aboard', stun: 0, cool: 0, timer: 0, falls: 0, checks: 0, metres: 0, farts: 0 }, raft, { phase: party ? 'won' : 'run' } as Session['view'], t, Math.min(dt, 0.1));
  });
  return null;
}
export function CritterStage({ profile, party }: { profile: { char: number; colour: number; hat: number; name: string }; party?: boolean }) {
  return (
    <Canvas dpr={Math.min(2, window.devicePixelRatio || 1)} camera={{ fov: 30, position: [0, 1.25, 3.9] }} onCreated={(s) => { s.gl.toneMapping = THREE.NoToneMapping; }} aria-label={`${COLOURS[profile.colour].name} character`}>
      <hemisphereLight args={['#ffffff', '#ffd6e2', 2]} /><directionalLight position={[2, 4, 4]} intensity={2.2} />
      <Podium profile={profile} party={party} />
    </Canvas>
  );
}
