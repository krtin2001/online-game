import { settingsStore } from '@/progress/store';

/** Small synthesised sounds, so there are no audio files to download. */
type Note = [freq: number, at: number, length: number, type?: OscillatorType, gain?: number];
const SOUNDS = {
  click: [[520, 0, 0.05, 'triangle', 0.12]],
  open: [[330, 0, 0.09, 'sine', 0.16], [495, 0.05, 0.12, 'sine', 0.12]],
  correct: [[523, 0, 0.12], [659, 0.08, 0.12], [784, 0.16, 0.22]],
  wrong: [[220, 0, 0.16, 'triangle', 0.2], [175, 0.11, 0.24, 'triangle', 0.2]],
  achievement: [[523, 0, 0.14], [659, 0.1, 0.14], [784, 0.2, 0.14], [1047, 0.3, 0.4]],
  complete: [[392, 0, 0.16], [523, 0.12, 0.16], [659, 0.24, 0.16], [784, 0.36, 0.45], [1047, 0.36, 0.45, 'sine', 0.1]],
} satisfies Record<string, Note[]>;
export type SoundName = keyof typeof SOUNDS;

let ctx: AudioContext | null = null;

/** The one audio context, awake if the browser allows it yet. */
export function audio(): AudioContext {
  ctx ??= new AudioContext();
  // iOS starts contexts suspended until a tap; every sound here follows one.
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function play(name: SoundName) {
  if (!settingsStore.get().sound) return;
  try {
    const ctx = audio();
    const t0 = ctx.currentTime + 0.01;
    for (const [freq, at, length, type = 'sine', gain = 0.18] of SOUNDS[name] as Note[]) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      amp.gain.setValueAtTime(0, t0 + at);
      amp.gain.linearRampToValueAtTime(gain, t0 + at + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + at + length);
      osc.connect(amp).connect(ctx.destination);
      osc.start(t0 + at);
      osc.stop(t0 + at + length + 0.02);
    }
  } catch {
    /* Sound is a nicety; never let it break a game. */
  }
}
