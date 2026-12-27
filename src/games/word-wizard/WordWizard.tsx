import { motion } from 'framer-motion';
import { ArrowRight, Clock, Eye, Link2, ListChecks, MessageCircleQuestion, Play, Signal, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DifficultyPicker, GameIntro, RewardSummary, ShareButton } from '@/components/GameParts';
import { GameShell } from '@/components/layout/GameShell';
import { HintButton, Segmented, cx } from '@/components/ui';
import { nextChallenge, type Generated } from '@/engines/challenge';
import { toTop, useSeedParams, useTimer } from '@/hooks';
import { isDailySeed } from '@/progress/daily';
import { difficultyFor, recordGame, settingsStore } from '@/progress/store';
import type { Reward, Settings } from '@/types';
import { celebrate } from '@/utils/confetti';
import { clock } from '@/utils/dates';
import { play } from '@/utils/sound';
import { wordEngine, type WordChallenge, type WordMode } from './engine';
import { Association, Category, Guess, Hidden, Ladder, type Finish } from './modes';

const MODES: { id: WordMode; name: string; text: string; icon: LucideIcon; seconds: number; hints: number }[] = [
  { id: 'association', name: 'Word Links', text: 'Hop between related words', icon: Link2, seconds: 100, hints: 3 },
  { id: 'ladder', name: 'Word Ladder', text: 'Change one letter at a time', icon: Signal, seconds: 180, hints: 3 },
  { id: 'guess', name: 'Guess the Word', text: 'Fewer clues, more points', icon: MessageCircleQuestion, seconds: 90, hints: 4 },
  { id: 'category', name: 'Category Rush', text: 'Name as many as you can', icon: ListChecks, seconds: 75, hints: 3 },
  { id: 'hidden', name: 'Hidden Word', text: 'Six tries to find it', icon: Eye, seconds: 240, hints: 3 },
];
type Pace = Settings['wordTimer'];
const PACE: Record<Pace, { time: number; bonus: number }> = { relaxed: { time: Infinity, bonus: 1 }, timed: { time: 1, bonus: 1.25 }, blitz: { time: 0.5, bonus: 1.6 } };

export default function WordWizard() {
  const link = useSeedParams();
  const settings = settingsStore.use();
  const [round, setRound] = useState<{ mode: WordMode; gen: Generated<WordChallenge>; pace: Pace } | null>(null);
  const start = (mode: WordMode, seed?: string) => {
    play('open');
    toTop();
    const difficulty = seed ? link.d : difficultyFor('word-wizard', `word:${mode}`);
    link.clear();
    setRound({ mode, pace: settingsStore.get().wordTimer, gen: nextChallenge(wordEngine, { difficulty, options: { mode }, seed }) });
  };
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !link.seed) return;
    opened.current = true;
    start(MODES.find((m) => m.id === link.mode)?.id ?? 'hidden', link.seed);
  });

  if (round) return <Round key={round.gen.meta.seed + round.mode} {...round} next={() => start(round.mode)} leave={() => { toTop(); setRound(null); }} />;
  return (
    <GameShell game="word-wizard">
      <GameIntro game="word-wizard">
        <div className="grid gap-3 sm:grid-cols-2">
          {MODES.map((m, i) => (
            <button key={m.id} className={cx('option flex items-center gap-3', i === 4 && 'sm:col-span-2')} onClick={() => start(m.id)}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint2 text-primary"><m.icon size={24} /></span>
              <span className="flex-1"><span className="block font-display text-lg leading-tight font-normal">{m.name}</span><span className="block text-[0.9375rem] font-medium text-mute">{m.text}</span></span>
              <Play size={18} className="text-primary" fill="currentColor" />
            </button>
          ))}
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <DifficultyPicker game="word-wizard" />
          <div><p className="mb-2 font-bold">Timer</p><Segmented<Pace> label="Timer" value={settings.wordTimer} options={[{ id: 'relaxed', label: 'Off' }, { id: 'timed', label: 'On' }, { id: 'blitz', label: 'Blitz' }]} onChange={(wordTimer) => settingsStore.set({ wordTimer })} /></div>
        </div>
      </GameIntro>
    </GameShell>
  );
}

