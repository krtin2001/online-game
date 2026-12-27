import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, LogOut, Maximize, Minimize, Pause, Play, RotateCcw, Volume2, VolumeX, WifiOff, Wind } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Modal, cx } from '@/components/ui';
import { settingsStore } from '@/progress/store';
import { clock } from '@/utils/dates';
import { play } from '@/utils/sound';
import { COLOURS } from '../characters';
import type { Race, Room } from '../net/room';
import { Session } from '../play/session';
import { FART_COOLDOWN, RAFTS } from '../sim/config';
import { forward, rightOf } from '../sim/course';
import type { Results } from '../sim/score';
import { TouchControls, type Stick } from './TouchControls';

const scene = import('../scene/World');
const World = lazy(() => scene);

interface Hud { t: number; phase: string; phaseT: number; s: number; air: number; lives: number; clock: number; cp: number; mode: string; cool: number; seats: { mode: string; falls: number }[]; quiet: boolean }
const read = (x: Session): Hud => {
  const v = x.view, p = v.players[x.me];
  return { t: v.t, phase: v.phase, phaseT: v.phaseT, s: Math.max(0, v.best), air: v.raft.air, lives: v.lives, clock: v.clock, cp: v.cp, mode: p?.mode ?? 'watching', cool: p?.cool ?? 0, seats: v.players.map((q) => ({ mode: q.mode, falls: q.falls })), quiet: false };
};
const KEYS: Record<string, [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

/** The race itself, filling the window. */
export function PlayScreen({ race, room, me, onDone, onLeave, onRestart }: { race: Race; room: Room | null; me?: number; onDone: (r: Results) => void; onLeave: () => void; onRestart?: () => void }) {
  const done = useRef(onDone); done.current = onDone;
  const session = useMemo(() => new Session(race, room, (r) => done.current(r), me), [race, room, me]);
  const [hud, setHud] = useState(() => read(session));
  const [menu, setMenu] = useState(false);
  const [full, setFull] = useState(false);
  const [touch, setTouch] = useState(() => matchMedia('(pointer: coarse)').matches);
  const { sound } = settingsStore.use();
  const stick = useRef<Stick>({ x: 0, y: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState(room?.status ?? 'online');

  useEffect(() => {
    session.attach();
    const id = setInterval(() => setHud(read(session)), 80);
    const off = room?.subscribe(() => setStatus(room.status));
    // For the browser tests, which can't see inside a canvas.
    (window as unknown as { __raft?: Session }).__raft = session;
    return () => { clearInterval(id); off?.(); session.dispose(); };
  }, [session, room]);
  useEffect(() => { session.paused = menu && !room; }, [menu, session, room]);

  // Page underneath stays put.
  useEffect(() => {
    const { overflow } = document.body.style; document.body.style.overflow = 'hidden';
    const change = () => setFull(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', change);
    const finger = (e: PointerEvent) => { if (e.pointerType === 'touch') setTouch(true); }; window.addEventListener('pointerdown', finger);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('fullscreenchange', change); window.removeEventListener('pointerdown', finger); if (document.fullscreenElement) void document.exitFullscreen(); };
  }, []);

  useEffect(() => {
    const held = new Set<string>();
    let frame = 0, cam: typeof import('../scene/World').camera | null = null;
    void scene.then((m) => { cam = m.camera; });
    const typing = (e: KeyboardEvent) => Boolean((e.target as HTMLElement)?.closest?.('input,textarea,[role=dialog]'));
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return;
      if (e.code in KEYS || e.code === 'Space') { e.preventDefault(); held.add(e.code); }
      if (e.repeat) return;
      if (e.code === 'Space') session.input.jump++;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') session.input.fart++;
      if (e.code === 'Escape') setMenu(true);
    };
    const up = (e: KeyboardEvent) => { held.delete(e.code); };
    const clear = () => { held.clear(); stick.current = { x: 0, y: 0 }; };
    const loop = () => {
      frame = requestAnimationFrame(loop);
      let x = stick.current.x, y = -stick.current.y;
      for (const k of held) if (KEYS[k]) { x += KEYS[k][0]; y += KEYS[k][1]; }
      const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l;
      const h = (cam?.heading ?? 0) + (cam?.orbit ?? 0), [fx, fz] = forward(h), [rx, rz] = rightOf(h);
      session.input.mx = rx * x + fx * y; session.input.mz = rz * x + fz * y;
    };
    loop();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', clear);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); };
  }, [session]);

  const el = document.documentElement;
  const canFill = typeof el.requestFullscreen === 'function';
  const fill = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void el.requestFullscreen().catch(() => {}); };
  const course = session.course, long = Number.isFinite(course.finish);
  const count = hud.phase === 'count' ? Math.max(1, Math.ceil(-hud.t)) : 0;
  const cool = Math.min(1, hud.cool / FART_COOLDOWN);
  const watching = session.me < 0;
  const flash = useFlash(hud, watching, race.rules === 'survival' ? 1 : RAFTS);
  const pill = 'rounded-2xl bg-[#35204d]/80 text-white';
  const button = cx(pill, 'pointer-events-auto grid size-11 shrink-0 place-items-center active:scale-95');

  return createPortal(
    <div ref={wrap} className="fixed inset-0 z-40 overflow-hidden bg-[#7fdfe0] text-white select-none" data-testid="race" data-phase={hud.phase} data-role={session.hosting ? 'host' : 'guest'}>
      <Suspense fallback={<div className="grid h-full place-items-center" role="status"><p className="rounded-2xl bg-[#35204d]/85 px-5 py-3 font-display text-xl">Inflating the raft</p></div>}>
        <World session={session} names={race.seats.length > 1} />
      </Suspense>

      <div className="pointer-events-none absolute inset-x-0 top-0 space-y-2 pt-[max(0.6rem,env(safe-area-inset-top))] pr-[max(0.6rem,env(safe-area-inset-right))] pl-[max(0.6rem,env(safe-area-inset-left))]">
        <div className="flex items-start gap-2">
          <button className={button} aria-label={room ? 'Leave the race' : 'Pause'} onClick={() => { play('open'); setMenu(true); }}>{room ? <LogOut size={20} /> : <Pause size={20} />}</button>
          <div className={cx(pill, 'min-w-0 flex-1 px-3 py-1.5 sm:mx-auto sm:max-w-xl')}>
            <div className="num flex items-baseline justify-between gap-3 font-display">
              <span className={cx('text-xl', race.rules === 'timetrial' && hud.clock < 8 && hud.phase === 'run' && 'text-[#ffb3c4]')}>{race.rules === 'timetrial' ? `${hud.clock.toFixed(1)}s left` : clock(Math.max(0, hud.phase === 'won' || hud.phase === 'lost' ? hud.t - hud.phaseT : hud.t))}</span>
              <span className="text-[0.9375rem]">{Math.floor(long ? Math.min(hud.s, course.finish) : hud.s)}{long ? ` / ${course.finish}` : ''} m</span>
            </div>
            {long && (
              <div className="relative mt-1 mb-1 h-2 rounded-full bg-white/25" role="progressbar" aria-label="Distance to the finish" aria-valuemin={0} aria-valuemax={course.finish} aria-valuenow={Math.round(Math.min(hud.s, course.finish))}>
                <div className="h-full rounded-full bg-[#5ff0dc]" style={{ width: `${Math.min(100, (hud.s / course.finish) * 100)}%` }} />
                {course.checkpoints.slice(1).map((c, i) => <span key={c} className={cx('absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 border-[#35204d]', i < hud.cp ? 'bg-[#ffd24d]' : 'bg-white')} style={{ left: `${(c / course.finish) * 100}%` }} />)}
              </div>
            )}
          </div>
          <button className={button} aria-pressed={sound} aria-label={sound ? 'Turn sound off' : 'Turn sound on'} onClick={() => { settingsStore.set({ sound: !sound }); play('correct'); }}>{sound ? <Volume2 size={20} /> : <VolumeX size={20} />}</button>
          {canFill && <button className={button} aria-label={full ? 'Leave full screen' : 'Full screen'} onClick={fill}>{full ? <Minimize size={20} /> : <Maximize size={20} />}</button>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className={cx(pill, 'flex items-center gap-2 px-3 py-1.5 text-sm font-bold')}>
            <span>Air</span>
            <span className="h-3 w-24 overflow-hidden rounded-full bg-white/25" role="meter" aria-label="Air in the raft" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.air)}><span className="block h-full rounded-full transition-[width]" style={{ width: `${hud.air}%`, background: hud.air > 50 ? '#8be36a' : hud.air > 25 ? '#ffd24d' : '#ff7a8f' }} /></span>
            {race.rules !== 'survival' && <span className="flex gap-1" role="img" aria-label={`${hud.lives} rafts left`}>{Array.from({ length: RAFTS }, (_, i) => <span key={i} className={cx('size-3.5 rounded-full border-[3.5px]', i < hud.lives ? 'border-[#ff5f9e]' : 'border-white/25')} />)}</span>}
          </div>
          {race.seats.length > 1 && <ul className="flex gap-1.5" aria-label="Crew">{race.seats.map((s, i) => { const gone = room && s.id !== null && !room.state?.crew.find((m) => m.id === s.id)?.online; return <li key={i} title={s.profile.name} aria-label={`${s.profile.name}: ${gone ? 'disconnected' : { aboard: 'aboard', climb: 'climbing', swim: 'in the water', bubble: 'in a bubble' }[hud.seats[i]?.mode ?? 'aboard']}`} className={cx('size-6 rounded-full border-3 transition-transform', gone ? 'border-dashed border-white opacity-50' : hud.seats[i]?.mode === 'aboard' ? 'border-white' : 'scale-75 border-[#18b9c9]')} style={{ background: COLOURS[s.profile.colour].body }} />; })}</ul>}
          {room && status !== 'online' && <p className={cx(pill, 'flex items-center gap-2 px-3 py-1.5 text-sm font-bold')} role="status"><WifiOff size={16} />Reconnecting</p>}
          {watching && <p className={cx(pill, 'px-3 py-1.5 text-sm font-bold')}>You’re watching. You’ll be in the next race.</p>}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[27%] grid place-items-center px-6 text-center" aria-live="assertive">
        <AnimatePresence mode="popLayout">
          {count > 0 ? <motion.p key={count} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} className="font-display text-8xl [text-shadow:0_4px_0_#35204d,0_0_18px_#35204d99]">{count}</motion.p>
            : flash && <motion.p key={flash.key} initial={{ y: 24, scale: 0.7, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ type: 'spring', damping: 14, stiffness: 260 }} className="font-display text-4xl [text-shadow:0_3px_0_#35204d,0_0_14px_#35204d99] sm:text-5xl">{flash.text}</motion.p>}
        </AnimatePresence>
        {count > 0 && !watching && <p className={cx(pill, 'mt-4 max-w-xs px-4 py-2 font-bold')}>Walk to one side of the raft to steer that way</p>}
      </div>

      {!watching && (touch
        ? <TouchControls stick={stick} cooldown={cool} onJump={() => { session.input.jump++; }} onFart={() => { session.input.fart++; }} />
        : (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-end justify-between px-4 text-sm font-bold">
            <p className={cx(pill, 'px-3 py-2')}>WASD or arrows to lean and steer</p>
            <div className="flex gap-2">
              <p className={cx(pill, 'flex items-center gap-2 px-3 py-2')}><ArrowUp size={18} />Space</p>
              <p className={cx(pill, 'relative flex items-center gap-2 overflow-hidden px-3 py-2')}><span className="absolute inset-y-0 left-0 bg-[#8fc93a]/70" style={{ width: `${(1 - cool) * 100}%` }} /><Wind size={18} className="relative" /><span className="relative">Shift</span></p>
            </div>
          </div>
        ))}

      <Modal open={menu} onClose={() => setMenu(false)} title={room ? 'Leave the race?' : 'Paused'}>
        {room && <p className="mb-5">Your crew can carry on without you. The computer will look after your character.</p>}
        <div className="grid gap-4">
          <button className="btn" onClick={() => setMenu(false)}><Play size={18} fill="currentColor" />{room ? 'Keep rafting' : 'Resume'}</button>
          {onRestart && <button className="btn btn-soft" onClick={onRestart}><RotateCcw size={18} />Start again</button>}
          <button className="btn btn-soft" onClick={onLeave}><LogOut size={18} />{room ? 'Leave the room' : 'Give up'}</button>
        </div>
      </Modal>
    </div>,
    document.body,
  );
}

