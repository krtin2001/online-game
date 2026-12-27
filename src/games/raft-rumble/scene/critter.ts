import * as THREE from 'three';
import { CHARACTERS, COLOURS, HATS, type Form, type Profile } from '../characters';
import { RAFT_R } from '../sim/config';
import type { PlayerState, RaftState, SimState } from '../sim/types';
import { at, discard, paint, paintedToon, toon, weld } from './kit';

const INK = '#35204d';
const sphere = (r: number, c: string, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => paint(new THREE.SphereGeometry(r, 16, 12), c, at(x, y, z, sx, sy, sz, rx, ry, rz));
const cone = (r: number, h: number, c: string, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sides = 9) => paint(new THREE.ConeGeometry(r, h, sides), c, at(x, y, z, 1, 1, 1, rx, ry, rz));

/** What each creature is made of. They all look towards -z. */
function bodyOf(form: Form, body: string, light: string): { parts: THREE.BufferGeometry[]; eyeY: number; eyeX: number; eyeZ: number; eye: number; foot: string; top: number; wings: boolean } {
  const base = { eyeY: 0.86, eyeX: 0.16, eyeZ: -0.34, eye: 0.135, foot: body, top: 1.16, wings: false };
  const trunk = (sx = 1, sy = 1.2, sz = 0.95, y = 0.62) => sphere(0.45, body, 0, y, 0, sx, sy, sz);
  const belly = (y = 0.52, k = 1) => sphere(0.34, light, 0, y, -0.17, k, 1.1 * k, 0.85 * k);
  switch (form) {
    case 'duck': return { ...base, foot: '#ff7a2e', wings: true, parts: [trunk(), belly(), paint(new THREE.SphereGeometry(0.2, 12, 8), '#ff7a2e', at(0, 0.71, -0.48, 1.05, 0.38, 0.95)), cone(0.14, 0.35, body, 0, 0.5, 0.48, 1.0), cone(0.07, 0.24, body, 0.03, 1.22, 0, -0.4), cone(0.06, 0.2, body, -0.06, 1.2, 0.03, -0.2, 0, 0.5)] };
    case 'blob': return { ...base, eyeY: 0.72, eyeX: 0.19, eyeZ: -0.37, eye: 0.17, top: 1.02, parts: [trunk(1.12, 1.05, 1.05, 0.52), sphere(0.13, light, -0.2, 0.86, -0.18, 1, 0.6, 1), paint(new THREE.CylinderGeometry(0.025, 0.035, 0.36, 6), body, at(0, 1.1, 0, 1, 1, 1, 0.25)), sphere(0.1, '#ffd24d', 0, 1.31, 0.06), paint(new THREE.TorusGeometry(0.1, 0.03, 6, 10, Math.PI), INK, at(0, 0.52, -0.47, 1, 1, 1, 0, 0, Math.PI))] };
    case 'frog': return { ...base, eyeY: 1.1, eyeX: 0.23, eyeZ: -0.16, eye: 0.16, top: 1.02, parts: [trunk(1.14, 1.02, 1, 0.54), belly(0.42, 1.08), sphere(0.2, body, 0.23, 1.02, -0.06), sphere(0.2, body, -0.23, 1.02, -0.06), paint(new THREE.TorusGeometry(0.21, 0.028, 6, 14, Math.PI), INK, at(0, 0.72, -0.41, 1, 0.7, 1, -0.2, 0, Math.PI)), sphere(0.06, '#ff9bb5', 0.33, 0.7, -0.34), sphere(0.06, '#ff9bb5', -0.33, 0.7, -0.34)] };
    case 'gronk': return { ...base, eyeX: 0, eyeY: 0.88, eyeZ: -0.33, eye: 0.23, top: 1.2, parts: [trunk(0.98, 1.3, 0.92, 0.66), belly(0.46), cone(0.09, 0.32, '#ffe9b8', 0.26, 1.2, 0, 0, 0, -0.5), cone(0.09, 0.32, '#ffe9b8', -0.26, 1.2, 0, 0, 0, 0.5), cone(0.045, 0.12, '#ffffff', 0.09, 0.57, -0.44, Math.PI), cone(0.045, 0.12, '#ffffff', -0.09, 0.57, -0.44, Math.PI), sphere(0.08, light, 0.36, 0.85, 0.12), sphere(0.06, light, 0.4, 0.62, 0.1), sphere(0.07, light, -0.36, 0.75, 0.16)] };
    case 'bear': return { ...base, top: 1.18, parts: [trunk(1.06, 1.22, 1), belly(0.48, 1.05), sphere(0.16, body, 0.31, 1.12, 0.02), sphere(0.16, body, -0.31, 1.12, 0.02), sphere(0.09, light, 0.31, 1.13, -0.09), sphere(0.09, light, -0.31, 1.13, -0.09), sphere(0.17, light, 0, 0.7, -0.38, 1.15, 0.85, 0.8), sphere(0.07, INK, 0, 0.77, -0.52, 1.2, 0.8, 0.8)] };
    case 'chick': return { ...base, eyeY: 0.78, top: 1.08, foot: '#ff9440', wings: true, parts: [trunk(1.08, 1.08, 1.04, 0.57), belly(0.44), cone(0.1, 0.24, '#ff8a3d', 0, 0.64, -0.54, -Math.PI / 2), cone(0.06, 0.24, body, 0, 1.14, 0, -0.1), cone(0.05, 0.2, body, 0.09, 1.1, 0, 0, 0, -0.6), cone(0.05, 0.2, body, -0.09, 1.1, 0, 0, 0, 0.6), sphere(0.06, '#ff9bb5', 0.29, 0.64, -0.36), sphere(0.06, '#ff9bb5', -0.29, 0.64, -0.36)] };
    case 'monster': return { ...base, eyeX: 0.2, eye: 0.15, top: 1.12, parts: [trunk(1.1, 1.18, 1), paint(new THREE.BoxGeometry(0.46, 0.15, 0.1), INK, at(0, 0.56, -0.42, 1, 1, 1, 0.12)), ...[-0.15, -0.05, 0.05, 0.15].map((x) => cone(0.05, 0.11, '#ffffff', x, 0.59, -0.48, Math.PI, 0, 0, 4)), ...[0, 1, 2, 3].map((i) => cone(0.11 - i * 0.012, 0.26, '#ffb23e', 0, 1.16 - i * 0.22, 0.14 + i * 0.13, 0.5 + i * 0.35, 0, 0, 5)), sphere(0.13, light, 0, 0.88, -0.38, 0.6, 0.5, 0.5)] };
    default: return { ...base, foot: '#ff9440', wings: true, parts: [trunk(1, 1.28, 0.95, 0.64), sphere(0.36, light, 0, 0.56, -0.15, 1.02, 1.35, 0.88), sphere(0.2, light, 0.13, 0.88, -0.25), sphere(0.2, light, -0.13, 0.88, -0.25), cone(0.09, 0.22, '#ff9440', 0, 0.75, -0.5, -Math.PI / 2), sphere(0.06, '#ff9bb5', 0.27, 0.72, -0.35), sphere(0.06, '#ff9bb5', -0.27, 0.72, -0.35)] };
  }
}

function hatOf(id: string, top: number, eyeY: number): THREE.BufferGeometry[] {
  switch (id) {
    case 'party': return [cone(0.2, 0.46, '#ff5f9e', 0, top + 0.2, 0.02, 0.12), sphere(0.08, '#ffd24d', 0, top + 0.44, 0.05), paint(new THREE.TorusGeometry(0.16, 0.035, 6, 14), '#ffd24d', at(0, top + 0.04, 0, 1, 1, 1, Math.PI / 2 + 0.12))];
    case 'shades': return [paint(new THREE.BoxGeometry(0.29, 0.17, 0.05), '#241435', at(0.17, eyeY, -0.52)), paint(new THREE.BoxGeometry(0.29, 0.17, 0.05), '#241435', at(-0.17, eyeY, -0.52)), paint(new THREE.BoxGeometry(0.74, 0.045, 0.05), '#ff5f9e', at(0, eyeY + 0.09, -0.52))];
    case 'bow': return [sphere(0.15, '#ff3d7f', 0.15, top, -0.05, 1, 0.75, 0.5, 0, 0, 0.4), sphere(0.15, '#ff3d7f', -0.15, top, -0.05, 1, 0.75, 0.5, 0, 0, -0.4), sphere(0.075, '#ffd24d', 0, top, -0.09)];
    case 'snorkel': return [paint(new THREE.TorusGeometry(0.29, 0.05, 6, 18), '#3ec6b8', at(0, eyeY, -0.4, 1.1, 0.72, 1)), paint(new THREE.CylinderGeometry(0.045, 0.045, 0.75, 7), '#ffd24d', at(0.47, eyeY + 0.24, -0.1)), sphere(0.07, '#ff5f9e', 0.47, eyeY + 0.62, -0.1)];
    case 'flower': return [...[0, 1, 2, 3, 4].map((i) => sphere(0.09, '#ffffff', 0.2 + Math.cos(i * 1.257) * 0.11, top - 0.04 + Math.sin(i * 1.257) * 0.11, -0.12, 1, 1, 0.5)), sphere(0.075, '#ffd24d', 0.2, top - 0.04, -0.17)];
    default: return [];
  }
}

export function nameTag(text: string, colour: string, me: boolean) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 72;
  const g = c.getContext('2d')!;
  g.font = '700 38px "Figtree Variable", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = Math.min(312, g.measureText(text).width + 40);
  g.fillStyle = me ? '#ffffff' : 'rgba(53,32,77,0.82)'; g.beginPath(); g.roundRect(160 - w / 2, 6, w, 60, 30); g.fill();
  if (me) { g.lineWidth = 6; g.strokeStyle = colour; g.stroke(); }
  g.fillStyle = me ? '#35204d' : '#ffffff'; g.fillText(text, 160, 38, 280);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }); m.userData.own = true;
  const s = new THREE.Sprite(m); s.scale.set(1.9, 0.43, 1); s.renderOrder = 10;
  return s;
}

