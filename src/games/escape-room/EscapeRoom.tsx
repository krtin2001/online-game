import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bolt, Check, CircleDashed, Cog, Coins, CupSoda, Delete, DoorOpen, Droplet, Eraser, FlameKindling, Fuel, Grab, Hammer, Key, Lamp, Lock, Magnet, NotebookPen, Package, Pipette, RotateCw, Scissors, ScrollText, Spline, Wrench, Zap, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DifficultyPicker, GameIntro, RewardSummary, ShareButton, Stars } from '@/components/GameParts';
import { Keyboard } from '@/components/Keyboard';
import { GameShell } from '@/components/layout/GameShell';
import { HintButton, Modal, ProgressBar, cx } from '@/components/ui';
import { WALL_PROPS } from '@/data/escape/environments';
import { nextChallenge, type Generated } from '@/engines/challenge';
import { toTop, useSaved, useSeedParams, useTimer } from '@/hooks';
import { isDailySeed } from '@/progress/daily';
import { difficultyFor, recordGame } from '@/progress/store';
import type { Reward } from '@/types';
import { celebrate } from '@/utils/confetti';
import { clock } from '@/utils/dates';
import { play } from '@/utils/sound';
import { ClueArt, EmblemIcon } from './ClueArt';
import { combine, enterCode, escapeEngine, initialState, isOpen, nextStep, search, useItem as applyItem, type Step } from './engine';
import { PropArt } from './PropArt';
import type { EscapeGame, EscapeState, LockInput, RoomObject } from './types';

const ITEM_ICONS: Record<string, LucideIcon> = { key: Key, crowbar: Hammer, scissors: Scissors, magnet: Magnet, string: Spline, lamp: Lamp, flame: FlameKindling, screwdriver: Wrench, droplet: Droplet, cog: Cog, zap: Zap, crank: RotateCw, rod: Pipette, handle: Grab, cloth: Eraser, bottle: CupSoda, hook: CircleDashed, coin: Coins, jug: Fuel, paper: ScrollText };
const ItemIcon = ({ g, id, size = 26 }: { g: EscapeGame; id: string; size?: number }) => { const I = ITEM_ICONS[g.items[id].icon] ?? Package; return <I size={size} />; };

interface Play { gen: Generated<EscapeGame>; state: EscapeState; seconds: number; hints: number; result?: { score: number; stars: number; reward: Reward } }

export default function EscapeRoom() {
  const link = useSeedParams();
  const [game, setGame] = useSaved<Play | null>('save:escape', null);
  const [invited, setInvited] = useState(false);
  const start = (seed?: string) => {
    play('open');
    toTop();
    link.clear();
    setInvited(false);
    setGame({ gen: nextChallenge(escapeEngine, { difficulty: seed ? link.d : difficultyFor('escape-room'), options: undefined, seed }), state: initialState(), seconds: 0, hints: 0 });
  };
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !link.seed) return;
    opened.current = true;
    if (game?.gen.meta.seed === link.seed && !game.result) link.clear();
    else if (game && !game.result) setInvited(true);
    else start(link.seed);
  });

  if (!game || invited)
    return (
      <GameShell game="escape-room">
        <GameIntro game="escape-room">
          {invited ? (
            <div className="space-y-3">
              <p>You’re still inside the {game!.gen.challenge.title.toLowerCase()}. Entering the new room means leaving this one.</p>
              <button className="btn w-full" onClick={() => start(link.seed)}>Enter the new room</button>
              <button className="btn btn-soft w-full" onClick={() => { setInvited(false); link.clear(); }}>Stay in this one</button>
            </div>
          ) : <div className="space-y-6"><DifficultyPicker game="escape-room" /><button className="btn w-full text-lg" onClick={() => start()}><DoorOpen size={20} />Lock me in</button></div>}
        </GameIntro>
      </GameShell>
    );
  if (game.result) return <Escaped game={game} again={() => start()} leave={() => setGame(null)} />;
  return <Inside key={game.gen.meta.seed} game={game} setGame={setGame} leave={() => setGame(null)} />;
}

const stepKey = (s: Step | null) => (!s ? '' : s.type === 'combine' ? s.recipe.makes : `${s.type}:${s.object.id}`);

