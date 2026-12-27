import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, Check, Heart, Link2, Target, Undo2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, LetterRow, type KeyState } from '@/components/Keyboard';
import { cx } from '@/components/ui';
import { isValidWord } from '@/data/words/dictionary';
import { distancesFrom, edgeBetween, neighbours } from '@/data/words/graph';
import { play } from '@/utils/sound';
import { acceptCategoryAnswer, associationOptions, ladderError, markGuess, normalise, shortestLadder, type AssociationChallenge, type CategoryChallenge, type GuessChallenge, type HiddenChallenge, type LadderChallenge } from './engine';

/** Every mode reports 0–150 points; the round applies difficulty, timer and hint adjustments. */
export interface Finish { won: boolean; points: number; correct: number; attempted: number; title: string; detail: string[]; counters?: Record<string, number> }
export interface ModeProps<C> { c: C; hints: number; timeUp: boolean; timed: boolean; onFinish: (f: Finish) => void }

/** Runs once when the clock hits zero. */
function useTimeUp(timeUp: boolean, run: () => void) {
  const done = useRef(false);
  useEffect(() => {
    if (!timeUp || done.current) return;
    done.current = true;
    run();
  });
}

const Message = ({ text, tone = 'bad' }: { text: string; tone?: 'bad' | 'good' | 'plain' }) => (
  <p key={text} role="status" className={cx('mx-auto min-h-7 text-center font-semibold', tone === 'bad' ? 'text-bad' : tone === 'good' ? 'text-good' : 'text-mute')}>{text}</p>
);

/* ---------- Word links ---------- */

function linkRoute(from: string, to: string): string[] {
  const dist = distancesFrom(to);
  const path = [from];
  while (path[path.length - 1] !== to && path.length < 20) {
    const here = path[path.length - 1];
    path.push(neighbours(here).find((e) => (dist.get(e.to) ?? 99) < dist.get(here)!)!.to);
  }
  return path;
}

export function Association({ c, hints, timeUp, onFinish }: ModeProps<AssociationChallenge>) {
  const [path, setPath] = useState([c.start]);
  const [used, setUsed] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [note, setNote] = useState<{ text: string; tone: 'bad' | 'good' | 'plain' }>({ text: 'Which of these goes with it?', tone: 'plain' });
  const here = path[path.length - 1];
  const options = useMemo(() => associationOptions(c, here, path), [c, here, path]);
  // Each hint clears two false trails from the current set.
  const [hintsHere, setHintsHere] = useState({ at: 0, base: 0 });
  const active = hintsHere.at === path.length ? hints - hintsHere.base : 0;
  const cleared = options.filter((o) => !o.edge).slice(0, active * 2).map((o) => o.word);
  const route = (from: string) => linkRoute(from, c.target).join(' → ');
  const lose = (title: string, moves: number, from: string) => onFinish({ won: false, points: 0, correct: path.length - 1, attempted: moves, title, detail: [`From “${from}” you could have gone: ${route(from)}.`] });
  useTimeUp(timeUp, () => lose('Out of time', used, here));

  const pick = (word: string) => {
    const option = options.find((o) => o.word === word)!;
    const moves = used + 1;
    setUsed(moves);
    if (!option.edge) {
      play('wrong');
      setWrong([...wrong, word]);
      setNote({ text: `“${word}” doesn’t link to “${here}”.`, tone: 'bad' });
      if (moves >= c.moves) lose('Out of moves', moves, here);
      return;
    }
    play('correct');
    const next = [...path, word];
    setPath(next);
    setWrong([]);
    setHintsHere({ at: next.length, base: hints });
    setNote({ text: `Yes: ${option.edge.why}.`, tone: 'good' });
    if (word === c.target) {
      const extra = moves - c.par;
      const why = next.slice(1).map((w, i) => { const e = edgeBetween(next[i], w); return `${next[i]} → ${w}: ${e?.why ?? ''}`; });
      onFinish({ won: true, points: Math.max(50, 120 - extra * 18), correct: next.length - 1, attempted: moves, title: extra <= 0 ? 'Shortest way there!' : 'Linked!', detail: why });
    } else if (moves >= c.moves) lose('Out of moves', moves, word);
  };
  return (
    <div>
      <div className="flex items-center justify-between gap-3 rounded-3xl bg-tint p-4">
        <p><span className="block text-sm text-mute">Reach</span><span className="flex items-center gap-2 font-display text-2xl"><Target size={22} className="text-primary" />{c.target}</span></p>
        <p className="num text-right"><span className="block text-sm text-mute">Moves left</span><span className="font-display text-2xl">{c.moves - used}</span></p>
      </div>
      <ol className="mt-5 flex flex-wrap items-center justify-center gap-2" aria-label="Your links">
        {path.map((w, i) => <li key={w + i} className="flex items-center gap-2">{i > 0 && <Link2 size={18} className="text-pink" />}<motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} className={cx('rounded-2xl px-4 py-2 font-display', i === path.length - 1 ? 'bg-primary text-2xl text-on' : 'bg-tint2 text-lg')}>{w}</motion.span></li>)}
      </ol>
      <div className="mt-4"><Message {...note} /></div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {options.map((o, i) => { const off = wrong.includes(o.word) || cleared.includes(o.word); return <motion.button key={here + o.word} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} disabled={off} onClick={() => pick(o.word)} className={cx('option min-h-16 text-center text-lg', off && 'line-through opacity-40')}>{o.word}</motion.button>; })}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- Word ladder ---------- */

