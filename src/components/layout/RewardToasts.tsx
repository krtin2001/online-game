import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/Badge';
import { ACHIEVEMENTS } from '@/progress/achievements';
import { AVATARS, CONFETTI, THEMES } from '@/progress/cosmetics';
import { onReward } from '@/progress/store';
import { celebrate } from '@/utils/confetti';
import { play } from '@/utils/sound';

type Toast = { key: string; kind: 'achievement'; id: string } | { key: string; kind: 'level'; level: number };

/** Achievements and level-ups, shown one at a time over whatever screen you're on. */
export function RewardToasts() {
  const [queue, setQueue] = useState<Toast[]>([]);
  useEffect(() => onReward((r) => {
    const at = Date.now();
    const levels = r.levelAfter > r.levelBefore ? [{ key: `l${r.levelAfter}${at}`, kind: 'level' as const, level: r.levelAfter }] : [];
    setQueue((q) => [...q, ...levels, ...r.achievements.map((id) => ({ key: `${id}${at}`, kind: 'achievement' as const, id }))]);
  }), []);

  const now = queue[0];
  const next = () => setQueue((q) => q.slice(1));
  useEffect(() => {
    if (!now) return;
    // Let the result screen land first.
    const party = setTimeout(() => { play('achievement'); void celebrate('small'); }, 250);
    const id = setTimeout(next, 3800);
    return () => { clearTimeout(id); clearTimeout(party); };
  }, [now]);

  const unlocked = now?.kind === 'level' ? [...THEMES, ...AVATARS, ...CONFETTI].filter((c) => c.level === now.level).map((c) => c.name) : [];
  const badge = now?.kind === 'achievement' ? ACHIEVEMENTS.find((a) => a.id === now.id) : undefined;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] flex justify-center px-4" role="status" aria-live="polite">
      <AnimatePresence mode="wait">
        {now && (
          <motion.button key={now.key} onClick={next} className="card pointer-events-auto flex max-w-sm items-center gap-3 py-3 pr-5 pl-3 text-left"
            initial={{ y: -90, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -90, opacity: 0 }} transition={{ type: 'spring', damping: 18, stiffness: 260 }}>
            {badge ? <motion.span initial={{ rotate: -140, scale: 0.3 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', damping: 11, delay: 0.12 }}><Badge achievement={badge} earned size={58} /></motion.span>
              : <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-sun font-display text-2xl text-[#35204d]">{now.kind === 'level' && now.level}</span>}
            <span>
              <span className="block font-display text-lg leading-tight">{badge ? badge.name : `Level ${now.kind === 'level' ? now.level : ''}!`}</span>
              <span className="block text-[0.9375rem] leading-snug text-mute">{badge ? badge.text : unlocked.length ? `New in your wardrobe: ${unlocked.join(', ')}.` : 'You’re getting good at this.'}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
