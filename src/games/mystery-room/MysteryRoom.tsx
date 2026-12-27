import { AnimatePresence, motion } from 'framer-motion';
import { Check, Gavel, HelpCircle, MapPin, MessageCircle, Search, Users, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Portrait } from '@/components/art/Portrait';
import { DifficultyPicker, GameIntro, RewardSummary, ShareButton, Stars } from '@/components/GameParts';
import { GameShell } from '@/components/layout/GameShell';
import { HintButton, Modal, Prose, cx } from '@/components/ui';
import { TRAITS } from '@/data/mystery/traits';
import { PERSONALITIES } from '@/data/mystery/cast';
import { nextChallenge, type Generated } from '@/engines/challenge';
import { toTop, useSaved, useSeedParams } from '@/hooks';
import { isDailySeed } from '@/progress/daily';
import { difficultyFor, recordGame } from '@/progress/store';
import type { Reward } from '@/types';
import { celebrate } from '@/utils/confetti';
import { play } from '@/utils/sound';
import { ask, confront, isKeyEvidence, mysteryEngine, type Topic } from './engine';
import type { Clue, Mystery, Suspect } from './types';

type Line = { q: string; a: string; tone?: 'caught' | 'confessed' };
type Mark = 'clear' | 'suspect';
interface Case {
  gen: Generated<Mystery>;
  begun: boolean;
  visited: string[];
  found: string[];
  talk: Record<string, Line[]>;
  asked: string[]; // `${suspectId}:${topic}`
  marks: Record<string, Mark>;
  hints: number;
  misses: string[]; // suspects wrongly accused
  result?: { won: boolean; stars: number; score: number; reward: Reward };
}

const QUESTIONS: { id: Topic; label: (t: string) => string }[] = [
  { id: 'alibi', label: (t) => `Where were you at ${t}?` },
  { id: 'noticed', label: () => 'Did you notice anything?' },
  { id: 'relation', label: () => 'How do you know the others?' },
  { id: 'gossip', label: () => 'Who do you suspect?' },
];

/** The scene, everywhere evidence is, and a few honest dead ends. */
function placesOf(m: Mystery): string[] {
  const clued = m.clues.flatMap((c) => (c.source.type === 'place' ? [c.source.place] : []));
  const name = (id: string) => m.places.find((p) => p.id === id)?.name;
  const claimed = m.suspects.map((s) => name(s.claim.placeId));
  const passed = m.suspects.flatMap((s) => s.path.map(name));
  const all = [...new Set([...clued, ...claimed, ...passed].filter((x): x is string => Boolean(x) && x !== m.scene.name))];
  const must = new Set([...clued, ...claimed]);
  const extra = all.filter((x) => !must.has(x)).slice(0, 2);
  return [m.scene.name, ...all.filter((x) => must.has(x) || extra.includes(x)).sort()];
}
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function MysteryRoom() {
  const link = useSeedParams();
  const [game, setGame] = useSaved<Case | null>('save:mystery', null);
  const [invited, setInvited] = useState(false);
  const live = game && !game.result;

  const start = (seed?: string) => {
    const gen = nextChallenge(mysteryEngine, { difficulty: seed ? link.d : difficultyFor('mystery-room'), options: undefined, seed });
    play('open');
    toTop();
    setInvited(false);
    link.clear();
    setGame({ gen, begun: false, visited: [], found: [], talk: {}, asked: [], marks: {}, hints: 0, misses: [] });
  };
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !link.seed) return;
    opened.current = true;
    if (game?.gen.meta.seed === link.seed && !game.result) link.clear();
    else if (live) setInvited(true);
    else start(link.seed);
  });

  if (!game || invited)
    return (
      <GameShell game="mystery-room">
        <GameIntro game="mystery-room">
          {invited ? (
            <div className="space-y-3">
              <p>You’re halfway through “{game!.gen.challenge.title}”. Opening the new case will close it.</p>
              <button className="btn w-full" onClick={() => start(link.seed)}>Open the new case</button>
              <button className="btn btn-soft w-full" onClick={() => { setInvited(false); link.clear(); }}>Keep my current case</button>
            </div>
          ) : (
            <div className="space-y-6"><DifficultyPicker game="mystery-room" /><button className="btn w-full text-lg" onClick={() => start()}><Search size={20} />Open a case</button></div>
          )}
        </GameIntro>
      </GameShell>
    );
  if (game.result) return <Verdict game={game} again={() => start()} leave={() => setGame(null)} />;
  return <Investigation key={game.gen.meta.seed} game={game} setGame={setGame} drop={() => setGame(null)} />;
}

