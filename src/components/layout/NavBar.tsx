import { Dices, Home, Settings, Trophy, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { cx } from '@/components/ui';
import { GAMES } from '@/data/games';
import { progressStore, settingsStore } from '@/progress/store';
import { play } from '@/utils/sound';
import { SettingsModal } from './SettingsModal';

/** Favours whatever hasn't been played lately. */
export function useRandomGame() {
  const navigate = useNavigate();
  return () => {
    const recent = progressStore.get().recent.slice(0, 2).map((r) => r.game);
    const pool = GAMES.filter((g) => !recent.includes(g.id));
    play('open');
    navigate(`/${pool[Math.floor(Math.random() * pool.length)].id}`);
  };
}

export function SoundButton() {
  const { sound } = settingsStore.use();
  return (
    <button className="icon-btn" aria-pressed={sound} aria-label={sound ? 'Turn sound off' : 'Turn sound on'} onClick={() => { settingsStore.set({ sound: !sound }); play('correct'); }}>
      {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  );
}

export function NavBar() {
  const [settings, setSettings] = useState(false);
  const random = useRandomGame();
  const item = 'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-bold sm:min-h-11 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 lg:px-4 sm:text-base';
  const links = (
    <>
      <NavLink to="/" end className={({ isActive }) => cx(item, isActive ? 'bg-tint2 text-primary' : 'text-mute')}><Home size={21} />Home</NavLink>
      <button className={cx(item, 'text-mute')} onClick={random}><Dices size={21} />Random</button>
      <NavLink to="/trophies" className={({ isActive }) => cx(item, isActive ? 'bg-tint2 text-primary' : 'text-mute')}><Trophy size={21} />Trophies</NavLink>
      <button className={cx(item, 'text-mute')} onClick={() => setSettings(true)}><Settings size={21} />Settings</button>
    </>
  );
  return (
    <>
      <header className="pt-safe mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 pb-2 sm:px-6">
        <Link to="/" className="flex min-h-11 items-center gap-2.5 font-display text-xl whitespace-nowrap"><img src="/favicon.svg" alt="" className="size-9" />The Playroom</Link>
        <nav aria-label="Main" className="hidden gap-1 sm:flex">{links}</nav>
        <SoundButton />
      </header>
      {/* Thumb-height navigation on phones */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-line bg-surface px-3 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] sm:hidden"><div className="flex">{links}</div></nav>
      <SettingsModal open={settings} onClose={() => setSettings(false)} />
    </>
  );
}
