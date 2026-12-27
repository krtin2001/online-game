import { settingsStore } from '@/progress/store';
import { audio } from '@/utils/sound';
import type { SimEvent, SimState } from './sim/types';

/** All synthesised. Nothing sounds, and no audio starts, until sound is switched on. */
let noise: AudioBuffer | null = null;
const hiss = (c: AudioContext) => {
  if (!noise) { noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(); s.buffer = noise; s.loop = true; s.loopStart = Math.random(); return s;
};
const fade = (c: AudioContext, peak: number, at: number, len: number, attack = 0.01) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + len); return g; };

function whoosh(c: AudioContext, from: number, to: number, len: number, gain: number, q = 0.8, delay = 0) {
  const t = c.currentTime + delay, s = hiss(c), f = c.createBiquadFilter(), g = fade(c, gain, t, len);
  f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + len + 0.05);
}
function tone(c: AudioContext, type: OscillatorType, from: number, to: number, len: number, gain: number, delay = 0) {
  const t = c.currentTime + delay, o = c.createOscillator(), g = fade(c, gain, t, len);
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.05);
}
/** A rubbery parp: a buzzy low note with a wobble, through a filter that opens and shuts like lips. */
function parp(c: AudioContext) {
  const t = c.currentTime, len = 0.4 + Math.random() * 0.35, base = 75 + Math.random() * 55;
  const o = c.createOscillator(), wob = c.createOscillator(), depth = c.createGain(), f = c.createBiquadFilter(), g = fade(c, 0.4, t, len, 0.02);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(base * 1.3, t); o.frequency.linearRampToValueAtTime(base, t + len * 0.4); o.frequency.exponentialRampToValueAtTime(base * (Math.random() > 0.5 ? 2.3 : 0.6), t + len);
  wob.type = 'square'; wob.frequency.setValueAtTime(30, t); wob.frequency.linearRampToValueAtTime(15, t + len); depth.gain.value = base * 0.35;
  f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(980, t + len * 0.6); f.frequency.linearRampToValueAtTime(300, t + len);
  wob.connect(depth).connect(o.frequency); o.connect(f).connect(g).connect(c.destination);
  o.start(t); wob.start(t); o.stop(t + len + 0.05); wob.stop(t + len + 0.05);
}

export function sound(e: SimEvent, me: number) {
  if (!settingsStore.get().sound) return;
  try {
    const c = audio();
    const mine = e.p === me ? 1 : 0.55;
    switch (e.k) {
      case 'fart': return parp(c);
      case 'jump': return tone(c, 'sine', 280, 620, 0.16, 0.14 * mine);
      case 'land': return tone(c, 'sine', 170, 80, 0.1, 0.12 * mine);
      case 'splash': whoosh(c, 1500, 350, 0.55, 0.5 * mine); return tone(c, 'sine', 420, 120, 0.22, 0.12 * mine);
      case 'drop': whoosh(c, 900, 160, 1.1, 0.7, 0.5); return tone(c, 'sine', 120, 45, 0.4, 0.4);
      case 'hit': case 'bank': tone(c, 'triangle', 170, 55, 0.2, Math.min(0.5, 0.1 + e.n * 0.05)); return tone(c, 'square', 340 + Math.random() * 80, 150, 0.09, Math.min(0.12, e.n * 0.015));
      case 'whack': tone(c, 'square', 520, 130, 0.16, 0.14); return whoosh(c, 2400, 700, 0.12, 0.3);
      case 'bump': return tone(c, 'triangle', 330, 190, 0.1, 0.14);
      case 'board': return tone(c, 'sine', 330, 660, 0.2, 0.13 * mine);
      case 'bubble': return e.n ? tone(c, 'sine', 300, 900, 0.5, 0.12) : tone(c, 'sine', 1100, 300, 0.12, 0.18);
      case 'check': [523, 659, 784, 1047].forEach((f, i) => tone(c, 'triangle', f, f, 0.22, 0.16, i * 0.07)); return;
      case 'go': [392, 392, 784].forEach((f, i) => tone(c, 'square', f, f, i === 2 ? 0.45 : 0.1, 0.09, i * 0.09)); return;
      case 'sink': tone(c, 'sawtooth', 420, 60, 1.3, 0.14); return whoosh(c, 700, 200, 1.4, 0.4);
      case 'respawn': return tone(c, 'sine', 200, 700, 0.35, 0.14);
      case 'won': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(c, 'square', f, f, i === 6 ? 0.8 : 0.17, 0.085, i * 0.12)); return;
      case 'lost': [392, 370, 349, 330].forEach((f, i) => tone(c, 'sawtooth', f, i === 3 ? f * 0.8 : f, i === 3 ? 1 : 0.28, 0.09, i * 0.28)); return;
    }
  } catch { /* Sound is a nicety; never let it break a game. */ }
}

/** The river itself: a steady rush that rises with speed and roars in rapids. */
export class RiverSound {
  private node: { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode } | null = null;
  update(st: SimState, rough: number, on: boolean) {
    const play = on && settingsStore.get().sound;
    if (!play) { if (this.node) this.node.gain.gain.value = 0; return; }
    try {
      const c = audio();
      if (!this.node) { const src = hiss(c), filter = c.createBiquadFilter(), gain = c.createGain(); filter.type = 'lowpass'; gain.gain.value = 0; src.connect(filter).connect(gain).connect(c.destination); src.start(); this.node = { src, gain, filter }; }
      const v = Math.hypot(st.raft.vx, st.raft.vz);
      this.node.gain.gain.setTargetAtTime(0.03 + v * 0.006 + rough * 0.07, c.currentTime, 0.2);
      this.node.filter.frequency.setTargetAtTime(380 + v * 45 + rough * 700, c.currentTime, 0.2);
    } catch { /* as above */ }
  }
  stop() { try { this.node?.src.stop(); this.node?.gain.disconnect(); } catch { /* already stopped */ } this.node = null; }
}
