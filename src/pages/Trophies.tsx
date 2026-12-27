import { Check, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/Badge';
import { Mascot } from '@/components/art/Mascot';
import { ProgressBar, cx } from '@/components/ui';
import { GAMES } from '@/data/games';
import { useTitle } from '@/hooks';
import { ACHIEVEMENTS, levelFor } from '@/progress/achievements';
import { AVATARS, CONFETTI, THEMES, type Cosmetic } from '@/progress/cosmetics';
import { progressStore, settingsStore } from '@/progress/store';
import { celebrate } from '@/utils/confetti';
import { play } from '@/utils/sound';

export default function Trophies() {
  useTitle('Trophies');
  const p = progressStore.use();
  const s = settingsStore.use();
  const { level, into, need } = levelFor(p.xp);
  const earned = ACHIEVEMENTS.filter((a) => p.achievements[a.id]).length;
  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 sm:px-6 sm:pb-16">
      <div className="card mt-4 flex items-center gap-5 p-5 sm:p-7">
        <Mascot id={s.avatar} className="size-24 shrink-0 rounded-[2rem]" />
        <div className="flex-1"><h1 className="text-4xl">Level {level}</h1><ProgressBar className="mt-3" value={into} max={need} label="Progress to next level" /><p className="num mt-1.5 text-mute">{into} of {need} XP to level {level + 1}</p></div>
      </div>

      <h2 className="mt-10 text-3xl">Wardrobe</h2>
      <p className="mt-1 text-mute">Level up to unlock more.</p>
      <div className="mt-4 grid gap-5 lg:grid-cols-3">
        <Rack title="Avatar" items={AVATARS} value={s.avatar} level={level} onPick={(avatar) => settingsStore.set({ avatar })} render={(c) => <Mascot id={c.id} className="size-14 rounded-2xl" />} />
        <Rack title="Colours" items={THEMES} value={s.theme} level={level} onPick={(theme) => settingsStore.set({ theme })} render={(c) => <span className="flex size-14 overflow-hidden rounded-2xl border-2 border-line">{THEMES.find((t) => t.id === c.id)!.swatch.map((x) => <span key={x} className="flex-1" style={{ background: x }} />)}</span>} />
        <Rack title="Confetti" items={CONFETTI} value={s.confetti} level={level} onPick={(confetti) => { settingsStore.set({ confetti }); void celebrate('small'); }}
          render={(c) => <svg viewBox="0 0 14 14" className="size-14 rounded-2xl bg-tint2 p-3 text-pink" aria-hidden="true"><path fill="currentColor" d={CONFETTI.find((t) => t.id === c.id)!.shape || 'M1 3h6v3H1zM8 7h5v3H8zM4 9h3v3H4z'} /></svg>} />
      </div>

      <h2 className="mt-10 text-3xl">Badges</h2>
      <p className="num mt-1 text-mute">{earned} of {ACHIEVEMENTS.length} earned</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((a) => {
          const [have, want] = a.progress(p);
          const done = Boolean(p.achievements[a.id]);
          return (
            <li key={a.id} className="card flex items-center gap-3 p-3 pr-4">
              <Badge achievement={a} earned={done} size={66} />
              <div className="min-w-0 flex-1"><p className="leading-tight font-bold">{a.name}</p><p className="text-sm leading-snug text-mute">{a.text}</p>{!done && want > 1 && <div className="mt-1.5 flex items-center gap-2"><ProgressBar className="h-2 flex-1" value={have} max={want} label={a.name} /><span className="num text-xs font-semibold text-mute">{Math.min(have, want)}/{want}</span></div>}</div>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-10 text-3xl">Your numbers</h2>
      <div className="card mt-4 overflow-x-auto">
        <table className="num w-full min-w-[30rem] text-left">
          <thead className="text-sm text-mute"><tr><th className="p-4 font-semibold">Game</th><th className="p-4 font-semibold">Played</th><th className="p-4 font-semibold">Won</th><th className="p-4 font-semibold">Accuracy</th><th className="p-4 font-semibold">Best</th></tr></thead>
          <tbody>{GAMES.map((g) => { const x = p.stats[g.id]; return <tr key={g.id} className="border-t-2 border-line"><th className="p-4 font-bold">{g.name}</th><td className="p-4">{x.played}</td><td className="p-4">{x.won}</td><td className="p-4">{x.attempted ? `${Math.round((x.correct / x.attempted) * 100)}%` : 'n/a'}</td><td className="p-4">{x.best}</td></tr>; })}</tbody>
        </table>
      </div>
      <p className="num mt-3 text-mute">Longest streak: {p.streak.best} {p.streak.best === 1 ? 'day' : 'days'}</p>
    </div>
  );
}

function Rack({ title, items, value, level, onPick, render }: { title: string; items: Cosmetic[]; value: string; level: number; onPick: (id: string) => void; render: (c: Cosmetic) => ReactNode }) {
  return (
    <section className="card p-4">
      <h3 className="text-xl">{title}</h3>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {items.map((c) => {
          const locked = level < c.level;
          return (
            <button key={c.id} disabled={locked} aria-pressed={value === c.id} onClick={() => { play('open'); onPick(c.id); }}
              className={cx('relative flex flex-col items-center gap-1 rounded-2xl border-2 p-2', value === c.id ? 'border-primary bg-tint' : 'border-transparent')}>
              <span className={locked ? 'opacity-35 grayscale' : ''}>{render(c)}</span>
              <span className="text-sm font-semibold">{locked ? <span className="flex items-center gap-1 text-mute"><Lock size={12} />Level {c.level}</span> : c.name}</span>
              {value === c.id && <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-primary text-on"><Check size={13} strokeWidth={3.5} /></span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