/** Three nudges, each more direct than the last. */
function hintText(g: EscapeGame, s: Step, level: number): string {
  const room = s.type === 'combine' ? '' : g.rooms[s.room].name;
  if (s.type === 'combine') { const [a, b] = s.recipe.parts.map((p) => g.items[p].name.toLowerCase()); return ['Two things in your bag belong together.', `Look at the ${a} again. What’s missing?`, `Combine the ${a} with the ${b}.`][level]; }
  const name = s.object.name;
  if (s.type === 'search') return [`There’s something in ${room} you haven’t searched.`, `Something in ${room} is hiding ${s.object.items.length ? 'something useful' : 'a clue'}. Try ${WALL_PROPS.includes(s.object.prop as never) ? 'the walls' : 'the furniture'}.`, `Search this: ${name}.`][level];
  if (s.type === 'use') return ['Something in your bag has a job to do.', `Look again at this: ${name}.`, `Use the ${g.items[s.itemId].name.toLowerCase()} on this: ${name}.`][level];
  const lock = s.object.lock as Extract<RoomObject['lock'], { type: 'code' }>;
  return [`You already have every clue you need for one of the locks.`, `Match the ${lock.emblem} on this lock to the clues in your notebook: ${name}.`, `The answer is ${lock.input === 'arrows' ? [...s.answer].map((x) => ({ U: 'up', D: 'down', L: 'left', R: 'right' })[x]).join(', ') : s.answer.toUpperCase()}. Enter it here: ${name}.`][level];
}