function Investigation({ game, setGame, drop }: { game: Case; setGame: (f: (g: Case | null) => Case | null) => void; drop: () => void }) {
  const m = game.gen.challenge;
  const [tab, setTab] = useState<'suspects' | 'places' | 'evidence'>('suspects');
  const [talking, setTalking] = useState<string | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [accusing, setAccusing] = useState(false);
  const [hinting, setHinting] = useState(false);
  const [dropping, setDropping] = useState(false);
  const update = (f: (g: Case) => Partial<Case>) => setGame((g) => (g ? { ...g, ...f(g) } : g));
  const find = (id: string) => { if (!game.found.includes(id)) { play('correct'); update((g) => ({ found: [...g.found, id] })); } };
  const found = game.found.map((id) => m.clues.find((c) => c.id === id)!);
  const places = placesOf(m);
  const total = m.clues.length;

  if (!game.begun)
    return (
      <GameShell game="mystery-room">
        <motion.article className="card overflow-hidden" initial={{ rotate: -1.5, y: 30, opacity: 0 }} animate={{ rotate: 0, y: 0, opacity: 1 }}>
          <div className="bg-[#4c3a87] px-6 pt-7 pb-6 text-[#fff4f3]">
            <p className="font-semibold text-[#ffd98a]">{upper(m.themeLabel)}</p>
            <h2 className="mt-1 text-4xl sm:text-5xl">{m.title}</h2>
          </div>
          <div className="p-6">
            <div className="space-y-3 text-lg">{m.intro.map((p) => <p key={p}>{p}</p>)}</div>
            <div className="mt-6 flex justify-center -space-x-3">{m.suspects.map((s) => <Portrait key={s.id} look={s.look} className="size-16 rounded-full border-4 border-surface sm:size-20" />)}</div>
            <button className="btn mt-6 w-full text-lg" onClick={() => { play('open'); update(() => ({ begun: true })); }}>Start investigating</button>
          </div>
        </motion.article>
      </GameShell>
    );

  const tabs = [
    { id: 'suspects' as const, label: 'Suspects', icon: Users },
    { id: 'places' as const, label: 'Places', icon: MapPin },
    { id: 'evidence' as const, label: `Evidence ${found.length}/${total}`, icon: Search },
  ];
  const talkTo = m.suspects.find((s) => s.id === talking);

  return (
    <GameShell game="mystery-room" wide>
      <div className="pb-24">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h2 className="text-2xl sm:text-3xl">{m.title}</h2><p className="mt-1 text-mute">It happened in {m.scene.name} at {m.slots[m.crimeSlot]}.</p></div>
          <button className="min-h-11 shrink-0 font-semibold text-mute underline underline-offset-4" onClick={() => setDropping(true)}>Drop case</button>
        </div>
        <div className="sticky top-[4.25rem] z-10 mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-tint2 p-1 lg:hidden" role="tablist">
          {tabs.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => { play('click'); setTab(t.id); }} className={cx('num flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold', tab === t.id ? 'bg-surface shadow-sm' : 'text-mute')}><t.icon size={16} className="hidden min-[420px]:block" />{t.label}</button>)}
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <div className="lg:space-y-6">
            <section className={cx(tab !== 'suspects' && 'hidden lg:block')} aria-label="Suspects">
              <h3 className="mb-3 hidden text-xl lg:block">Suspects</h3>
              <div className="grid gap-3 sm:grid-cols-2">{m.suspects.map((s) => <SuspectCard key={s.id} s={s} game={game} onTalk={() => { play('open'); setTalking(s.id); }} onMark={(mark) => { play('click'); update((g) => ({ marks: { ...g.marks, [s.id]: g.marks[s.id] === mark ? (undefined as never) : mark } })); }} />)}</div>
            </section>
            <section className={cx(tab !== 'places' && 'hidden lg:block')} aria-label="Places">
              <h3 className="mb-3 hidden text-xl lg:block">Places to search</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {places.map((p) => {
                  const here = m.clues.filter((c) => c.source.type === 'place' && c.source.place === p);
                  const been = game.visited.includes(p);
                  const left = here.filter((c) => !game.found.includes(c.id)).length;
                  return (
                    <button key={p} className={cx('option flex min-h-24 flex-col justify-between', p === m.scene.name && 'border-pink bg-tint')} onClick={() => { play('open'); setPlace(p); update((g) => ({ visited: [...new Set([...g.visited, p])] })); }}>
                      <span className="leading-tight">{upper(p)}</span>
                      <span className="text-sm font-medium text-mute">{!been ? (p === m.scene.name ? 'The scene' : 'Not searched') : left ? 'More to see' : <span className="flex items-center gap-1 text-good"><Check size={15} strokeWidth={3} />Searched</span>}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
          <section className={cx(tab !== 'evidence' && 'hidden lg:block')} aria-label="Evidence">
            <h3 className="num mb-3 hidden text-xl lg:block">Evidence {found.length}/{total}</h3>
            {found.length === 0 ? <p className="rounded-3xl border-2 border-dashed border-line p-6 text-center text-mute">Your board is empty. Search the places and question everyone.</p>
              : <div className="space-y-3">{found.map((c) => <EvidenceCard key={c.id} c={c} m={m} />)}</div>}
          </section>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-surface px-4 pt-3 pb-[calc(0.9rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-xl gap-3">
          <HintButton used={game.hints} total={m.hints.length} onClick={() => setHinting(true)} />
          <button className="btn flex-1" onClick={() => { play('open'); setAccusing(true); }}><Gavel size={18} className="hidden sm:block" />Accuse someone</button>
        </div>
      </div>

      <Modal open={Boolean(place)} onClose={() => setPlace(null)} title={place ? upper(place) : ''}>
        {place && <PlaceView m={m} place={place} found={game.found} onFind={find} />}
      </Modal>
      <Modal open={Boolean(talkTo)} onClose={() => setTalking(null)} title={talkTo?.name ?? ''} wide>
        {talkTo && <Interview m={m} s={talkTo} game={game} update={update} onFind={find} found={found} />}
      </Modal>
      <Modal open={hinting} onClose={() => setHinting(false)} title="Hints">
        <ol className="space-y-3">{m.hints.slice(0, game.hints).map((h) => <li key={h} className="rounded-2xl bg-tint p-4">{h}</li>)}</ol>
        {game.hints < m.hints.length ? <button className="btn mt-4 w-full" onClick={() => { play('open'); update((g) => ({ hints: g.hints + 1 })); }}>{game.hints ? 'Show another hint' : 'Show a hint'}</button> : <p className="mt-4 text-mute">That’s every hint. The rest is up to you.</p>}
        <p className="mt-3 text-center text-sm text-mute">Each hint lowers your score a little.</p>
      </Modal>
      <Modal open={dropping} onClose={() => setDropping(false)} title="Drop this case?">
        <p>Your evidence will be thrown away and the culprit walks free.</p>
        <div className="mt-5 flex gap-3"><button className="btn btn-soft flex-1" onClick={() => setDropping(false)}>Keep going</button><button className="btn flex-1" onClick={drop}>Drop it</button></div>
      </Modal>
      <Accusation open={accusing} onClose={() => setAccusing(false)} game={game} found={found} update={update} />
    </GameShell>
  );
}

function SuspectCard({ s, game, onTalk, onMark }: { s: Suspect; game: Case; onTalk: () => void; onMark: (m: Mark) => void }) {
  const mark = game.marks[s.id];
  const place = game.gen.challenge.places.find((p) => p.id === s.claim.placeId)!.name;
  return (
    <article className={cx('card flex flex-col p-4', mark === 'clear' && 'opacity-60')}>
      <div className="flex gap-3">
        <Portrait look={s.look} className="size-18 shrink-0 rounded-2xl" />
        <div className="min-w-0"><h4 className="font-display text-lg leading-tight">{s.name}</h4><p className="text-[0.9375rem] leading-snug text-mute">{s.role}. {PERSONALITIES.find((p) => p.id === s.personality)!.trait}.</p></div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">{Object.entries(s.traits).map(([dim, v]) => <li key={dim} className="chip">{TRAITS[dim as keyof typeof TRAITS].values.find((x) => x.value === v)!.profile}</li>)}</ul>
      <p className="mt-3 flex-1 text-[0.9375rem]">{game.asked.includes(`${s.id}:alibi`) ? <>Says they were in <strong>{place}</strong>.</> : <span className="text-mute">Alibi not checked.</span>}</p>
      <div className="mt-3 flex items-center gap-2">
        <button className="btn btn-soft flex-1" onClick={onTalk} aria-label={`Question ${s.name}`}><MessageCircle size={18} />Question</button>
        <button className={cx('icon-btn', mark === 'clear' && 'border-good bg-goodbg text-good')} aria-pressed={mark === 'clear'} aria-label={`Mark ${s.first} as cleared`} onClick={() => onMark('clear')}><Check size={20} /></button>
        <button className={cx('icon-btn', mark === 'suspect' && 'border-bad bg-badbg text-bad')} aria-pressed={mark === 'suspect'} aria-label={`Mark ${s.first} as suspicious`} onClick={() => onMark('suspect')}><HelpCircle size={20} /></button>
      </div>
    </article>
  );
}

function EvidenceCard({ c, m }: { c: Clue; m: Mystery }) {
  const from = c.source;
  return (
    <motion.article layout className="card relative p-4 pl-5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
      <span className="absolute top-4 left-0 h-9 w-1.5 rounded-r-full bg-pink" />
      <h4 className="font-bold">{c.title}</h4>
      <p className="mt-0.5 text-[0.9375rem]">{c.text}</p>
      <p className="mt-1.5 text-sm text-mute">{from.type === 'place' ? `Found: ${from.place.replace(/^the /, '')}` : `Told by ${m.suspects.find((s) => s.id === from.suspectId)!.first}`}</p>
    </motion.article>
  );
}

function PlaceView({ m, place, found, onFind }: { m: Mystery; place: string; found: string[]; onFind: (id: string) => void }) {
  const here = m.clues.filter((c) => c.source.type === 'place' && c.source.place === place);
  if (!here.length) return <p className="rounded-2xl bg-tint p-5">You check the corners, the curtains and under the furniture. Nothing out of the ordinary.</p>;
  return (
    <div className="space-y-3">
      <p className="text-mute">{here.length === 1 ? 'One thing looks out of place.' : `${here.length} things look out of place.`}</p>
      {here.map((c) => (
        <AnimatePresence key={c.id} mode="wait" initial={false}>
          {found.includes(c.id) ? (
            <motion.div key="open" initial={{ rotateX: 80, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} className="rounded-2xl bg-tint p-4"><h3 className="font-sans text-lg font-bold">{c.title}</h3><p className="mt-1">{c.text}</p></motion.div>
          ) : (
            <motion.button key="shut" exit={{ rotateX: -80, opacity: 0 }} transition={{ duration: 0.14 }} className="option flex items-center gap-3 border-dashed" onClick={() => onFind(c.id)}><Search size={20} className="text-primary" />Look closer</motion.button>
          )}
        </AnimatePresence>
      ))}
    </div>
  );
}

function Interview({ m, s, game, update, onFind, found }: { m: Mystery; s: Suspect; game: Case; update: (f: (g: Case) => Partial<Case>) => void; onFind: (id: string) => void; found: Clue[] }) {
  const [showing, setShowing] = useState(false);
  const lines = game.talk[s.id] ?? [];
  const end = useRef<HTMLDivElement>(null);
  const say = (line: Line, asked?: string) => {
    update((g) => ({ talk: { ...g.talk, [s.id]: [...(g.talk[s.id] ?? []), line] }, asked: asked ? [...new Set([...g.asked, asked])] : g.asked }));
    setTimeout(() => end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);
  };
  const question = (id: Topic, label: string) => {
    play('click');
    say({ q: label, a: ask(m, s, id) }, `${s.id}:${id}`);
    const told = id === 'noticed' && m.clues.find((c) => c.source.type === 'testimony' && c.source.suspectId === s.id);
    if (told) onFind(told.id);
  };
  const present = (c: Clue) => {
    const r = confront(m, s, c);
    play(r.outcome === 'caught' || r.outcome === 'confessed' ? 'correct' : 'click');
    say({ q: `You show them: ${c.title}`, a: r.line, tone: r.outcome === 'caught' || r.outcome === 'confessed' ? r.outcome : undefined }, `${s.id}:show:${c.id}`);
    setShowing(false);
  };
  return (
    <div>
      <div className="flex items-center gap-4 rounded-3xl bg-tint p-3"><Portrait look={s.look} mood={lines.some((l) => l.tone) ? 'worried' : 'calm'} className="size-20 shrink-0 rounded-2xl" /><p>{s.role}. {s.relationship}.</p></div>
      <div className="mt-4 space-y-3" aria-live="polite">
        {lines.map((l, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2 text-on">{l.q}</p>
            <div className={cx('mt-2 w-fit max-w-[90%] rounded-2xl rounded-bl-md px-4 py-2.5', l.tone ? 'bg-badbg' : 'bg-tint')}><Prose text={l.a} />{l.tone && <p className="mt-1 text-sm font-bold text-bad">{l.tone === 'caught' ? 'That rattled them. Their story doesn’t hold.' : 'They lied, but they’ve explained why.'}</p>}</div>
          </motion.div>
        ))}
        <div ref={end} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {QUESTIONS.map((q) => { const label = q.label(m.slots[m.crimeSlot]); const done = game.asked.includes(`${s.id}:${q.id}`); return <button key={q.id} disabled={done} className={cx('option py-2.5', done && 'opacity-50')} onClick={() => question(q.id, label)}>{label}</button>; })}
      </div>
      {found.length > 0 && (showing ? (
        <div className="mt-3 rounded-3xl bg-tint p-3">
          <div className="mb-2 flex items-center justify-between"><p className="font-bold">Show which evidence?</p><button className="icon-btn" aria-label="Cancel" onClick={() => setShowing(false)}><X size={18} /></button></div>
          <div className="grid gap-2 sm:grid-cols-2">{found.map((c) => <button key={c.id} className={cx('option py-2.5', game.asked.includes(`${s.id}:show:${c.id}`) && 'opacity-50')} onClick={() => present(c)}>{c.title}</button>)}</div>
        </div>
      ) : <button className="btn mt-3 w-full" onClick={() => { play('open'); setShowing(true); }}><Search size={18} />Show evidence</button>)}
    </div>
  );
}

function Accusation({ open, onClose, game, found, update }: { open: boolean; onClose: () => void; game: Case; found: Clue[]; update: (f: (g: Case) => Partial<Case>) => void }) {
  const m = game.gen.challenge;
  const [who, setWho] = useState<string | null>(null);
  const [proof, setProof] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const d = game.gen.meta.difficulty;
  const close = () => { setWrong(null); onClose(); };

  const finish = (won: boolean, tries: number) => {
    const key = proof.filter((id) => isKeyEvidence(m, m.clues.find((c) => c.id === id)!)).length;
    const perfect = won && tries === 1 && key === proof.length && key >= 2 && game.hints === 0;
    const stars = !won ? 0 : perfect ? 3 : tries === 1 && key >= 2 ? 2 : 1;
    const score = won ? Math.max(100, 400 + d * 40 + (tries === 1 ? 200 : 0) + key * 100 - (proof.length - key) * 60 - game.hints * 60) : 0;
    const reward = recordGame({ game: 'mystery-room', label: m.title, won, score, xp: won ? 40 + d * 6 + stars * 12 : 12, correct: won ? 1 : 0, attempted: tries, seed: game.gen.meta.seed, difficulty: d, skillKey: 'mystery-room', counters: perfect ? { 'perfect-case': 1 } : undefined, daily: isDailySeed(game.gen.meta.seed) });
    play(won ? 'complete' : 'wrong');
    if (won) void celebrate('big');
    toTop();
    update(() => ({ result: { won, stars, score, reward } }));
  };
  const submit = () => {
    const tries = game.misses.length + 1;
    if (who === m.culpritId) return finish(true, tries);
    if (tries >= 2) return finish(false, tries);
    play('wrong');
    setWrong(m.suspects.find((s) => s.id === who)!.first);
    update((g) => ({ misses: [...g.misses, who!] }));
    setWho(null);
  };
  return (
    <Modal open={open} onClose={close} title={wrong ? 'Not quite' : 'Who did it?'} wide>
      {wrong ? (
        <div className="shake"><p>{wrong} has an answer for everything, and it checks out. The real culprit is still in the building.</p><p className="mt-3 font-bold">You have one accusation left.</p><button className="btn mt-5 w-full" onClick={close}>Back to the case</button></div>
      ) : found.length < 2 ? <p>You need at least two pieces of evidence before anyone will listen. You have {found.length}.</p> : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {m.suspects.map((s) => (
              <button key={s.id} aria-pressed={who === s.id} disabled={game.misses.includes(s.id)} onClick={() => { play('click'); setWho(s.id); }} className={cx('option flex items-center gap-3 p-2', who === s.id && 'border-primary bg-tint', game.misses.includes(s.id) && 'opacity-40')}>
                <Portrait look={s.look} className="size-12 shrink-0 rounded-xl" /><span className="leading-tight">{s.first}</span>
              </button>
            ))}
          </div>
          <h3 className="mt-6 text-xl">What proves it?</h3>
          <p className="mb-3 text-mute">Choose two or three pieces that point to your suspect.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {found.map((c) => { const on = proof.includes(c.id); return <button key={c.id} aria-pressed={on} disabled={!on && proof.length >= 3} onClick={() => { play('click'); setProof(on ? proof.filter((x) => x !== c.id) : [...proof, c.id]); }} className={cx('option flex items-center gap-3 py-2.5 disabled:opacity-50', on && 'border-primary bg-tint')}><span className={cx('grid size-6 shrink-0 place-items-center rounded-lg border-2', on ? 'border-primary bg-primary text-on' : 'border-line')}>{on && <Check size={15} strokeWidth={3.5} />}</span>{c.title}</button>; })}
          </div>
          <button className="btn mt-6 w-full text-lg" disabled={!who || proof.length < 2} onClick={submit}>{who ? `Accuse ${m.suspects.find((s) => s.id === who)!.first}` : 'Choose a suspect'}</button>
          <p className="mt-3 text-center text-sm text-mute">{game.misses.length ? 'This is your last accusation.' : 'You get two accusations.'}</p>
        </>
      )}
    </Modal>
  );
}

function Verdict({ game, again, leave }: { game: Case; again: () => void; leave: () => void }): ReactNode {
  const m = game.gen.challenge;
  const r = game.result!;
  const c = m.suspects.find((s) => s.id === m.culpritId)!;
  return (
    <GameShell game="mystery-room">
      <div className="card p-5 text-center sm:p-8">
        {r.won && <Stars n={r.stars} />}
        <h2 className="mt-3 text-4xl">{r.won ? 'Case closed' : 'The culprit got away'}</h2>
        <Portrait look={c.look} mood="worried" className="mx-auto mt-5 size-28 rounded-[2rem]" />
        <p className="mt-3 text-lg">It was <strong>{c.name}</strong>, the {c.role.toLowerCase()}.</p>
        <dl className="mt-6 space-y-4 text-left">{m.explanation.map((e) => <div key={e.title}><dt className="font-display text-lg text-primary">{e.title}</dt><dd>{e.text}</dd></div>)}</dl>
        <div className="mt-6 text-left"><RewardSummary reward={r.reward} score={r.score} /></div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <button className="btn sm:col-span-2" onClick={again}><Search size={18} />Next case</button>
          <ShareButton game="mystery-room" seed={game.gen.meta.seed} difficulty={game.gen.meta.difficulty} />
          <button className="btn btn-soft" onClick={leave}>Change difficulty</button>
        </div>
      </div>
    </GameShell>
  );
}
