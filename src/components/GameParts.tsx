import { motion } from 'framer-motion';
import { Check, Link as LinkIcon, Star } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { SceneArt } from '@/components/art/SceneArt';
import { ProgressBar, Segmented } from '@/components/ui';
import { gameById } from '@/data/games';
import { levelFor } from '@/progress/achievements';
import { progressStore, settingsStore } from '@/progress/store';
import type { DifficultyPref, GameId, Reward } from '@/types';

/** A game's front door: its room, and whatever choices it needs before play. */
export function GameIntro({ game, children }: { game: GameId; children: ReactNode }) {
  const g = gameById(game);
  return (
    <div className="card overflow-hidden">
      <SceneArt game={game} className="aspect-[16/9] w-full sm:aspect-[2/1]" />
      <div className="p-5 sm:p-7"><p className="mb-5 text-lg">{g.blurb}</p>{children}</div>
    </div>
  );
}

export function DifficultyPicker({ game }: { game: GameId }) {
  const s = settingsStore.use();
  return (
    <div>
      <p className="mb-2 font-bold">Difficulty</p>
      <Segmented<DifficultyPref> label="Difficulty" value={s.difficulty[game] ?? 'auto'} options={[{ id: 'auto', label: 'Adapts' }, { id: 'easy', label: 'Easy' }, { id: 'medium', label: 'Medium' }, { id: 'hard', label: 'Hard' }]}
        onChange={(v) => settingsStore.set({ difficulty: { ...s.difficulty, [game]: v } })} />
    </div>
  );
}

export function Stars({ n, of = 3 }: { n: number; of?: number }) {
  return (
    <div className="flex justify-center gap-1.5" role="img" aria-label={`${n} out of ${of} stars`}>
      {Array.from({ length: of }, (_, i) => (
        <motion.span key={i} initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', damping: 10, delay: 0.15 + i * 0.14 }}>
          <Star size={42} strokeWidth={1.8} className={i < n ? 'text-[#c97a1b]' : 'text-line'} fill={i < n ? '#ffc45e' : 'none'} />
        </motion.span>
      ))}
    </div>
  );
}

/** Copies a link that rebuilds this exact challenge from its seed. */
export function ShareButton({ game, seed, difficulty, extra, className = 'btn btn-soft' }: { game: GameId; seed: string; difficulty: number; extra?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${location.origin}/${game}?seed=${encodeURIComponent(seed)}&d=${difficulty}${extra ?? ''}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'The Playroom', text: `Can you beat this? ${gameById(game).name}`, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (e) {
      // Closing the share sheet is fine; a blocked clipboard isn't, so offer the link itself.
      if ((e as Error).name !== 'AbortError') window.prompt('Copy this link', url);
    }
  };
  return <button className={className} onClick={share}>{copied ? <Check size={18} /> : <LinkIcon size={18} />}{copied ? 'Link copied' : 'Challenge a friend'}</button>;
}

/** Score, XP and level progress after a round. */
export function RewardSummary({ reward, score, scoreLabel = 'Score' }: { reward: Reward; score: number; scoreLabel?: string }) {
  const p = progressStore.use();
  const { level, into, need } = levelFor(p.xp);
  return (
    <div className="rounded-3xl bg-tint p-4">
      <div className="flex items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-mute">{scoreLabel}</p><p className="num font-display text-3xl">{score}{reward.newBest && <span className="ml-2 align-middle font-sans text-sm font-bold text-primary">New best!</span>}</p></div>
        <motion.p className="num font-display text-2xl text-primary" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', delay: 0.3, damping: 10 }}>+{reward.xp} XP</motion.p>
      </div>
      <ProgressBar className="mt-3" value={into} max={need} label="Level progress" />
      <p className="num mt-1.5 text-sm text-mute">Level {level}. {need - into} XP to level {level + 1}.</p>
    </div>
  );
}
