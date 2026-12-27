import { ArrowLeft, CircleHelp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Modal, cx } from '@/components/ui';
import { gameById } from '@/data/games';
import { useTitle } from '@/hooks';
import type { GameId } from '@/types';
import { SoundButton } from './NavBar';

/** The frame around every game: a way home, help, sound and an optional status slot. */
export function GameShell({ game, children, status, wide }: { game: GameId; children: ReactNode; status?: ReactNode; wide?: boolean }) {
  const info = gameById(game);
  const [help, setHelp] = useState(false);
  useTitle(info.name);
  return (
    <div className="pb-safe">
      <header className="pt-safe sticky top-0 z-20 bg-bg pb-2">
        <div className={cx('mx-auto flex items-center gap-2 px-4', wide ? 'max-w-6xl' : 'max-w-3xl')}>
          <Link to="/" className="icon-btn" aria-label="Back to the house"><ArrowLeft size={20} /></Link>
          <h1 className="min-w-0 flex-1 px-1 text-[1.0625rem] sm:text-xl">{info.name}</h1>
          {status}
          <button className="icon-btn" onClick={() => setHelp(true)} aria-label="How to play"><CircleHelp size={20} /></button>
          <SoundButton />
        </div>
      </header>
      <div className={cx('mx-auto px-4 pt-2', wide ? 'max-w-6xl' : 'max-w-3xl')}>{children}</div>
      <Modal open={help} onClose={() => setHelp(false)} title="How to play">
        <ul className="space-y-3">{info.help.map((h) => <li key={h} className="flex gap-3"><span className="mt-2.5 size-2 shrink-0 rounded-full bg-pink" />{h}</li>)}</ul>
        <button className="btn mt-6 w-full" onClick={() => setHelp(false)}>Got it</button>
      </Modal>
    </div>
  );
}
