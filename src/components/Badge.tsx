import { Archive, BookOpen, Brain, Compass, Crown, Dices, Drama, Eye, Feather, Flame, Home, Infinity as Loop, Key, LifeBuoy, Lock, Medal, Sailboat, Search, ShieldCheck, Signal, Star, Sun, Timer, Trophy, Users, WandSparkles, Waves, Zap } from 'lucide-react';
import type { Achievement } from '@/progress/achievements';
import { cx } from './ui';

const ICONS = { search: Search, eye: Eye, archive: Archive, wand: WandSparkles, ladder: Signal, brain: Brain, bolt: Zap, key: Key, feather: Feather, compass: Compass, book: BookOpen, masks: Drama, infinity: Loop, home: Home, dice: Dices, medal: Medal, flame: Flame, star: Star, crown: Crown, sun: Sun, waves: Waves, buoy: LifeBuoy, trophy: Trophy, shield: ShieldCheck, timer: Timer, users: Users, boat: Sailboat };
const FILLS = ['#f0608f', '#8a62da', '#e08a3c', '#3e8f8a', '#c9518f'];

/** A scalloped rosette. Locked ones are blank plaster until earned. */
export function Badge({ achievement, earned, size = 72 }: { achievement: Achievement; earned: boolean; size?: number }) {
  const Icon = earned ? ICONS[achievement.icon] : Lock;
  const fill = FILLS[achievement.id.length % FILLS.length];
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden="true">
        <g fill={earned ? fill : 'var(--line)'}>{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={50 + 36 * Math.cos((i * Math.PI) / 6)} cy={50 + 36 * Math.sin((i * Math.PI) / 6)} r="12" />)}<circle cx="50" cy="50" r="38" /></g>
        <circle cx="50" cy="50" r="30" fill={earned ? '#fff8f1' : 'var(--tint)'} />
      </svg>
      <Icon className={cx('relative', earned ? '' : 'text-mute')} style={{ color: earned ? fill : undefined }} size={size * 0.34} strokeWidth={2.4} />
    </span>
  );
}