/** Short shouts in the middle of the screen when something important changes. */
function useFlash(h: Hud, watching: boolean, rafts: number) {
  const [now, setNow] = useState<{ key: number; text: string } | null>(null);
  const last = useRef(h);
  useEffect(() => {
    const a = last.current; last.current = h;
    const say = (text: string) => setNow({ key: Math.random(), text });
    if (h.phase === 'won' && a.phase !== 'won') say('You made it!');
    else if (h.phase === 'lost' && a.phase !== 'lost') say(a.phase === 'sinking' || rafts === 1 ? 'Washed out!' : 'Out of time!');
    else if (h.phase === 'sinking' && a.phase !== 'sinking') say(h.lives > 0 ? `Raft down! ${h.lives} left` : 'Raft down!');
    else if (h.phase === 'run' && a.phase === 'count') say('Go!');
    else if (h.cp > a.cp) say('Checkpoint!');
    else if (!watching && h.mode === 'swim' && a.mode === 'aboard') say('Overboard! Swim!');
    else if (!watching && h.mode === 'bubble' && a.mode === 'swim') say('Bubble rescue!');
  }, [h, watching, rafts]);
  useEffect(() => { if (!now) return; const id = setTimeout(() => setNow(null), 1500); return () => clearTimeout(id); }, [now]);
  return now;
}