function Inside({ game, setGame, leave }: { game: Play; setGame: (f: (g: Play | null) => Play | null) => void; leave: () => void }) {
  const g = game.gen.challenge;
  const s = game.state;
  const room = g.rooms[s.viewing];
  const [target, setTarget] = useState<string | null>(null);
  const [found, setFound] = useState<{ items: string[]; clues: string[]; line?: string } | null>(null);
  const [item, setItem] = useState<string | null>(null);
  const [notes, setNotes] = useState(false);
  const [intro, setIntro] = useState(s.searched.length === 0 && s.opened.length === 0);
  const [leaving, setLeaving] = useState(false);
  const [hint, setHint] = useState<{ key: string; level: number } | null>(null);
  const [hinting, setHinting] = useState(false);
  const [toast, setToast] = useState('');
  const latest = useRef(game);
  latest.current = game;
  useTimer(!intro && !s.escaped, () => setGame((x) => x && !x.result ? { ...x, seconds: x.seconds + 1 } : x));
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 2600); return () => clearTimeout(id); }, [toast]);

  const object = target ? g.rooms.flatMap((r) => [...r.objects, r.door]).find((o) => o.id === target) : undefined;

  const commit = (next: EscapeState, line?: string) => {
    const now = latest.current;
    const items = next.inventory.filter((i) => !now.state.inventory.includes(i));
    const clues = next.clues.filter((c) => !now.state.clues.includes(c));
    if (next.escaped) {
      const d = now.gen.meta.difficulty;
      const minutes = now.seconds / 60;
      const par = 4 + d * 1.6;
      const stars = now.hints === 0 && minutes <= par ? 3 : now.hints <= 2 ? 2 : 1;
      const score = Math.max(100, Math.round(500 + d * 70 - now.hints * 45 - Math.max(0, minutes - par) * 12 + (now.hints === 0 ? 150 : 0)));
      const reward = recordGame({ game: 'escape-room', label: g.title, won: true, score, xp: 50 + d * 9 + stars * 10, seed: now.gen.meta.seed, difficulty: d, skillKey: 'escape-room', counters: now.hints === 0 ? { 'escape-no-hints': 1 } : undefined, seen: [`env:${g.envId}`], daily: isDailySeed(now.gen.meta.seed) });
      play('complete');
      void celebrate('big');
      toTop();
      return setGame(() => ({ ...now, state: next, result: { score, stars, reward } }));
    }
    setGame((x) => x && { ...x, state: next });
    if (next.room > now.state.room) {
      play('complete');
      setTarget(null);
      setFound(null);
      setToast(line ?? 'The door opens.');
    } else setFound({ items, clues, line });
  };

  const inspect = (o: RoomObject) => {
    setFound(null);
    setTarget(o.id);
    if (isOpen(s, o) && !s.searched.includes(o.id)) {
      const next = search(s, o);
      play(o.items.length || o.clues.length ? 'correct' : 'click');
      commit(next);
    } else play('open');
  };
  const tryItem = (o: RoomObject, id: string): boolean => {
    const next = applyItem(g, s, o, id);
    if (!next) { play('wrong'); return false; }
    play('correct');
    commit(next, o.lock?.type === 'item' ? o.lock.action : undefined);
    return true;
  };
  const tryCode = (o: RoomObject, v: string): boolean => {
    const next = enterCode(g, s, o, v);
    if (!next) { play('wrong'); return false; }
    play('correct');
    commit(next, o.prop === 'door' ? 'The door swings open.' : 'Click. It opens.');
    return true;
  };
  const askHint = () => {
    const step = nextStep(g, latest.current.state);
    const key = stepKey(step);
    setHint((h) => (h?.key === key ? { key, level: Math.min(2, h.level + 1) } : { key, level: 0 }));
    setGame((x) => x && { ...x, hints: x.hints + 1 });
  };
  const step = nextStep(g, s);
  const hintLive = hint && hint.key === stepKey(step) ? hint : null;

  const [wall, floor, trim, accent] = g.palette;
  const onWall = room.objects.filter((o) => WALL_PROPS.includes(o.prop as never));
  const onFloor = room.objects.filter((o) => !WALL_PROPS.includes(o.prop as never));
  const thing = (o: RoomObject, cls: string) => {
    const locked = !isOpen(s, o), done = s.searched.includes(o.id) || (o.prop === 'door' && !locked);
    const nudge = hintLive?.level === 2 && step && step.type !== 'combine' && step.object.id === o.id;
    return (
      <button key={o.id} onClick={() => inspect(o)} data-object={o.id} aria-label={`${o.name}${locked ? ', locked' : done ? ', searched' : ''}`} className={cx('group relative transition-transform active:scale-95 [@media(hover:hover)]:hover:-translate-y-1', cls)}>
        {nudge && <motion.span className="absolute inset-0 rounded-3xl" style={{ background: accent }} animate={{ opacity: [0.15, 0.6, 0.15] }} transition={{ duration: 1.4, repeat: Infinity }} />}
        <PropArt kind={o.prop} accent={accent} className={cx('relative w-full', done && o.prop !== 'door' && 'opacity-55')} />
        {locked && o.prop !== 'door' && <span className="absolute -top-1 right-0 grid size-7 place-items-center rounded-full bg-[#35204d] text-[#ffd98a]"><Lock size={14} strokeWidth={2.6} /></span>}
        {done && o.prop !== 'door' && <span className="absolute -top-1 right-0 grid size-7 place-items-center rounded-full bg-[#fff8f1] text-[#1f7a5a]"><Check size={16} strokeWidth={3.2} /></span>}
      </button>
    );
  };

  return (
    <GameShell game="escape-room" wide status={<span className="num hidden font-display text-lg min-[400px]:block" role="timer">{clock(game.seconds)}</span>}>
      <div className="grid gap-5 pb-28 lg:grid-cols-[1.7fr_1fr] lg:items-start lg:pb-6">
        <div>
          <div className="mb-3 flex items-center gap-3">
            <button className="icon-btn" disabled={s.viewing === 0} style={{ opacity: s.viewing === 0 ? 0.35 : 1 }} aria-label="Previous room" onClick={() => { play('open'); setGame((x) => x && { ...x, state: { ...x.state, viewing: x.state.viewing - 1 } }); }}><ArrowLeft size={20} /></button>
            <div className="min-w-0 flex-1 text-center"><h2 className="text-xl leading-tight sm:text-2xl">{room.name}</h2><p className="num text-sm text-mute">{g.title}, room {s.viewing + 1} of {g.rooms.length}</p></div>
            <button className="icon-btn" disabled={s.viewing >= s.room} style={{ opacity: s.viewing >= s.room ? 0.35 : 1 }} aria-label="Next room" onClick={() => { play('open'); setGame((x) => x && { ...x, state: { ...x.state, viewing: x.state.viewing + 1 } }); }}><ArrowRight size={20} /></button>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={room.id} initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.25 }} className="relative flex min-h-[24rem] flex-col justify-between overflow-hidden rounded-[2rem] p-4 sm:min-h-[30rem] sm:p-6" style={{ background: `linear-gradient(${wall} 0 52%, ${trim} 52% 54.5%, ${floor} 54.5%)` }}>
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[52%] opacity-[0.09]" style={{ background: 'repeating-linear-gradient(90deg, #fff 0 14px, transparent 14px 44px)' }} />
              <div className="relative flex items-center justify-around gap-2 pt-2">{onWall.map((o) => thing(o, 'w-[26%] max-w-32'))}</div>
              <div className="relative mt-6 flex flex-wrap items-end justify-center gap-x-[3%] gap-y-3">{thing(room.door, 'w-[34%] max-w-44')}{onFloor.map((o) => thing(o, 'w-[27%] max-w-32'))}</div>
            </motion.div>
          </AnimatePresence>
          <p className="mt-3 text-center text-mute">{room.text}</p>
          <ProgressBar className="mt-3 h-2" value={s.searched.length + s.opened.length} max={g.rooms.reduce((n, r) => n + r.objects.length + 1 + r.objects.filter((o) => o.lock).length, 0)} label="Room explored" />
        </div>

        {/* Bag: a docked bar on phones, a side panel on larger screens */}
        <aside className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-surface px-3 pt-2.5 pb-[calc(0.7rem+env(safe-area-inset-bottom))] lg:static lg:rounded-[1.75rem] lg:border-0 lg:p-5 lg:shadow-[0_14px_34px_-18px_rgb(76_38_110/0.35)]" aria-label="Your bag">
          <h3 className="mb-3 hidden text-xl lg:block">Your bag</h3>
          <div className="flex items-center gap-2 lg:block">
            <ul className="flex min-h-14 flex-1 items-center gap-2 overflow-x-auto py-1 lg:mb-4 lg:grid lg:grid-cols-3 lg:overflow-visible">
              {s.inventory.length === 0 && <li className="px-1 text-[0.9375rem] text-mute lg:col-span-3">Empty. Tap things in the room to search them.</li>}
              {s.inventory.map((id) => <motion.li key={id} layout initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }}><button className="grid size-14 place-items-center rounded-2xl border-2 border-line bg-tint2 text-primary lg:h-auto lg:w-full lg:gap-1.5 lg:p-3" aria-label={g.items[id].name} title={g.items[id].name} onClick={() => { play('open'); setItem(id); }}><ItemIcon g={g} id={id} /><span className="hidden text-sm leading-tight font-semibold text-ink lg:block">{g.items[id].name}</span></button></motion.li>)}
            </ul>
            <div className="flex gap-2 lg:grid lg:grid-cols-2">
              <button className="btn btn-soft relative px-3" onClick={() => { play('open'); setNotes(true); }} aria-label={`Notebook, ${s.clues.length} clues`}><NotebookPen size={20} /><span className="hidden sm:inline">Clues</span><span className="num">{s.clues.length}</span></button>
              <span className="hidden lg:contents"><HintButton used={game.hints} onClick={() => setHinting(true)} /></span>
              <button className="btn btn-soft px-3 lg:hidden" onClick={() => { play('open'); setHinting(true); }}>Hint</button>
            </div>
          </div>
          <button className="mt-4 hidden min-h-11 font-semibold text-mute underline underline-offset-4 lg:block" onClick={() => setLeaving(true)}>Leave the room</button>
        </aside>
        <button className="mx-auto min-h-11 font-semibold text-mute underline underline-offset-4 lg:hidden" onClick={() => setLeaving(true)}>Leave the room</button>
      </div>

      <AnimatePresence>{toast && <motion.p role="status" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card fixed inset-x-4 bottom-28 z-40 mx-auto max-w-sm px-5 py-3 text-center font-semibold">{toast}</motion.p>}</AnimatePresence>

      <Modal open={Boolean(object)} onClose={() => { setTarget(null); setFound(null); }} title={object?.name ?? ''}>
        {object && <ObjectView key={object.id} g={g} s={s} o={object} found={found} accent={accent} floor={floor} onItem={(id) => tryItem(object, id)} onCode={(v) => tryCode(object, v)} onEnter={() => { play('open'); const idx = g.rooms.findIndex((r) => r.door.id === object.id); setTarget(null); setGame((x) => x && { ...x, state: { ...x.state, viewing: idx + 1 } }); }} />}
      </Modal>
      <Modal open={Boolean(item)} onClose={() => setItem(null)} title={item ? g.items[item]?.name ?? '' : ''}>
        {item && g.items[item] && <ItemView g={g} s={s} id={item} onCombine={(other) => {
          const r = combine(g, s, item, other);
          if (!r) { play('wrong'); return false; }
          play('correct');
          setGame((x) => x && { ...x, state: r.state });
          setItem(null);
          setToast(r.recipe.text);
          return true;
        }} />}
      </Modal>
      <Modal open={notes} onClose={() => setNotes(false)} title="Your notebook" wide>
        {s.clues.length === 0 ? <p>Nothing written down yet. Clues you find will be kept here.</p> : (
          <div className="grid gap-5 sm:grid-cols-2">{s.clues.map((id) => <ClueCard key={id} g={g} id={id} />)}</div>
        )}
      </Modal>
      <Modal open={hinting} onClose={() => setHinting(false)} title="Need a nudge?">
        {hintLive && step ? <ol className="space-y-3">{Array.from({ length: hintLive.level + 1 }, (_, i) => <li key={i} className="rounded-2xl bg-tint p-4">{hintText(g, step, i)}</li>)}</ol> : <p>Hints start vague and get more direct if you ask again. Each one lowers your score a little.</p>}
        <button className="btn mt-5 w-full" disabled={hintLive?.level === 2} onClick={() => { play('open'); askHint(); }}>{!hintLive ? 'Give me a hint' : hintLive.level === 0 ? 'A bit more' : hintLive.level === 1 ? 'Just tell me' : 'That’s as clear as it gets'}</button>
      </Modal>
      <Modal open={leaving} onClose={() => setLeaving(false)} title="Leave this room?">
        <p>If you only want a break, go home: this room is saved as you go. Leaving gives it up for good.</p>
        <div className="mt-5 flex gap-3"><button className="btn btn-soft flex-1" onClick={() => setLeaving(false)}>Stay</button><button className="btn flex-1" onClick={leave}>Give up</button></div>
      </Modal>
      <Modal open={intro} onClose={() => setIntro(false)} title={g.title}><p className="text-lg">{g.intro}</p><p className="mt-3 text-mute">{g.rooms.length === 1 ? 'One room' : `${g.rooms.length} rooms`} between you and the way out.</p><button className="btn mt-5 w-full" onClick={() => { play('open'); setIntro(false); }}>Look around</button></Modal>
    </GameShell>
  );
}

