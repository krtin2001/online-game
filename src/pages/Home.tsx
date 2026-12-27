import { motion } from 'framer-motion';
import { ArrowRight, Check, Dices, Flame, Play, Sun, UserRound, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/Badge';
import { Dollhouse } from '@/components/Dollhouse';
import { Mascot } from '@/components/art/Mascot';
import { SceneArt } from '@/components/art/SceneArt';
import { useRandomGame } from '@/components/layout/NavBar';
import { Dots, ProgressBar, cx } from '@/components/ui';
import { GAMES, gameById } from '@/data/games';
import { useTitle } from '@/hooks';
import { ACHIEVEMENTS, levelFor, totalPlayed } from '@/progress/achievements';
import { dailyChallenge } from '@/progress/daily';
import { liveStreak, progressStore, settingsStore } from '@/progress/store';
import { dayKey, timeAgo } from '@/utils/dates';

export function Home() {
  useTitle('The Playroom');
  const random = useRandomGame();
  const p = progressStore.use();
  const daily = dailyChallenge();
  const dailyDone = p.dailyDone === dayKey();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 sm:px-6 sm:pb-16">
      <section className="grid items-center gap-8 pt-4 lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:pt-6">
        <div className="text-center lg:text-left">
          <h1 className="text-[2.75rem] sm:text-6xl lg:text-7xl">Welcome to The Playroom!</h1>
          <p className="mt-4 text-xl text-mute sm:text-2xl">Six games. Endless adventures.</p>
          <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:justify-center lg:justify-start">
            <button className="btn text-lg" onClick={random}><Dices size={22} />Play Something Random</button>
            <Link to={daily.path} className="btn btn-soft text-lg">{dailyDone ? <Check size={20} className="text-good" /> : <Sun size={20} className="text-[#c97a1b]" />}{daily.title}</Link>
          </div>
          <p className="mt-4 text-[0.9375rem] text-mute">{dailyDone ? 'Today’s challenge is done. A new one arrives at midnight.' : 'The daily challenge is the same for everyone, and pays double XP.'}</p>
        </div>
        <Dollhouse />
      </section>

      <PlayerCard />

      <section className="mt-12" aria-labelledby="games">
        <h2 id="games" className="text-3xl sm:text-4xl">Pick a room</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {GAMES.filter((g) => g.id !== 'raft-rumble').map((g, i) => (
            <motion.article key={g.id} className={cx('card group relative flex flex-col overflow-hidden', i < 2 ? 'lg:col-span-3' : 'lg:col-span-2', i === 4 && 'sm:col-span-2')}
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -40px' }} transition={{ delay: (i % 3) * 0.06 }} whileHover={{ y: -5 }}>
              <SceneArt game={g.id} className={cx('w-full', i < 2 ? 'h-44 lg:h-56' : 'h-44')} />
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-2xl">{g.name}</h3>
                <p className="mt-1.5 flex-1">{g.blurb}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-mute"><Dots n={g.dots} label={g.level} /><span className="text-sm font-semibold">{g.time}</span></div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="num text-[0.9375rem]"><span className="text-mute">{g.bestLabel} </span><strong>{p.stats[g.id].best || 'none yet'}</strong></p>
                  {/* The whole card is the target; the button is where the eye lands. */}
                  <Link to={`/${g.id}`} className="btn after:absolute after:inset-0" aria-label={`Play ${g.name}`}><Play size={18} fill="currentColor" />Play</Link>
                </div>
              </div>
            </motion.article>
          ))}
          <RaftCard />
        </div>
      </section>

      <div className="mt-12 grid gap-5 lg:grid-cols-2">
        <BadgeShelf />
        <Recent />
      </div>
    </div>
  );
}