export function Ladder({ c, hints, timeUp, onFinish }: ModeProps<LadderChallenge>) {
  const [steps, setSteps] = useState([c.start]);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<{ text: string; tone: 'bad' | 'plain' }>({ text: 'Change one letter to make a new word.', tone: 'plain' });
  const [tries, setTries] = useState(0);
  const [nope, setNope] = useState(0);
  const here = steps[steps.length - 1];
  const n = c.start.length;
  const seenHints = useRef(hints);
  useEffect(() => {
    if (hints === seenHints.current) return;
    seenHints.current = hints;
    const path = shortestLadder(here, c.target, 'valid');
    setNote({ text: path && !steps.includes(path[1]) ? `Try “${path[1].toUpperCase()}” next.` : 'You’re going round in circles. Undo a step or two.', tone: 'plain' });
  }, [hints, here, c.target, steps]);
  useTimeUp(timeUp, () => onFinish({ won: false, points: 0, correct: steps.length - 1, attempted: tries, title: 'Out of time', detail: [`One way: ${c.path.join(' → ')}.`] }));

  const submit = () => {
    if (!typed) return;
    const error = ladderError(here, typed, steps);
    setTries(tries + 1);
    if (error) { play('wrong'); setNope(nope + 1); return setNote({ text: error, tone: 'bad' }); }
    play('correct');
    const next = [...steps, typed];
    setSteps(next);
    setTyped('');
    if (typed === c.target) {
      const extra = next.length - 1 - c.par;
      onFinish({ won: true, points: Math.max(60, 130 - extra * 10), correct: next.length - 1, attempted: tries + 1, title: extra < 0 ? 'Better than our best!' : extra === 0 ? 'Straight to the top!' : 'You made it up', detail: [`Your ladder: ${next.join(' → ')}.`, ...(extra > 0 ? [`A shorter one: ${c.path.join(' → ')}.`] : [])], counters: extra <= 0 ? { 'ladder-par': 1 } : undefined });
    } else {
      const off = [...typed].filter((ch, i) => ch !== c.target[i]).length;
      setNote({ text: off === 1 ? 'One letter to go!' : 'Good. Keep climbing.', tone: 'plain' });
    }
  };
  return (
    <div>
      <div className="mx-auto max-w-xs">
        <p className="num mb-3 text-center text-mute">The shortest ladder we know has {c.par} steps. You’ve used {steps.length - 1}.</p>
        <div className="space-y-1.5" aria-label="Your ladder">
          {steps.slice(-4).map((w, i, all) => <motion.div key={w} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: i === all.length - 1 ? 1 : 0.6, y: 0 }}><LetterRow letters={w} length={n} className="!max-w-12 !rounded-xl" /></motion.div>)}
          <motion.div key={`try${nope}`} className={nope ? 'shake' : ''}><LetterRow letters={typed} length={n} active className="!max-w-12 !rounded-xl border-dashed" /></motion.div>
          <ArrowDown className="mx-auto text-pink" size={20} />
          <LetterRow letters={c.target} length={n} className="!max-w-12 !rounded-xl !border-primary !bg-tint2" />
        </div>
      </div>
      <div className="my-3"><Message {...note} /></div>
      <Keyboard onKey={(k) => setTyped((t) => (t.length < n ? t + k : t))} onDelete={() => setTyped((t) => t.slice(0, -1))} onEnter={submit} />
      <button className="btn btn-ghost mx-auto mt-1 flex" disabled={steps.length === 1} onClick={() => { play('click'); setSteps(steps.slice(0, -1)); setTyped(''); }}><Undo2 size={18} />Undo last step</button>
    </div>
  );
}