function ClueCard({ g, id }: { g: EscapeGame; id: string }) {
  const c = g.clues[id];
  return (
    <article>
      <div className="mb-2 flex items-center gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-tint2 text-primary" title={`Marked with a ${c.emblem}`} role="img" aria-label={`Marked with a ${c.emblem}`}><EmblemIcon e={c.emblem} size={20} /></span><h3 className="font-sans text-base leading-tight font-bold">{c.title}</h3></div>
      <ClueArt v={c.view} />
      <p className="mt-2 text-[0.9375rem] text-mute">{c.caption}</p>
    </article>
  );
}

function ObjectView({ g, s, o, found, accent, floor, onItem, onCode, onEnter }: { g: EscapeGame; s: EscapeState; o: RoomObject; found: { items: string[]; clues: string[]; line?: string } | null; accent: string; floor: string; onItem: (id: string) => boolean; onCode: (v: string) => boolean; onEnter: () => void }) {
  const [nope, setNope] = useState(0);
  const [msg, setMsg] = useState('');
  const open = isOpen(s, o);
  const lock = o.lock;
  const mine = lock?.type === 'code' ? s.clues.filter((c) => g.clues[c].emblem === lock.emblem && g.clues[c].puzzleId === lock.puzzleId) : [];
  const got = found && (found.items.length > 0 || found.clues.length > 0);
  const doorAhead = o.prop === 'door' && open;
  return (
    <div>
      <div className="flex items-center gap-4"><span className="shrink-0 rounded-3xl p-2" style={{ background: floor }}><PropArt kind={o.prop} accent={accent} className="size-24" /></span><p className="text-lg">{o.text}</p></div>
      {!open && lock?.type === 'item' && (
        <div className="mt-5">
          <p className="rounded-2xl bg-tint p-4 font-semibold">{lock.obstacle}</p>
          <p className="mt-4 mb-2 font-bold">{s.inventory.length ? 'Use something from your bag' : 'There’s nothing in your bag to try yet.'}</p>
          <div key={nope} className={cx('grid gap-2 sm:grid-cols-2', nope > 0 && 'shake')}>{s.inventory.map((id) => <button key={id} className="option flex items-center gap-3 py-2.5" onClick={() => { if (!onItem(id)) { setNope(nope + 1); setMsg(`The ${g.items[id].name.toLowerCase()} doesn’t help here.`); } }}><span className="text-primary"><ItemIcon g={g} id={id} size={22} /></span>{g.items[id].name}</button>)}</div>
          <p role="status" className="mt-3 min-h-6 text-center font-semibold text-bad">{msg}</p>
        </div>
      )}
      {!open && lock?.type === 'code' && (
        <div className="mt-5">
          <div className="flex items-center gap-3 rounded-2xl bg-tint p-4"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-on"><EmblemIcon e={lock.emblem} size={24} /></span><p className="font-semibold">{lock.text}</p></div>
          <Dial key={o.id} input={lock.input} length={lock.answer.length} onTry={onCode} />
          {mine.length > 0 ? <div className="mt-5 space-y-5 border-t-2 border-line pt-5"><p className="font-bold">Clues marked with the same {lock.emblem}</p>{mine.map((c) => <ClueCard key={c} g={g} id={c} />)}</div>
            : <p className="mt-4 text-center text-mute">You haven’t found a clue marked with {/^[aeiou]/.test(lock.emblem) ? 'an' : 'a'} {lock.emblem} yet.</p>}
        </div>
      )}
      {open && (
        <div className="mt-5" role="status">
          {found?.line && <p className="mb-3 rounded-2xl bg-goodbg p-4 font-semibold text-good">{found.line}</p>}
          {got ? (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <p className="font-display text-xl">You found something!</p>
              {found.items.map((id) => <div key={id} className="flex items-center gap-4 rounded-2xl bg-tint2 p-4"><motion.span initial={{ rotate: -30, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', damping: 9 }} className="text-primary"><ItemIcon g={g} id={id} size={34} /></motion.span><div><p className="font-bold">{g.items[id].name}</p><p className="text-[0.9375rem]">{g.items[id].text}</p></div></div>)}
              {found.clues.map((id) => <ClueCard key={id} g={g} id={id} />)}
            </motion.div>
          ) : doorAhead ? <button className="btn w-full" onClick={onEnter}><DoorOpen size={18} />Go through</button>
            : o.clues.length ? <div className="space-y-5">{o.clues.map((id) => <ClueCard key={id} g={g} id={id} />)}</div>
            : <p className="rounded-2xl bg-tint p-4">{found && !o.lock && !o.items.length ? 'You search it carefully. Nothing hidden here.' : 'There’s nothing else here.'}</p>}
        </div>
      )}
    </div>
  );
}

const ARROWS = { U: ArrowUp, L: ArrowLeft, R: ArrowRight, D: ArrowDown } as const;

function Dial({ input, length, onTry }: { input: LockInput; length: number; onTry: (v: string) => boolean }) {
  const [v, setV] = useState('');
  const [nope, setNope] = useState(0);
  const add = (k: string) => { play('click'); setV((x) => (x.length < length ? x + k : x)); };
  const submit = () => { if (v.length === length && !onTry(v)) { setNope(nope + 1); setV(''); } };
  const back = () => setV((x) => x.slice(0, -1));
  const cb = useRef({ add, submit, back });
  cb.current = { add, submit, back };
  useEffect(() => {
    if (input === 'letters') return; // The letter keyboard listens for itself.
    const map: Record<string, string> = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' };
    const on = (e: KeyboardEvent) => {
      if (input === 'digits' && /^\d$/.test(e.key)) cb.current.add(e.key);
      else if (input === 'arrows' && map[e.key]) { e.preventDefault(); cb.current.add(map[e.key]); }
      else if (e.key === 'Backspace') cb.current.back();
      else if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button')) cb.current.submit();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [input]);
  return (
    <div className="mt-5">
      <div key={nope} className={cx('mb-4 flex justify-center gap-1.5', nope > 0 && 'shake')} role="status" aria-label={`Entered ${v || 'nothing'}`}>
        {Array.from({ length }, (_, i) => { const A = input === 'arrows' && v[i] ? ARROWS[v[i] as keyof typeof ARROWS] : null; return <span key={i} className="grid h-14 w-full max-w-12 place-items-center rounded-xl border-2 border-line bg-[#35204d] font-display text-2xl text-[#ffd98a] uppercase">{A ? <A size={24} /> : v[i] ?? ''}</span>; })}
      </div>
      {nope > 0 && !v && <p className="mb-3 text-center font-semibold text-bad" role="status">It doesn’t budge.</p>}
      {input === 'digits' && (
        <div className="mx-auto grid max-w-64 grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => <button key={k} className="min-h-13 rounded-2xl bg-tint2 font-display text-2xl active:brightness-90" onClick={() => add(k)}>{k}</button>)}
          <button className="grid min-h-13 place-items-center rounded-2xl bg-tint2" aria-label="Delete" onClick={back}><Delete size={22} /></button>
          <button className="min-h-13 rounded-2xl bg-tint2 font-display text-2xl active:brightness-90" onClick={() => add('0')}>0</button>
          <button className="grid min-h-13 place-items-center rounded-2xl bg-primary text-on disabled:opacity-40" aria-label="Try the code" disabled={v.length < length} onClick={submit}><Bolt size={22} /></button>
        </div>
      )}
      {input === 'letters' && <Keyboard enabledInDialog enterLabel="Try" onKey={add} onDelete={back} onEnter={submit} />}
      {input === 'arrows' && (
        <div className="mx-auto max-w-56">
          <div className="grid grid-cols-3 gap-2">
            {(['', 'U', '', 'L', 'D', 'R'] as const).map((k, i) => { if (!k) return <span key={i} />; const A = ARROWS[k]; return <button key={k} className="grid min-h-16 place-items-center rounded-2xl bg-tint2 active:brightness-90" aria-label={{ U: 'Up', D: 'Down', L: 'Left', R: 'Right' }[k]} onClick={() => add(k)}><A size={26} /></button>; })}
          </div>
          <div className="mt-3 flex gap-2"><button className="btn btn-soft flex-1" aria-label="Delete" onClick={back}><Delete size={20} /></button><button className="btn flex-1" disabled={v.length < length} onClick={submit}>Try</button></div>
        </div>
      )}
    </div>
  );
}

function ItemView({ g, s, id, onCombine }: { g: EscapeGame; s: EscapeState; id: string; onCombine: (other: string) => boolean }) {
  const [nope, setNope] = useState(0);
  const others = s.inventory.filter((x) => x !== id);
  return (
    <div>
      <div className="flex items-center gap-4"><span className="grid size-20 shrink-0 place-items-center rounded-3xl bg-tint2 text-primary"><ItemIcon g={g} id={id} size={38} /></span><p className="text-lg">{g.items[id].text}</p></div>
      {others.length > 0 ? (
        <>
          <p className="mt-5 mb-2 font-bold">Combine it with</p>
          <div key={nope} className={cx('grid gap-2 sm:grid-cols-2', nope > 0 && 'shake')}>{others.map((o) => <button key={o} className="option flex items-center gap-3 py-2.5" onClick={() => { if (!onCombine(o)) setNope(nope + 1); }}><span className="text-primary"><ItemIcon g={g} id={o} size={22} /></span>{g.items[o].name}</button>)}</div>
          <p role="status" className="mt-3 min-h-6 text-center font-semibold text-bad">{nope > 0 && 'Those don’t go together.'}</p>
        </>
      ) : <p className="mt-5 text-mute">To use it, tap something in the room that needs it.</p>}
    </div>
  );
}

function Escaped({ game, again, leave }: { game: Play; again: () => void; leave: () => void }) {
  const g = game.gen.challenge, r = game.result!;
  return (
    <GameShell game="escape-room">
      <div className="card p-5 text-center sm:p-8">
        <Stars n={r.stars} />
        <h2 className="mt-3 text-4xl">You’re out!</h2>
        <PropArt kind="door" accent={g.palette[3]} className="mx-auto mt-5 w-32" />
        <p className="mt-5 text-lg">{g.finale}</p>
        <p className="num mt-4 text-mute">{clock(game.seconds)} on the clock, {game.hints === 0 ? 'no hints' : `${game.hints} ${game.hints === 1 ? 'hint' : 'hints'}`}.</p>
        <div className="mt-6 text-left"><RewardSummary reward={r.reward} score={r.score} /></div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2"><button className="btn sm:col-span-2" onClick={again}><DoorOpen size={18} />Next room</button><ShareButton game="escape-room" seed={game.gen.meta.seed} difficulty={game.gen.meta.difficulty} /><button className="btn btn-soft" onClick={leave}>Change difficulty</button></div>
      </div>
    </GameShell>
  );
}
