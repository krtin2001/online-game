import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SceneArt } from '@/components/art/SceneArt';
import { GAMES, gameById } from '@/data/games';
import type { GameId } from '@/types';
import { cx } from './ui';

/** The house itself. Each lit room is a game; step in through the window. The river runs past the door. */
export function Dollhouse() {
  return (
    <div className="mx-auto w-full max-w-[34rem] lg:max-w-[31rem]">
    <div className="relative aspect-[10/11] w-full">
      <svg viewBox="0 0 500 550" className="absolute inset-0 size-full" aria-hidden="true">
        {/* chimney with slow smoke */}
        <g fill="var(--surface)" opacity="0.9"><motion.circle cx="404" cy="40" r="13" animate={{ cy: [44, 14], opacity: [0.9, 0] }} transition={{ duration: 4, repeat: Infinity }} /><motion.circle cx="414" cy="30" r="9" animate={{ cy: [44, 6], opacity: [0.9, 0] }} transition={{ duration: 4, repeat: Infinity, delay: 2 }} /></g>
        <rect x="380" y="56" width="46" height="86" rx="6" fill="#d9487d" /><rect x="373" y="50" width="60" height="18" rx="7" fill="#f58bb0" />
        {/* roof */}
        <path d="M250 6 8 190a10 10 0 0 0 6 18h472a10 10 0 0 0 6-18z" fill="#5832a6" stroke="#5832a6" strokeWidth="8" strokeLinejoin="round" />
        <clipPath id="roof"><path d="M250 6 8 190a10 10 0 0 0 6 14h472a10 10 0 0 0 6-14z" /></clipPath>
        <g clipPath="url(#roof)">{Array.from({ length: 8 }, (_, r) => <g key={r} fill={r % 2 ? '#7a4fd0' : '#8a62da'}>{Array.from({ length: 15 }, (_, c) => <circle key={c} cx={c * 36 + (r % 2 ? 18 : 0)} cy={190 - r * 27} r="22" />)}</g>)}</g>
        {/* walls */}
        <rect x="26" y="200" width="448" height="332" rx="14" fill="#f58bb0" /><rect x="26" y="200" width="448" height="14" fill="#d9487d" opacity="0.55" />
        <rect x="6" y="526" width="488" height="18" rx="9" fill="#d9487d" />
        {/* attic frame */}
        <path d="M150 196v-54a100 82 0 0 1 200 0v54z" fill="#fff8f1" />
      </svg>
      <Room id="endless-story" delay={0.75} className="top-[12.4%] left-[31.4%] h-[21.6%] w-[37.2%] rounded-t-[50%_78%] rounded-b-lg" />
      <Room id="mystery-room" delay={0.15} className="top-[40.2%] left-[7.6%] h-[26%] w-[41.2%] rounded-xl" />
      <Room id="word-wizard" delay={0.3} className="top-[40.2%] right-[7.6%] h-[26%] w-[41.2%] rounded-xl" />
      <Room id="pattern-breaker" delay={0.45} className="top-[68.4%] left-[7.6%] h-[26%] w-[41.2%] rounded-xl" />
      <Room id="escape-room" delay={0.6} className="top-[68.4%] right-[7.6%] h-[26%] w-[41.2%] rounded-xl" />
      <span className="sr-only">{GAMES.length} rooms</span>
    </div>
    <div className="relative z-10 -mt-1 px-[1.2%]"><Room id="raft-rumble" delay={0.9} className="relative! h-28 w-full rounded-2xl sm:h-32" /></div>
    </div>
  );
}

function Room({ id, className, delay }: { id: GameId; className: string; delay: number }) {
  const g = gameById(id);
  return (
    <Link to={`/${id}`} className={cx('group absolute block overflow-hidden shadow-[0_0_0_5px_#fff8f1] transition-transform duration-200 hover:z-10 hover:scale-[1.04] active:scale-[0.97]', className)}>
      <SceneArt game={id} className="size-full" view={id === 'raft-rumble' ? '20 90 280 96' : undefined} />
      {/* The lights come on one room at a time. */}
      <motion.span className="absolute inset-0 bg-[#24143a]" initial={{ opacity: 0.72 }} animate={{ opacity: 0 }} transition={{ delay: 0.25 + delay, duration: 0.35 }} />
      <span className={cx('absolute inset-x-0 bottom-0 bg-[#35204d]/85 px-1 py-1 text-center text-[0.8125rem] leading-tight font-bold text-white sm:text-[0.9375rem]')}>{g.name}</span>
    </Link>
  );
}
