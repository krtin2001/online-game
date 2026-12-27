import { ArrowLeft, DoorOpen, Play, Search, Users, Waves } from 'lucide-react';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DifficultyPicker, GameIntro } from '@/components/GameParts';
import { GameShell } from '@/components/layout/GameShell';
import { Segmented, cx } from '@/components/ui';
import { randomSeed } from '@/engines/rng';
import { toTop } from '@/hooks';
import { difficultyFor } from '@/progress/store';
import { clock } from '@/utils/dates';
import { play } from '@/utils/sound';
import { botProfiles, cleanProfile, loadProfile, saveProfile, type Profile } from './characters';
import { Queue, type QueueView } from './net/matchmaking';
import { cleanCode, newCode, Room, validCode, type Race } from './net/room';
import { getTransport, onlineReady, usingLocal } from './net/transport';
import { loadBests, recordRace, type Recorded } from './record';
import { RULES, type Rules } from './sim/config';
import type { Results } from './sim/score';
import { CharacterPicker } from './ui/CharacterPicker';
import { Lobby } from './ui/Lobby';
import { PlayScreen } from './ui/PlayScreen';
import { ResultsScreen } from './ui/ResultsScreen';
import { TestBench } from './ui/TestBench';

type View = { at: 'menu' } | { at: 'solo' } | { at: 'friends' } | { at: 'queue' } | { at: 'room'; code: string; create: boolean; quick: boolean; key: number } | { at: 'race'; race: Race } | { at: 'done'; race: Race; results: Results; recorded: Recorded | null };

export default function RaftRumble() {
  const [params, setParams] = useSearchParams();
  const bench = Number(params.get('test'));
  if (bench) return <TestBench players={Math.min(4, Math.max(2, bench))} />;
  return <Game params={params} setParams={setParams} />;
}

function Game({ params, setParams }: { params: URLSearchParams; setParams: ReturnType<typeof useSearchParams>[1] }) {
  const [view, setView] = useState<View>(() => { const code = cleanCode(params.get('room')); return params.has('room') ? { at: 'room', code, create: params.has('create'), quick: false, key: 0 } : { at: 'menu' }; });
  const [profile, setProfile] = useState(loadProfile);
  const [setup, setSetup] = useState<{ rules: Rules; mates: number }>({ rules: 'adventure', mates: 2 });
  const save = useCallback((p: Profile) => { setProfile(p); saveProfile(cleanProfile(p)); }, []);
  // Keep the address shareable: the room is in it exactly while you're in the room.
  const address = useCallback((code: string | null) => setParams((old) => { const next = new URLSearchParams(old); next.delete('create'); if (code) next.set('room', code); else next.delete('room'); return next; }, { replace: true }), [setParams]);
  const go = useCallback((v: View) => { setView(v); address(v.at === 'room' ? v.code : null); toTop(); }, [address]);
  const openRoom = useCallback((code: string, create: boolean, quick = false) => go({ at: 'room', code, create, quick, key: Date.now() }), [go]);

  const startSolo = () => {
    const me = cleanProfile(profile);
    const difficulty = setup.rules === 'survival' ? 1 : difficultyFor('raft-rumble');
    go({ at: 'race', race: { id: randomSeed(), seed: randomSeed(), difficulty, rules: setup.rules, seats: [{ id: 'me', profile: me }, ...botProfiles(setup.mates, [me]).map((p) => ({ id: null, profile: p }))] } });
  };

  if (view.at === 'race') return (
    <PlayScreen key={view.race.id} race={view.race} room={null} me={0} onLeave={() => go({ at: 'solo' })} onRestart={startSolo}
      onDone={(results) => go({ at: 'done', race: view.race, results, recorded: recordRace(view.race, results, 0, true) })} />
  );
  if (view.at === 'room') return <RoomScreen key={view.key} code={view.code} create={view.create} quick={view.quick} profile={cleanProfile(profile)} onProfile={save} onHome={() => go({ at: 'menu' })} onNew={() => openRoom(newCode(), true)} onSolo={() => go({ at: 'solo' })} />;

  return (
    <GameShell game="raft-rumble">
      {view.at === 'menu' && <Menu profile={profile} onProfile={save} onPick={(at) => { play('open'); go({ at } as View); }} />}
      {view.at === 'solo' && <SoloSetup setup={setup} onChange={setSetup} onStart={startSolo} onBack={() => go({ at: 'menu' })} />}
      {view.at === 'friends' && <Friends onCreate={() => openRoom(newCode(), true)} onJoin={(c) => openRoom(c, false)} onBack={() => go({ at: 'menu' })} onSolo={() => go({ at: 'solo' })} />}
      {view.at === 'queue' && <QuickPlay onMatch={(code, host) => openRoom(code, host, true)} onSolo={() => go({ at: 'solo' })} onPrivate={() => openRoom(newCode(), true)} onBack={() => go({ at: 'menu' })} />}
      {view.at === 'done' && <ResultsScreen race={view.race} results={view.results} me={0} recorded={view.recorded} room={null} onAgain={startSolo} onLeave={() => go({ at: 'solo' })} />}
    </GameShell>
  );
}

