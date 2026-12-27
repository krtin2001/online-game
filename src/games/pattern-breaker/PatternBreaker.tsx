import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Clock, Flame, Heart, Leaf, Play, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DifficultyPicker, GameIntro, RewardSummary, ShareButton } from '@/components/GameParts';
import { GameShell } from '@/components/layout/GameShell';
import { HintButton, ProgressBar, cx } from '@/components/ui';
import { nextChallenge, type Generated } from '@/engines/challenge';
import { toTop, useNumberKeys, useSaved, useSeedParams, useTimer } from '@/hooks';
import { isDailySeed } from '@/progress/daily';
import { difficultyFor, nudgeSkill, progressStore, recordGame, settingsStore } from '@/progress/store';
import type { Reward } from '@/types';
import { celebrate } from '@/utils/confetti';
import { clock } from '@/utils/dates';
import { play } from '@/utils/sound';
import { KINDS, patternEngine } from './engine';
import { GlyphView, PuzzleVisual } from './Glyph';
import type { Puzzle, PuzzleKind } from './types';

type Mode = 'calm' | 'rush' | 'survival';
const MODES: { id: Mode; name: string; text: string; icon: LucideIcon }[] = [
  { id: 'calm', name: 'Calm', text: 'Ten puzzles, no clock', icon: Leaf },
  { id: 'rush', name: 'Rush', text: '90 seconds, +5 for each right answer', icon: Clock },
  { id: 'survival', name: 'Survival', text: 'Three hearts, no limit', icon: Heart },
];
const RUSH_SECONDS = 90;
const CALM_LENGTH = 10;

interface Run {
  mode: Mode;
  kind: PuzzleKind | 'mixed';
  seed?: string;
  base: number;
  level: number;
  n: number; // puzzles answered
  correct: number;
  streak: number;
  bestStreak: number;
  hearts: number;
  time: number;
  score: number;
  hinted: boolean;
  gen: Generated<Puzzle>;
  picked?: string;
  result?: { won: boolean; reward: Reward };
}

/** Keeps ♥ and friends as text; phones like to turn them into emoji. */
const plain = (t = '') => t.replace(/[★●▲♥◆☾]/g, '$&\uFE0E');
const clamp = (n: number) => Math.min(10, Math.max(1, n));

function draw(kind: Run['kind'], level: number, seed: string | undefined, n: number) {
  // Seeded runs climb a fixed ladder, so everyone with the link gets the same ten puzzles.
  return nextChallenge(patternEngine, seed ? { difficulty: clamp(level + Math.floor(n / 3)), options: { kind }, seed: `${seed}-${n}` } : { difficulty: level, options: { kind } });
}