/* ---------- Guess the word ---------- */

const GUESSES = 5;
export function Guess({ c, hints, timeUp, onFinish }: ModeProps<GuessChallenge>) {
  const [text, setText] = useState('');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [note, setNote] = useState('');
  // A wrong guess earns another clue, and so does asking for one.
  const shown = Math.min(c.clues.length, 1 + guesses.length + hints);
  const lose = (title: string, attempted: number) => onFinish({ won: false, points: 0, correct: 0, attempted, title, detail: [`The word was “${c.word}”.`] });
  useTimeUp(timeUp, () => lose('Out of time', guesses.length));
  const submit = () => {
    const g = normalise(text);
    if (!g) return;
    if (guesses.includes(g)) return setNote('You’ve tried that one.');
    if (g === c.word || g === `${c.word}s` || `${g}s` === c.word) {
      play('correct');
      return onFinish({ won: true, points: Math.max(40, 150 - (shown - 1) * 18), correct: 1, attempted: guesses.length + 1, title: guesses.length === 0 && shown === 1 ? 'From one clue!' : 'Got it!', detail: [`The word was “${c.word}”. You needed ${shown} ${shown === 1 ? 'clue' : 'clues'}.`] });
    }
    play('wrong');
    const next = [...guesses, g];
    setGuesses(next);
    setText('');
    setNote(`It’s not “${g}”.`);
    if (next.length >= GUESSES) lose('Out of guesses', next.length);
  };
  return (
    <div>
      <div className="mb-4 flex justify-center gap-1.5" role="img" aria-label={`${GUESSES - guesses.length} guesses left`}>{Array.from({ length: GUESSES }, (_, i) => <Heart key={i} size={24} className={i < GUESSES - guesses.length ? 'text-[#ec5f94]' : 'text-line'} fill={i < GUESSES - guesses.length ? 'currentColor' : 'none'} />)}</div>
      <ol className="space-y-2" aria-label="Clues">{c.clues.slice(0, shown).map((x, i) => <motion.li key={x} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className={cx('rounded-2xl px-4 py-3 text-lg', i === shown - 1 ? 'bg-tint2 font-semibold' : 'bg-tint')}>{x}</motion.li>)}</ol>
      <form className="mt-5 flex gap-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Your guess" aria-label="Your guess" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus={matchMedia('(pointer: fine)').matches} />
        <button className="btn" disabled={!text.trim()}>Guess</button>
      </form>
      <div className="mt-3"><Message text={note} /></div>
    </div>
  );
}

/* ---------- Category rush ---------- */

export function Category({ c, hints, timeUp, timed, onFinish }: ModeProps<CategoryChallenge>) {
  const [text, setText] = useState('');
  const [list, setList] = useState<string[]>([]);
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState<{ text: string; tone: 'bad' | 'good' | 'plain' }>({ text: `Name ${c.goal} to win.`, tone: 'plain' });
  const input = useRef<HTMLInputElement>(null);
  const enough = list.length >= c.goal;
  const finish = () => {
    const missed = c.examples.filter((w) => !list.includes(w)).slice(0, 5);
    onFinish({ won: enough, points: enough ? 90 + (list.length - c.goal) * 8 : list.length * 5, correct: list.length, attempted: tries, title: enough ? 'What a list!' : 'Nearly there', detail: [`You named ${list.length}. The goal was ${c.goal}.`, ...(missed.length ? [`You could also have said: ${missed.join(', ')}.`] : [])] });
  };
  useTimeUp(timeUp, finish);
  const example = c.examples.filter((w) => !list.includes(w))[0];
  const submit = () => {
    if (!text.trim()) return;
    const ok = acceptCategoryAnswer(c, text);
    setTries(tries + 1);
    if (!ok) { play('wrong'); setNote({ text: `“${text.trim()}” isn’t on our list.`, tone: 'bad' }); }
    else if (list.includes(ok)) setNote({ text: `You’ve already said “${ok}”.`, tone: 'plain' });
    else {
      play('correct');
      setList([ok, ...list]);
      setNote({ text: list.length + 1 === c.goal ? 'Goal reached! Keep going for more.' : 'Yes!', tone: 'good' });
    }
    setText('');
    input.current?.focus();
  };
  return (
    <div>
      <h2 className="text-center text-3xl">{c.label}</h2>
      <p className="num mt-2 text-center font-display text-5xl text-primary" aria-live="polite">{list.length}<span className="text-2xl text-mute">/{c.goal}</span></p>
      <form className="mt-5 flex gap-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <input ref={input} className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type one, then press enter" aria-label="Your answer" enterKeyHint="done" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus={matchMedia('(pointer: fine)').matches} />
        <button className="btn" disabled={!text.trim()}>Add</button>
      </form>
      <div className="mt-3"><Message {...note} /></div>
      {hints > 0 && example && <p className="mt-1 text-center text-mute">One starts with <strong className="text-ink">{example.slice(0, Math.min(example.length - 1, 1 + hints)).toUpperCase()}</strong> and has {example.length} letters.</p>}
      <ul className="mt-4 flex flex-wrap justify-center gap-2">{list.map((w) => <motion.li key={w} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="chip bg-goodbg text-base text-good"><Check size={15} strokeWidth={3} />{w}</motion.li>)}</ul>
      {(!timed || enough) && <button className={cx('btn mt-6 w-full', !enough && 'btn-soft')} onClick={finish}>{enough ? 'Finish here' : 'I’m done'}</button>}
    </div>
  );
}