const bubbleMat = new THREE.MeshPhongMaterial({ color: '#dffcff', transparent: true, opacity: 0.32, shininess: 140, specular: 0xffffff, depthWrite: false });
const shadowMat = new THREE.MeshBasicMaterial({ color: '#2a1840', transparent: true, opacity: 0.25, depthWrite: false });

export class Critter {
  readonly group = new THREE.Group();
  private pose = new THREE.Group();
  private arms: THREE.Mesh[] = [];
  private feet: THREE.Mesh[] = [];
  private pupils: THREE.Mesh[] = [];
  private lids: THREE.Mesh[] = [];
  private bubble: THREE.Mesh;
  private shadow: THREE.Mesh;
  private tag: THREE.Sprite | null = null;
  private stride = 0;
  private squash = 0; private squashV = 0;
  private toot = 0;
  private blink = 2;
  private heading = 0;

  constructor(profile: Profile, private slot: number, me: boolean, showName: boolean) {
    const { form } = CHARACTERS[profile.char], { body, light } = COLOURS[profile.colour];
    const b = bodyOf(form, body, light);
    const trunk = new THREE.Mesh(weld([...b.parts, ...hatOf(HATS[profile.hat].id, b.top, b.eyeY)]), paintedToon);
    trunk.castShadow = true;
    this.pose.add(trunk);
    const white = toon('#ffffff'), ink = new THREE.MeshBasicMaterial({ color: '#241435' }), skin = toon(body), foot = toon(b.foot);
    for (const m of [white, ink, skin, foot]) m.userData.own = true;
    for (const side of b.eyeX ? [-1, 1] : [0]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(b.eye, 14, 10), white); eye.position.set(side * b.eyeX, b.eyeY, b.eyeZ);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(b.eye * 0.56, 10, 8), ink); pupil.position.z = -b.eye * 0.62;
      const glint = new THREE.Mesh(new THREE.SphereGeometry(b.eye * 0.2, 6, 5), white); glint.position.set(b.eye * 0.2, b.eye * 0.24, -b.eye * 0.45); pupil.add(glint);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(b.eye * 1.08, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), skin); lid.scale.y = 0.01; lid.visible = false;
      eye.add(pupil, lid); this.pose.add(eye); this.pupils.push(pupil); this.lids.push(lid);
    }
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8).scale(b.wings ? 0.45 : 0.72, 1.5, b.wings ? 1.15 : 0.72).translate(0, -0.17, 0), skin);
      arm.position.set(side * 0.43, 0.74, 0); arm.castShadow = true; this.pose.add(arm); this.arms.push(arm);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 7).scale(1, 0.55, 1.35).translate(0, 0, -0.06), foot);
      f.position.set(side * 0.19, 0.07, 0); f.castShadow = true; this.group.add(f); this.feet.push(f);
    }
    this.group.add(this.pose);
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), bubbleMat); this.bubble.position.y = 0.62; this.bubble.visible = false; this.group.add(this.bubble);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16).rotateX(-Math.PI / 2), shadowMat); this.group.add(this.shadow);
    if (showName || me) { this.tag = nameTag(me && !showName ? 'You' : profile.name, body, me); this.tag.position.y = 1.85; this.group.add(this.tag); }
  }

  /** Squash on landing, stretch on leaping. */
  kick(v: number) { this.squashV += v; }
  fart() { this.toot = 0.45; this.kick(-3); }

  update(p: PlayerState, r: RaftState, st: SimState, t: number, dt: number) {
    const g = this.group;
    const d = Math.hypot(p.x - r.x, p.z - r.z);
    // The rim is higher than the deck, so step up onto it.
    const lift = p.mode === 'aboard' ? THREE.MathUtils.smoothstep(d, RAFT_R - 0.85, RAFT_R - 0.45) * 0.24 : 0;
    g.position.set(p.x, p.y + lift, p.z);
    this.heading += Math.atan2(Math.sin(p.face - this.heading), Math.cos(p.face - this.heading)) * (1 - Math.exp(-14 * dt));
    g.rotation.y = -this.heading;

    this.squashV += (-this.squash * 190 - this.squashV * 13) * dt;
    this.squash = THREE.MathUtils.clamp(this.squash + this.squashV * dt, -0.35, 0.35);
    this.toot = Math.max(0, this.toot - dt);

    const speed = Math.hypot(p.vx, p.vz), wob = t * 9 + this.slot;
    const air = p.mode === 'aboard' && p.y > r.y + 0.95 + Math.abs(r.tx) + Math.abs(r.tz);
    const dizzy = p.stun > 0.05;
    const party = st.phase === 'won' && p.mode === 'aboard';
    let pitch = 0, roll = 0, y = 0, sx = 1, sy = 1, armA = 0.35, armB = 0.35, swing = 0, footY = 0.07, spin = 0;

    if (p.mode === 'swim') {
      const k = Math.sin(t * 11 + this.slot);
      pitch = -0.75; y = -0.12 + Math.sin(t * 5) * 0.05; armA = 1.5 + k * 1.1; armB = 1.5 - k * 1.1; swing = k * 1.2; footY = -0.1;
    } else if (p.mode === 'climb') { pitch = -0.5; armA = armB = 2.6; sy = 1.12; }
    else if (p.mode === 'bubble') { pitch = Math.sin(t * 1.3 + this.slot) * 0.5; roll = Math.cos(t * 1.1) * 0.6; armA = armB = 1.2 + Math.sin(wob) * 0.4; }
    else if (party) { const h = Math.abs(Math.sin(t * 5.5 + this.slot * 0.8)); y = h * 0.55; footY = 0.07 + h * 0.5; sy = 0.94 + h * 0.14; armA = armB = 2.5 + Math.sin(wob * 1.5) * 0.4; spin = Math.sin(t * 2.7 + this.slot) * 0.9; }
    else if (dizzy) { roll = Math.sin(t * 17 + this.slot) * 0.42; pitch = Math.cos(t * 13) * 0.3; armA = 1.9 + Math.sin(t * 24) * 0.9; armB = 1.9 - Math.sin(t * 21) * 0.9; swing = Math.sin(t * 20) * 0.6; }
    else if (air) { sy = 1.12; armA = armB = 2.1 + Math.sin(t * 26) * 0.35; swing = 0.5; footY = 0; }
    else if (speed > 0.5) {
      this.stride += speed * dt * 3.4;
      const k = Math.sin(this.stride);
      roll = k * 0.13; pitch = -0.1; y = Math.abs(Math.cos(this.stride)) * 0.06; swing = k; armA = 0.5 + k * 0.5; armB = 0.5 - k * 0.5;
    } else { sy = 1 + Math.sin(t * 3 + this.slot * 1.7) * 0.025; armA = armB = 0.3 + Math.sin(t * 3 + this.slot) * 0.06; }
    if (this.toot > 0) { pitch = -0.55; sx = 1.12; sy = 0.9; y = 0; roll = Math.sin(t * 60) * 0.05; }
    sy += this.squash; sx -= this.squash * 0.5;
    this.pose.position.y = y;
    this.pose.scale.set(sx, sy, sx);
    const k = 1 - Math.exp(-18 * dt);
    this.pose.rotation.x += (pitch - this.pose.rotation.x) * k; this.pose.rotation.z += (roll - this.pose.rotation.z) * k; this.pose.rotation.y += (spin - this.pose.rotation.y) * k;
    this.arms[0].rotation.set(swing * 0.5, 0, -armA); this.arms[1].rotation.set(-swing * 0.5, 0, armB);
    this.feet[0].position.set(-0.19, footY + Math.max(0, swing) * 0.13, -swing * 0.2); this.feet[1].position.set(0.19, footY + Math.max(0, -swing) * 0.13, swing * 0.2);

    // Eyes: blink now and then, spin when knocked silly.
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.8 + Math.abs(Math.sin(t * 7 + this.slot)) * 3;
    const shut = (this.blink < 0 && !dizzy) || this.toot > 0.12;
    this.lids.forEach((l) => { l.visible = shut; l.scale.y = 1; l.rotation.x = -0.9; });
    this.pupils.forEach((e, i) => { const a = dizzy ? t * 15 * (i ? 1 : -1) : 0; e.position.x = dizzy ? Math.cos(a) * 0.05 : 0; e.position.y = dizzy ? Math.sin(a) * 0.05 : p.mode === 'bubble' ? 0.02 : 0; });

    this.bubble.visible = p.mode === 'bubble';
    if (this.bubble.visible) this.bubble.scale.setScalar(1 + Math.sin(t * 3) * 0.03);
    // A shadow on deck shows where you'll land.
    this.shadow.visible = p.mode === 'aboard';
    this.shadow.position.y = r.y + 0.53 - r.tx * (p.x - r.x) - r.tz * (p.z - r.z) - p.y;
    if (this.tag) { const s = p.mode === 'bubble' ? 2.05 : 1.75; this.tag.position.y += (s - this.tag.position.y) * k; }
  }
  dispose() { discard(this.group); }
}
