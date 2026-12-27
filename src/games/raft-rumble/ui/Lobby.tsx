import { Check, Copy, Crown, LogOut, Play, Share2, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Segmented, cx } from '@/components/ui';
import { play } from '@/utils/sound';
import type { Profile } from '../characters';
import type { Room } from '../net/room';
import { MAX_PLAYERS, RULES, type Rules } from '../sim/config';
import { CharacterPicker } from './CharacterPicker';
import { Face } from './Face';

export const inviteLink = (code: string) => { const u = new URL('/raft-rumble', location.origin); u.searchParams.set('room', code); if (new URLSearchParams(location.search).get('net') === 'local') u.searchParams.set('net', 'local'); return u.toString(); };

export function Lobby({ room, onProfile, onLeave }: { room: Room; onProfile: (p: Profile) => void; onLeave: () => void }) {
  const st = room.state!, me = room.mine;
  const [copied, setCopied] = useState(false);
  const link = inviteLink(room.code);
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); play('correct'); setTimeout(() => setCopied(false), 2200); }
    catch { window.prompt('Copy this link', link); }
  };
  const share = () => { void navigator.share({ title: 'Raft Rumble', text: 'Jump on my raft!', url: link }).catch(() => {}); };
  const others = st.crew.filter((m) => m.id !== room.me && m.online);
  const notReady = others.filter((m) => !m.ready).length;
  const canShare = typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches;
  return (
    <div className="space-y-5" data-testid="lobby">
      <section className="card p-5 sm:p-7">
        {st.quick ? (
          <div className="text-center"><h2 className="text-3xl">Crew found!</h2><p className="mt-2 text-mute" role="status">{st.autoStart === null ? 'Waiting for the others to come aboard.' : `Setting off in ${st.autoStart}. Press ready to leave sooner.`}</p></div>
        ) : (
          <div className="grid items-center gap-5 sm:grid-cols-[auto_1fr]">
            <div className="text-center sm:text-left"><p className="font-semibold text-mute">Room code</p><p className="font-display text-5xl tracking-[0.08em]" data-testid="room-code">{room.code}</p></div>
            <div className="grid gap-3">
              <button className="btn" onClick={copy}>{copied ? <Check size={18} /> : <Copy size={18} />}{copied ? 'Link copied' : 'Copy invite link'}</button>
              {canShare && <button className="btn btn-soft" onClick={share}><Share2 size={18} />Send to a friend</button>}
              <p className="text-center text-sm text-mute">Anyone with the link can join, on any phone or computer.</p>
            </div>
          </div>
        )}
        {room.status !== 'online' && <p className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-badbg p-3 font-semibold text-bad" role="status"><WifiOff size={18} />Connection lost. Trying to get back.</p>}
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Crew">
          {Array.from({ length: MAX_PLAYERS }, (_, i) => {
            const m = st.crew[i];
            if (!m) return <li key={`empty${i}`} className="grid min-h-44 place-items-center rounded-3xl border-3 border-dashed border-line p-3 text-center text-sm font-semibold text-mute">{i < st.crew.length + st.settings.bots ? 'Computer crewmate' : 'Empty spot'}</li>;
            return (
              <li key={m.id} data-testid="member" className={cx('relative rounded-3xl p-2.5 text-center', m.id === room.me ? 'bg-tint2' : 'bg-tint', !m.online && 'opacity-50')}>
                <Face profile={m.profile} className="w-full rounded-2xl" />
                <p className="mt-1.5 truncate font-bold">{m.profile.name}</p>
                <p className={cx('text-sm font-semibold', m.ready || m.id === st.host ? 'text-good' : 'text-mute')}>{!m.online ? 'Reconnecting' : m.id === st.host ? 'Host' : m.ready ? 'Ready' : 'Not ready'}</p>
                {m.crowns > 0 && <span className="num absolute top-4 right-4 flex items-center gap-1 rounded-full bg-[#35204d]/85 px-2 py-0.5 text-sm font-bold text-white"><Crown size={13} fill="#ffd24d" className="text-[#ffd24d]" />{m.crowns}</span>}
              </li>
            );
          })}
        </ul>
        {room.isHost && !st.quick ? (
          <div className="mt-6 space-y-4">
            <div><p className="mb-2 font-bold">Race</p><Segmented<Rules> label="Race" value={st.settings.rules} options={(Object.keys(RULES) as Rules[]).map((id) => ({ id, label: RULES[id].name }))} onChange={(rules) => room.setSettings({ rules })} /></div>
            {st.settings.rules !== 'survival' && <div><p className="mb-2 font-bold">River</p><Segmented label="River" value={String(st.settings.difficulty)} options={[{ id: '2', label: 'Gentle' }, { id: '5', label: 'Choppy' }, { id: '8', label: 'Savage' }]} onChange={(d) => room.setSettings({ difficulty: Number(d) })} /></div>}
            {st.crew.length < MAX_PLAYERS && <div><p className="mb-2 font-bold">Computer crewmates</p><Segmented label="Computer crewmates" value={String(Math.min(st.settings.bots, MAX_PLAYERS - st.crew.length))} options={Array.from({ length: MAX_PLAYERS - st.crew.length + 1 }, (_, i) => ({ id: String(i), label: i ? String(i) : 'None' }))} onChange={(b) => room.setSettings({ bots: Number(b) })} /></div>}
          </div>
        ) : !st.quick && <p className="mt-5 text-center text-mute">{RULES[st.settings.rules].name}{st.settings.rules !== 'survival' && `, ${st.settings.difficulty <= 3 ? 'gentle' : st.settings.difficulty <= 6 ? 'choppy' : 'savage'} river`}. The host picks the race.</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {room.isHost && !st.quick
            ? <button className="btn" onClick={() => { play('open'); room.start(); }}><Play size={18} fill="currentColor" />{others.length === 0 ? 'Start without waiting' : notReady ? `Start anyway (${notReady} not ready)` : 'Start the race'}</button>
            : <button className={cx('btn', me?.ready && 'btn-soft')} aria-pressed={me?.ready ?? false} onClick={() => { play('open'); room.setReady(!me?.ready); }}>{me?.ready ? <><Check size={18} />Ready! Tap to undo</> : 'I’m ready'}</button>}
          <button className="btn btn-soft" onClick={onLeave}><LogOut size={18} />Leave the room</button>
        </div>
      </section>
      {me && <section className="card p-5 sm:p-7"><h2 className="mb-4 text-2xl">Your rafter</h2><CharacterPicker profile={me.profile} onChange={onProfile} taken={st.crew.filter((m) => m.id !== room.me).map((m) => m.profile.colour)} /></section>}
    </div>
  );
}