function Round({ mode, gen, pace, next, leave }: { mode: WordMode; gen: Generated<WordChallenge>; pace: Pace; next: () => void; leave: () => void }) {
  const info = MODES.find((m) => m.id === mode)!;
  const c = gen.challenge;
  const d = gen.meta.difficulty;
  const limit = pace === 'relaxed' ? null : Math.round(info.seconds * PACE[pace].time);
  const maxHints = c.mode === 'hidden' ? c.clues.length : c.mode === 'guess' ? c.clues.length - 1 : info.hints;
  const [hints, setHints] = useState(0);
  const [quitting, setQuitting] = useState(false);
  const [done, setDone] = useState<(Finish & { score: number; reward: Reward }) | null>(null);
  const finished = useRef(false);
  const { elapsed } = useTimer(!done && limit !== null);
  const left = limit === null ? null : Math.max(0, limit - elapsed);

  const onFinish = (f: Finish) => {
    if (finished.current) return;
    finished.current = true;
    // In Guess the Word each clue already costs points.
    const hintCost = mode === 'guess' ? 0 : hints * 15;
    const score = Math.max(0, Math.round((f.points - hintCost) * (1 + (d - 1) * 0.12) * PACE[pace].bonus));
    const reward = recordGame({ game: 'word-wizard', label: info.name, won: f.won, score, xp: f.won ? 14 + d * 2 + Math.round(score / 12) : 5, correct: f.correct, attempted: Math.max(f.correct, f.attempted), seed: gen.meta.seed, difficulty: d, skillKey: `word:${mode}`, counters: f.counters, seen: f.won ? [`word:${mode}`] : undefined, daily: isDailySeed(gen.meta.seed) });
    play(f.won ? 'complete' : 'wrong');
    if (f.won) void celebrate('small');
    toTop();
    setDone({ ...f, score, reward });
  };

  if (done)
    return (
      <GameShell game="word-wizard">
        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card p-5 text-center sm:p-8">
          <h2 className="text-4xl">{done.title}</h2>
          <div className="my-5 space-y-1.5 text-lg">{done.detail.map((x) => <p key={x}>{x}</p>)}</div>
          <div className="text-left"><RewardSummary reward={done.reward} score={done.score} /></div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <button className="btn sm:col-span-2" onClick={next} autoFocus>{done.won ? 'Next round' : 'Try another'}<ArrowRight size={18} /></button>
            <button className="btn btn-soft" onClick={leave}>Change game</button>
            <ShareButton game="word-wizard" seed={gen.meta.seed} difficulty={d} extra={`&mode=${mode}`} />
          </div>
        </motion.div>
      </GameShell>
    );

  const props = { hints, timeUp: left === 0 || quitting, timed: limit !== null, onFinish: quitting ? (f: Finish) => onFinish({ ...f, title: f.won ? f.title : 'Next time' }) : onFinish };
  return (
    <GameShell game="word-wizard">
      <div className="mb-4 flex min-h-10 items-center justify-between">
        <p className="font-display text-xl">{info.name}</p>
        {left !== null && <p className={cx('num flex items-center gap-1.5 font-display text-xl', left <= 10 && 'text-bad')} role="timer"><Clock size={18} />{clock(left)}</p>}
      </div>
      <div className="card p-4 sm:p-7">
        {c.mode === 'association' && <Association c={c} {...props} />}
        {c.mode === 'ladder' && <Ladder c={c} {...props} />}
        {c.mode === 'guess' && <Guess c={c} {...props} />}
        {c.mode === 'category' && <Category c={c} {...props} />}
        {c.mode === 'hidden' && <Hidden c={c} {...props} />}
      </div>
      <div className="mt-5 flex justify-center gap-3">
        <HintButton used={hints} total={maxHints} disabled={hints >= maxHints} onClick={() => setHints(hints + 1)} />
        <button className="btn btn-soft" onClick={() => setQuitting(true)}>Give up</button>
      </div>
    </GameShell>
  );
}