const Back = ({ onClick }: { onClick: () => void }) => <button className="btn btn-ghost -ml-3" onClick={onClick}><ArrowLeft size={18} />Back</button>;

function Menu({ profile, onProfile, onPick }: { profile: Profile; onProfile: (p: Profile) => void; onPick: (at: 'solo' | 'friends' | 'queue') => void }) {
  const modes = [
    { at: 'solo' as const, icon: Waves, name: 'Solo adventure', text: 'You, a raft and some unreliable crewmates.' },
    { at: 'friends' as const, icon: Users, name: 'Play with friends', text: 'Open a room and send the link. Up to four.' },
    { at: 'queue' as const, icon: Search, name: 'Quick play', text: 'Join whoever’s looking for a crew right now.' },
  ];
  return (
    <div className="space-y-5">
      <GameIntro game="raft-rumble">
        <ul className="grid gap-3">
          {modes.map((m, i) => (
            <li key={m.at}><button className={cx('option flex items-center gap-4', i < 2 && 'border-primary')} onClick={() => onPick(m.at)}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tint2 text-primary"><m.icon size={24} /></span>
              <span><span className="block font-display text-xl font-normal">{m.name}</span><span className="block font-normal text-mute">{m.text}</span></span>
            </button></li>
          ))}
        </ul>
      </GameIntro>
      <section className="card p-5 sm:p-7"><h2 className="mb-4 text-2xl">Your rafter</h2><CharacterPicker profile={profile} onChange={onProfile} /></section>
    </div>
  );
}