export default function PatternBreaker() {
  const link = useSeedParams();
  const [run, setRun] = useSaved<Run | null>('save:pattern', null);
  const [kind, setKind] = useState<Run['kind']>('mixed');
  const start = (mode: Mode, seed?: string) => {
    play('open');
    const base = seed ? link.d : difficultyFor('pattern-breaker');
    const k = seed ? 'mixed' : kind;
    link.clear();
    toTop();
    setRun({ mode, kind: k, seed, base, level: base, n: 0, correct: 0, streak: 0, bestStreak: 0, hearts: 3, time: RUSH_SECONDS, score: 0, hinted: false, gen: draw(k, base, seed, 0) });
  };
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !link.seed) return;
    opened.current = true;
    if (run?.seed === link.seed && !run.result) link.clear();
    else start('calm', link.seed);
  });

  if (!run)
    return (
      <GameShell game="pattern-breaker">
        <GameIntro game="pattern-breaker">
          <div className="space-y-6">
            <DifficultyPicker game="pattern-breaker" />
            <div>
              <p className="mb-2 font-bold">Puzzles</p>
              <div className="flex flex-wrap gap-2">
                {[{ id: 'mixed' as const, label: 'All kinds' }, ...KINDS].map((k) => <button key={k.id} aria-pressed={kind === k.id} onClick={() => { play('click'); setKind(k.id); }} className={cx('min-h-11 rounded-full border-2 px-4 text-[0.9375rem] font-semibold', kind === k.id ? 'border-primary bg-primary text-on' : 'border-line bg-surface')}>{k.label}</button>)}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {MODES.map((m) => <button key={m.id} className="option flex items-center gap-3 sm:flex-col sm:items-start" onClick={() => start(m.id)}><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-tint2 text-primary"><m.icon size={22} /></span><span className="flex-1"><span className="block font-display text-lg font-normal">{m.name}</span><span className="block text-[0.9375rem] font-medium text-mute">{m.text}</span></span><Play size={18} className="text-primary sm:hidden" fill="currentColor" /></button>)}
            </div>
          </div>
        </GameIntro>
      </GameShell>
    );
  if (run.result) return <Results run={run} again={() => start(run.mode)} leave={() => setRun(null)} />;
  return <Playing run={run} setRun={setRun} />;
}

function Playing({ run, setRun }: { run: Run; setRun: (f: (r: Run | null) => Run | null) => void }) {
  const p = run.gen.challenge;
  const answered = run.picked !== undefined;
  const right = run.picked === p.answer;
  const [typed, setTyped] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const latest = useRef(run);
  latest.current = run;
  const over = run.mode === 'calm' ? run.n >= CALM_LENGTH : run.mode === 'rush' ? run.time <= 0 : run.hearts <= 0;

  const finish = () => {
    const r = latest.current;
    if (r.result) return;
    const won = r.correct >= (r.mode === 'survival' ? 8 : 6);
    const reward = recordGame({
      game: 'pattern-breaker', label: `${MODES.find((m) => m.id === r.mode)!.name} run`, won, score: r.score, xp: r.correct * 6 + Math.round(r.score / 60) + (won ? 15 : 5),
      correct: r.correct, attempted: r.n, seed: r.seed, difficulty: r.base, counters: { 'best-run': r.bestStreak }, daily: isDailySeed(r.seed),
    });
    // Within a run the level adapts puzzle by puzzle; carry that forward.
    if (!r.seed) nudgeSkill('pattern-breaker', r.level - (progressStore.get().skill['pattern-breaker'] ?? 2));
    play('complete');
    if (won) void celebrate('big');
    toTop();
    setRun(() => ({ ...r, result: { won, reward } }));
  };

  // The clock stops while an explanation is on screen, so there's time to learn from it.
  useTimer(run.mode === 'rush' && !answered && !over, () => {
    const time = latest.current.time - 1;
    latest.current = { ...latest.current, time };
    setRun((r) => r && { ...r, time });
    if (time <= 0) finish();
  });

  const answer = (value: string) => {
    if (answered || !value) return;
    const ok = value === p.answer;
    play(ok ? 'correct' : 'wrong');
    const adaptive = (settingsStore.get().difficulty['pattern-breaker'] ?? 'auto') === 'auto' && !run.seed;
    const points = Math.round((60 + run.gen.meta.difficulty * 10 + Math.min(run.streak, 10) * 8) * (run.hinted ? 0.5 : 1));
    setRun((r) => r && {
      ...r, picked: value, n: r.n + 1, correct: r.correct + (ok ? 1 : 0), streak: ok ? r.streak + 1 : 0, bestStreak: Math.max(r.bestStreak, ok ? r.streak + 1 : 0),
      hearts: r.hearts - (ok ? 0 : 1), time: r.time + (ok && r.mode === 'rush' ? 5 : 0), score: r.score + (ok ? points : 0), level: adaptive ? clamp(r.level + (ok ? (r.streak >= 2 ? 0.7 : 0.4) : -0.7)) : r.level,
    });
  };
  const advance = () => {
    if (over) return finish();
    play('click');
    setTyped('');
    toTop();
    setRun((r) => r && { ...r, picked: undefined, hinted: false, gen: draw(r.kind, r.level, r.seed, r.n) });
  };
  useNumberKeys(p.options?.length ?? 0, (i) => answer(p.options![i].id), !answered);
  useEffect(() => { if (answered) next.current?.focus({ preventScroll: true }); }, [answered]);
  useEffect(() => {
    // Only pull up a keyboard where there's a real one.
    if (!p.options && !answered && matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
  }, [p, answered]);

  const options = p.options;
  const pictures = options?.some((o) => o.glyph);
  const answerLabel = options ? options.find((o) => o.id === p.answer)?.label : p.answer;

  return (
    <GameShell game="pattern-breaker">
      <div className="mb-4 flex items-center gap-4">
        <div className="flex-1">
          {run.mode === 'calm' && <><p className="num text-sm font-bold text-mute">Puzzle {Math.min(run.n + (answered ? 0 : 1), CALM_LENGTH)} of {CALM_LENGTH}</p><ProgressBar className="mt-1.5" value={run.n} max={CALM_LENGTH} label="Puzzles done" /></>}
          {run.mode === 'rush' && <><p className={cx('num flex items-center gap-1.5 font-display text-xl', run.time <= 10 && 'text-bad')}><Clock size={18} />{clock(Math.max(0, run.time))}</p><ProgressBar className="mt-1.5" value={run.time} max={RUSH_SECONDS} label="Time left" /></>}
          {run.mode === 'survival' && <div className="flex gap-1.5" role="img" aria-label={`${run.hearts} hearts left`}>{[0, 1, 2].map((i) => <Heart key={i} size={28} className={i < run.hearts ? 'text-[#ec5f94]' : 'text-line'} fill={i < run.hearts ? 'currentColor' : 'none'} />)}</div>}
        </div>
        {run.streak >= 2 && <motion.span key={run.streak} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="chip num text-base"><Flame size={17} className="text-[#d9662b]" fill="#ffc45e" />{run.streak}</motion.span>}
        <p className="num font-display text-2xl" aria-label={`Score ${run.score}`}>{run.score}</p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={run.gen.meta.seed} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.18 }} className={cx('card p-5 text-center sm:p-8', answered && !right && 'shake')}>
          <div className="flex items-center justify-between gap-2 text-sm font-semibold text-mute"><span>{KINDS.find((k) => k.id === p.kind)!.label}</span><span className="num">Level {run.gen.meta.difficulty}</span></div>
          <h2 className="mx-auto my-5 max-w-xl text-2xl sm:text-3xl">{plain(p.prompt)}</h2>
          <PuzzleVisual v={p.visual} />

          {options ? (
            <div className={cx('mt-7 grid gap-3', pictures ? (options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3') : 'sm:grid-cols-2')}>
              {options.map((o, i) => {
                const isAnswer = answered && o.id === p.answer, isWrong = answered && o.id === run.picked && !right;
                return (
                  <button key={o.id} disabled={answered} onClick={() => answer(o.id)} data-option={o.id}
                    className={cx('option relative', pictures ? 'grid place-items-center p-2' : 'flex items-center gap-3', isAnswer && 'border-good bg-goodbg text-good', isWrong && 'border-bad bg-badbg text-bad')}>
                    {o.glyph ? <GlyphView g={o.glyph} className="aspect-square w-full max-w-28" /> : <span className="flex-1">{plain(o.label)}</span>}
                    {isAnswer ? <Check size={20} strokeWidth={3} className={pictures ? 'absolute top-2 right-2' : ''} /> : isWrong ? <X size={20} strokeWidth={3} className={pictures ? 'absolute top-2 right-2' : ''} /> : <kbd className={cx('hidden font-sans text-sm text-mute [@media(pointer:fine)]:block', pictures && 'absolute top-1.5 left-2.5')}>{i + 1}</kbd>}
                  </button>
                );
              })}
            </div>
          ) : (
            <form className="mx-auto mt-7 flex max-w-sm gap-3" onSubmit={(e) => { e.preventDefault(); const v = typed.trim().replace('−', '-'); if (/^-?\d+$/.test(v)) answer(String(Number(v))); }}>
              <input ref={input} className={cx('field num text-center', answered && (right ? 'border-good bg-goodbg text-good' : 'border-bad bg-badbg text-bad'))} inputMode={p.answer.startsWith('-') ? 'text' : 'numeric'} autoComplete="off" value={answered ? run.picked : typed} disabled={answered} onChange={(e) => setTyped(e.target.value)} placeholder="Your answer" aria-label="Your answer" />
              {!answered && <button className="btn" disabled={!/^\s*[-−]?\d+\s*$/.test(typed)}>Check</button>}
            </form>
          )}

          {run.hinted && !answered && <p className="mt-5 rounded-2xl bg-tint p-4 text-left">{plain(p.hint)}</p>}
          {answered && (
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className={cx('mt-6 rounded-3xl p-5 text-left', right ? 'bg-goodbg' : 'bg-badbg')} role="status">
              <p className={cx('font-display text-xl', right ? 'text-good' : 'text-bad')}>{right ? 'That’s it!' : answerLabel ? `Not this time. It’s ${plain(answerLabel)}.` : 'Not this time.'}</p>
              <p className="mt-1">{plain(p.explanation)}</p>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-5 flex justify-center gap-3">
        {answered ? <button ref={next} className="btn w-full text-lg sm:w-auto sm:min-w-64" onClick={advance}>{over ? 'See results' : 'Next puzzle'}<ArrowRight size={20} /></button> : (
          <>
            <HintButton used={run.hinted ? 1 : 0} total={1} disabled={run.hinted} onClick={() => setRun((r) => r && { ...r, hinted: true })} />
            <button className="btn btn-soft" onClick={() => (run.n ? finish() : setRun(() => null))}>End run</button>
          </>
        )}
      </div>
    </GameShell>
  );
}

function Results({ run, again, leave }: { run: Run; again: () => void; leave: () => void }) {
  const { won, reward } = run.result!;
  return (
    <GameShell game="pattern-breaker">
      <div className="card p-5 text-center sm:p-8">
        <h2 className="text-4xl">{won ? 'Pattern broken!' : 'Good run'}</h2>
        <div className="num my-6 grid grid-cols-3 gap-3">
          {[[`${run.correct}/${run.n}`, 'solved'], [`${run.n ? Math.round((run.correct / run.n) * 100) : 0}%`, 'accuracy'], [run.bestStreak, 'best streak']].map(([v, l]) => <div key={l} className="rounded-2xl bg-tint p-3"><p className="font-display text-2xl">{v}</p><p className="text-sm text-mute">{l}</p></div>)}
        </div>
        <div className="text-left"><RewardSummary reward={reward} score={run.score} /></div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <button className="btn" onClick={again}>Play again</button><button className="btn btn-soft" onClick={leave}>Change mode</button>
          {run.seed && <ShareButton game="pattern-breaker" seed={run.seed} difficulty={run.base} className="btn btn-soft sm:col-span-2" />}
        </div>
      </div>
    </GameShell>
  );
}
