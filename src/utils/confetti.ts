import type confettiFn from 'canvas-confetti';
import { CONFETTI } from '@/progress/cosmetics';
import { settingsStore } from '@/progress/store';

const COLOURS = ['#f58bb0', '#c3adf7', '#7a4fd0', '#ffd98a', '#ffd6e2', '#a7e3d0'];

export const prefersLessMotion = () => settingsStore.get().motion === 'reduced' || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);

export async function celebrate(size: 'small' | 'big' = 'small') {
  if (prefersLessMotion()) return;
  const confetti = (await import('canvas-confetti')).default as typeof confettiFn;
  const style = CONFETTI.find((c) => c.id === settingsStore.get().confetti);
  const shapes = style?.shape ? [confetti.shapeFromPath({ path: style.shape })] : undefined;
  const base = { colors: COLOURS, shapes, scalar: shapes ? 1.3 : 1, disableForReducedMotion: true, zIndex: 80 };
  if (size === 'small') void confetti({ ...base, particleCount: 50, spread: 70, startVelocity: 32, origin: { y: 0.7 } });
  else for (const [x, angle] of [[0, 60], [1, 120]]) void confetti({ ...base, particleCount: 80, spread: 65, angle, startVelocity: 48, origin: { x, y: 0.75 } });
}