/* ---------- Hidden word ---------- */

export function Hidden({ c, hints, timeUp, onFinish }: ModeProps<HiddenChallenge>) {
  const [rows, setRows] = useState<string[]>([]);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const [nope, setNope] = useState(0);
  const n = c.word.length;
  const over = rows.length >= c.tries || rows.includes(c.word);
  const states = useMemo(() => {
    const out: Record<string, KeyState> = {};
    const rank = { miss: 0, near: 1, hit: 2 };
    for (const r of rows) markGuess(c.word, r).forEach((m, i) => { if (!out[r[i]] || rank[m] > rank[out[r[i]]]) out[r[i]] = m; });
    return out;
  }, [rows, c.word]);
  useTimeUp(timeUp, () => onFinish({ won: false, points: 0, correct: 0, attempted: 1, title: 'Out of time', detail: [`The word was “${c.word}”.`] }));
  const submit = () => {
    if (over) return;
    const bad = typed.length < n ? `It has ${n} letters.` : !isValidWord(typed) ? `“${typed}” isn’t in the dictionary.` : rows.includes(typed) ? 'You’ve tried that one.' : '';
    if (bad) { setNote(bad); setNope(nope + 1); play('wrong'); return; }
    const next = [...rows, typed];
    setRows(next);
    setTyped('');
    setNote('');
    play(typed === c.word ? 'correct' : 'click');
    // Let the tiles finish turning over before the result appears.
    if (typed === c.word) setTimeout(() => onFinish({ won: true, points: 150 - (next.length - 1) * 18, correct: 1, attempted: 1, title: ['Unbelievable!', 'Two tries!', 'Splendid!', 'Lovely!', 'Got there!', 'Phew!'][next.length - 1], detail: [`The word was “${c.word}”. You found it in ${next.length} ${next.length === 1 ? 'try' : 'tries'}.`] }), 900);
    else if (next.length >= c.tries) setTimeout(() => onFinish({ won: false, points: 0, correct: 0, attempted: 1, title: 'So close', detail: [`The word was “${c.word}”.`] }), 900);
  };
  return (
    <div>
      <div className="mx-auto space-y-1.5" style={{ maxWidth: `min(${n * 58}px, ${n * 6.4}dvh)` }}>
        {rows.map((r) => <LetterRow key={r} letters={r} length={n} marks={markGuess(c.word, r)} />)}
        {!over && <div key={nope} className={nope ? 'shake' : ''}><LetterRow letters={typed} length={n} active /></div>}
        {Array.from({ length: Math.max(0, c.tries - rows.length - 1) }, (_, i) => <LetterRow key={i} letters="" length={n} className="opacity-50" />)}
      </div>
      {hints > 0 && <ul className="mt-4 space-y-1 text-center">{c.clues.slice(0, hints).map((x) => <li key={x} className="font-semibold">{x}</li>)}</ul>}
      <div className="my-3"><Message text={note} /></div>
      <Keyboard states={states} disabled={over} onKey={(k) => { setNote(''); setTyped((t) => (t.length < n ? t + k : t)); }} onDelete={() => setTyped((t) => t.slice(0, -1))} onEnter={submit} />
    </div>
  );
}