/** The one game you can play together, so it gets the whole width. */
function RaftCard() {
  const p = progressStore.use();
  const g = gameById('raft-rumble');
  const fact = 'inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-[0.9375rem] font-bold text-[#0b4f5c]';
  return (
    <motion.article className="group relative overflow-hidden rounded-[1.75rem] bg-[#0b5f6e] text-white shadow-[0_14px_34px_-18px_rgb(11_79_92/0.7)] sm:col-span-2 lg:col-span-6 lg:grid lg:grid-cols-[1.15fr_1fr]"
      initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -40px' }} whileHover={{ y: -5 }}>
      <SceneArt game="raft-rumble" className="h-56 w-full sm:h-72 lg:h-full lg:min-h-80" />
      <div className="flex flex-col p-5 sm:p-8">
        <h3 className="text-4xl uppercase sm:text-5xl">{g.name}</h3>
        <p className="mt-3 flex-1 text-lg">{g.blurb}</p>
        <ul className="mt-5 flex flex-wrap gap-2"><li className={fact}><UserRound size={17} />Solo mode</li><li className={fact}><Users size={17} />Multiplayer mode</li><li className={fact}>1–4 players</li></ul>
        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="num"><span className="opacity-85">Personal best </span><strong>{p.stats['raft-rumble'].best || 'none yet'}</strong></p>
          <Link to="/raft-rumble" className="btn bg-[#ffd24d] text-lg text-[#35204d] [--lip:#c98f14] after:absolute after:inset-0" aria-label="Play Raft Rumble"><Play size={20} fill="currentColor" />Play</Link>
        </div>
      </div>
    </motion.article>
  );
}

function PlayerCard() {
  const p = progressStore.use();
  const s = settingsStore.use();
  const { level, into, need } = levelFor(p.xp);
  const streak = liveStreak(p);
  const tile = 'rounded-2xl bg-tint px-3 py-3 text-center';
  return (
    <section className="card mt-10 grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.3fr_1fr] lg:items-center" aria-label="Your progress">
      <div className="flex items-center gap-4">
        <Mascot id={s.avatar} className="size-18 shrink-0 rounded-3xl" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3"><p className="font-display text-2xl">Level {level}</p><p className="num text-[0.9375rem] font-semibold text-mute">{p.xp} XP</p></div>
          <ProgressBar className="mt-2" value={into} max={need} label="Progress to next level" />
          <p className="num mt-1.5 text-sm text-mute">{need - into} XP to level {level + 1}</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className={tile}><p className="num flex items-center justify-center gap-1 font-display text-2xl">{streak > 0 && <Flame size={20} className="text-[#d9662b]" fill="#ffc45e" />}{streak}</p><p className="text-sm text-mute">day streak</p></div>
        <div className={tile}><p className="num font-display text-2xl">{totalPlayed(p)}</p><p className="text-sm text-mute">games played</p></div>
        <div className={tile}><p className="num font-display text-2xl">{Object.keys(p.achievements).length}</p><p className="text-sm text-mute">of {ACHIEVEMENTS.length} badges</p></div>
      </div>
    </section>
  );
}

function BadgeShelf() {
  const p = progressStore.use();
  // Newest badges first, then whatever is closest to being earned.
  const shown = [...ACHIEVEMENTS].sort((a, b) => {
    const [ea, eb] = [p.achievements[a.id] ?? 0, p.achievements[b.id] ?? 0];
    if (ea || eb) return eb - ea;
    const near = ([x, y]: [number, number]) => x / y;
    return near(b.progress(p)) - near(a.progress(p));
  }).slice(0, 6);
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between"><h2 className="text-2xl">Badges</h2><Link to="/trophies" className="flex min-h-11 items-center gap-1 font-bold text-primary">See all <ArrowRight size={18} /></Link></div>
      <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4">
        {shown.map((a) => (
          <li key={a.id} className="text-center"><Badge achievement={a} earned={Boolean(p.achievements[a.id])} size={64} /><p className="mt-1 text-sm leading-tight font-semibold">{a.name}</p></li>
        ))}
      </ul>
    </section>
  );
}

function Recent() {
  const p = progressStore.use();
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-2xl">Recently played</h2>
      {p.recent.length === 0 ? (
        <p className="mt-3 text-mute">Nothing yet. Tap a room in the house and it’ll show up here.</p>
      ) : (
        <ul className="mt-3 space-y-1">
          {p.recent.slice(0, 5).map((r) => (
            <li key={r.at}>
              <Link to={`/${r.game}`} className="flex items-center gap-3 rounded-2xl p-1.5 transition-colors hover:bg-tint">
                <SceneArt game={r.game} className="h-12 w-16 shrink-0 rounded-xl" />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.label}</span><span className="block text-sm text-mute">{gameById(r.game).name}, {timeAgo(r.at)}</span></span>
                <span className="num pr-2 font-display text-lg">{r.score}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