function SoloSetup({ setup, onChange, onStart, onBack }: { setup: { rules: Rules; mates: number }; onChange: (s: { rules: Rules; mates: number }) => void; onStart: () => void; onBack: () => void }) {
  const bests = useMemo(loadBests, []);
  const level = difficultyFor('raft-rumble');
  const time = (setup.rules === 'timetrial' ? bests.trial : bests.times)[String(level)];
  return (
    <div className="card p-5 sm:p-7">
      <Back onClick={onBack} />
      <h2 className="mt-2 text-3xl">Solo adventure</h2>
      <div role="radiogroup" aria-label="Kind of race" className="mt-5 grid gap-3 sm:grid-cols-3">
        {(Object.keys(RULES) as Rules[]).map((id) => (
          <button key={id} role="radio" aria-checked={setup.rules === id} className={cx('option', setup.rules === id && 'border-primary bg-tint')} onClick={() => { play('click'); onChange({ ...setup, rules: id }); }}>
            <span className="block font-display text-xl font-normal">{RULES[id].name}</span><span className="mt-1 block text-[0.9375rem] font-normal text-mute">{RULES[id].text}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-5">
        <div><p className="mb-2 font-bold">Computer crewmates</p><Segmented label="Computer crewmates" value={String(setup.mates)} options={['0', '1', '2', '3'].map((id) => ({ id, label: id === '0' ? 'None' : id }))} onChange={(v) => onChange({ ...setup, mates: Number(v) })} /><p className="mt-1.5 text-sm text-mute">They lend a bit of weight and a lot of chaos. The steering is up to you.</p></div>
        {setup.rules !== 'survival' && <DifficultyPicker game="raft-rumble" />}
      </div>
      <p className="num mt-5 rounded-2xl bg-tint p-3 text-center font-semibold">{setup.rules === 'survival' ? (bests.survival ? `Furthest so far: ${bests.survival} m` : 'No distance to beat yet') : time ? `River level ${level}. Your best: ${clock(time)}` : `River level ${level}. No time to beat yet`}</p>
      <button className="btn mt-5 w-full text-lg" onClick={onStart}><Play size={20} fill="currentColor" />Launch the raft</button>
    </div>
  );
}

/** What to say when nobody has connected the site to a realtime service yet. */
function NotConnected({ onSolo, onBack }: { onSolo: () => void; onBack: () => void }) {
  return (
    <div className="card p-5 sm:p-7" data-testid="not-connected">
      <Back onClick={onBack} />
      <h2 className="mt-2 text-3xl">Online play isn’t set up yet</h2>
      <p className="mt-3">Playing across devices needs a free Supabase project to pass messages along, and this copy of The Playroom isn’t connected to one. The README explains how, and it takes about five minutes.</p>
      <p className="mt-3">Everything in solo adventure works without it.</p>
      <button className="btn mt-6 w-full" onClick={onSolo}><Waves size={18} />Play solo</button>
    </div>
  );
}

function Friends({ onCreate, onJoin, onBack, onSolo }: { onCreate: () => void; onJoin: (code: string) => void; onBack: () => void; onSolo: () => void }) {
  const [code, setCode] = useState('');
  const [bad, setBad] = useState(false);
  if (!onlineReady()) return <NotConnected onSolo={onSolo} onBack={onBack} />;
  return (
    <div className="card p-5 sm:p-7">
      <Back onClick={onBack} />
      <h2 className="mt-2 text-3xl">Play with friends</h2>
      <p className="mt-2 text-mute">Open a room, send the link, and everyone jumps on the same raft.</p>
      <button className="btn mt-5 w-full text-lg" onClick={() => { play('open'); onCreate(); }}><DoorOpen size={20} />Create a room</button>
      <form className="mt-7 border-t-2 border-line pt-6" onSubmit={(e) => { e.preventDefault(); if (validCode(code)) onJoin(code); else setBad(true); }}>
        <label className="block"><span className="mb-1.5 block font-bold">Got a room code?</span>
          <input className="field text-center font-display text-2xl font-normal tracking-[0.15em] uppercase" value={code} placeholder="AB1234" autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-invalid={bad} aria-describedby={bad ? 'code-problem' : undefined} onChange={(e) => { setBad(false); setCode(cleanCode(e.target.value).slice(0, 6)); }} /></label>
        {bad && <p id="code-problem" className="mt-2 font-semibold text-bad">Room codes are six letters and numbers.</p>}
        <button className="btn btn-soft mt-4 w-full">Join the room</button>
      </form>
    </div>
  );
}

function QuickPlay({ onMatch, onSolo, onPrivate, onBack }: { onMatch: (code: string, host: boolean) => void; onSolo: () => void; onPrivate: () => void; onBack: () => void }) {
  const [q, setQ] = useState<QueueView>({ status: 'connecting', waiting: 1 });
  const [secs, setSecs] = useState(0);
  const match = useRef(onMatch); match.current = onMatch;
  const ready = onlineReady();
  useEffect(() => {
    if (!ready) return;
    let queue: Queue | null = null, off = false;
    void getTransport().then((t) => { if (t && !off) queue = new Queue(t, setQ, (c, h) => match.current(c, h)); });
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => { off = true; queue?.close(); clearInterval(id); };
  }, [ready]);
  if (!ready) return <NotConnected onSolo={onSolo} onBack={onBack} />;
  const long = secs >= 20;
  return (
    <div className="card p-5 text-center sm:p-7" data-testid="queue">
      <div className="text-left"><Back onClick={onBack} /></div>
      <Waves size={56} className="drift mx-auto mt-2 text-primary" />
      <h2 className="mt-4 text-3xl" role="status">{q.status !== 'online' ? 'Connecting' : q.waiting > 1 ? 'Crew found! Getting the raft ready' : long ? 'Nobody else is looking right now' : 'Looking for a crew'}</h2>
      <p className="num mt-2 text-mute">{long && q.waiting < 2 ? 'We’ll keep looking while you decide. Or start something yourself:' : `Waiting ${clock(secs)}. Most people play with friends, so this can take a moment.`}</p>
      <div className={cx('mt-6 grid gap-4 sm:grid-cols-2', !long && 'opacity-90')}>
        <button className={cx('btn', !long && 'btn-soft')} onClick={onSolo}>Play solo</button><button className="btn btn-soft" onClick={onPrivate}>Create a private room</button>
      </div>
    </div>
  );
}

function RoomScreen({ code, create, quick, profile, onProfile, onHome, onNew, onSolo }: { code: string; create: boolean; quick: boolean; profile: Profile; onProfile: (p: Profile) => void; onHome: () => void; onNew: () => void; onSolo: () => void }) {
  const [room, setRoom] = useState<Room | null>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const first = useRef(profile);
  const ready = onlineReady(), valid = validCode(code);
  const [recorded, setRecorded] = useState<{ id: string; r: Recorded | null } | null>(null);

  useEffect(() => {
    if (!ready || !valid) return;
    let mine: Room | null = null, off = false, unhook = () => {};
    void getTransport().then((t) => { if (!t || off) return; mine = new Room(t, code, first.current, { create, quick }); unhook = mine.subscribe(redraw); setRoom(mine); });
    return () => { off = true; unhook(); mine?.leave(); };
  }, [code, create, quick, ready, valid]);

  const st = room?.state;
  const race = st?.race, results = st?.phase === 'results' ? st.results : null;
  const me = race?.seats.findIndex((s) => s.id === room?.me) ?? -1;
  useEffect(() => {
    if (results && race && me >= 0 && recorded?.id !== race.id) { setRecorded({ id: race.id, r: recordRace(race, results, me, false) }); toTop(); }
  }, [results, race, me, recorded]);

  if (st?.phase === 'race' && race && room) return <PlayScreen key={race.id} race={race} room={room} onDone={() => {}} onLeave={onHome} />;

  const shell = (children: React.ReactNode) => <GameShell game="raft-rumble">{children}</GameShell>;
  if (!ready) return shell(<NotConnected onSolo={onSolo} onBack={onHome} />);
  if (!valid) return shell(<Problem title="That room code doesn’t look right" text="Codes are six letters and numbers. Check the link, or start a room of your own." onNew={onNew} onHome={onHome} />);
  if (room?.problem === 'full') return shell(<Problem title="This raft is full" text="Four is the limit, and all four places are taken. Open a room of your own, or try again once someone hops off." onNew={onNew} onHome={onHome} />);
  if (room?.problem === 'elsewhere') return shell(<Problem title="You’re already aboard in another tab" text="This room is open somewhere else in your browser. Carry on there, or start a new room here." onNew={onNew} onHome={onHome} />);
  if (room?.problem === 'offline') return shell(<Problem title="Can’t reach the river" text="We’re still trying to connect. Check your internet connection. This will carry on by itself once you’re back." onNew={onNew} onHome={onHome} waiting />);
  if (room?.problem === 'closed') return shell(<Problem title="This room has closed" text="Nobody’s answering here. If the host has just switched to another app, leave this open and you’ll hop aboard when they’re back. Otherwise, start a room of your own." onNew={onNew} onHome={onHome} waiting />);
  if (!room || !st || !room.mine) return shell(<div className="card grid min-h-72 place-items-center p-6 text-center"><div><Waves size={56} className="drift mx-auto text-primary" /><p className="mt-4 font-display text-2xl" role="status">{create ? 'Opening your room' : `Paddling over to ${code}`}</p></div></div>);
  if (st.phase === 'results' && race && results) return shell(<ResultsScreen race={race} results={results} me={me} recorded={recorded?.id === race.id ? recorded.r : null} room={room} onAgain={() => room.start()} onLeave={onHome} />);
  return shell(<>{usingLocal() && <p className="chip mb-3">Test mode: this room only reaches tabs in this browser</p>}<Lobby room={room} onProfile={(p) => { onProfile(p); room.setProfile(cleanProfile(p)); }} onLeave={onHome} /></>);
}

function Problem({ title, text, onNew, onHome, waiting }: { title: string; text: string; onNew: () => void; onHome: () => void; waiting?: boolean }) {
  return (
    <div className="card p-6 text-center sm:p-9" data-testid="room-problem">
      <Waves size={52} className={cx('mx-auto text-primary', waiting && 'drift')} />
      <h2 className="mt-4 text-3xl">{title}</h2><p className="mx-auto mt-3 max-w-md text-mute">{text}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2"><button className="btn" onClick={onNew}><DoorOpen size={18} />Create a new room</button><button className="btn btn-soft" onClick={onHome}>Back to Raft Rumble</button></div>
    </div>
  );
}
