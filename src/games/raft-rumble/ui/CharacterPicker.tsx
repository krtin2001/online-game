import { ChevronLeft, ChevronRight } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { cx } from '@/components/ui';
import { play } from '@/utils/sound';
import { CHARACTERS, COLOURS, HATS, type Profile } from '../characters';
import { Face } from './Face';

const CritterStage = lazy(() => import('../scene/World').then((m) => ({ default: m.CritterStage })));

export function CharacterPicker({ profile, onChange, taken = [] }: { profile: Profile; onChange: (p: Profile) => void; /** colours other people are wearing */ taken?: number[] }) {
  const set = (p: Partial<Profile>) => { play('click'); onChange({ ...profile, ...p }); };
  const hat = (by: number) => set({ hat: (profile.hat + by + HATS.length) % HATS.length });
  return (
    <div className="grid gap-5 sm:grid-cols-[13rem_1fr]">
      <div className="relative mx-auto aspect-square w-44 overflow-hidden rounded-3xl bg-[linear-gradient(#d7f6fb,#7fe3dc)] sm:w-full" data-testid="critter-stage">
        <Suspense fallback={<Face profile={profile} className="size-full" />}><CritterStage profile={profile} /></Suspense>
      </div>
      <div className="min-w-0 space-y-4">
        <label className="block"><span className="mb-1.5 block font-bold">Your name</span>
          <input className="field" value={profile.name} maxLength={14} autoComplete="off" onChange={(e) => onChange({ ...profile, name: e.target.value })} /></label>
        <div role="radiogroup" aria-label="Character" className="grid grid-cols-4 gap-2">
          {CHARACTERS.map((c, i) => (
            <button key={c.id} role="radio" aria-checked={profile.char === i} aria-label={c.name} onClick={() => set({ char: i, ...(taken.includes(c.colour) ? {} : { colour: c.colour }) })}
              className={cx('overflow-hidden rounded-2xl border-3', profile.char === i ? 'border-primary' : 'border-transparent')}>
              <Face profile={{ name: '', char: i, colour: profile.char === i ? profile.colour : c.colour, hat: profile.char === i ? profile.hat : 0 }} className="w-full" />
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Colour" className="grid grid-cols-8 gap-0.5">
          {COLOURS.map((c, i) => (
            <button key={c.name} role="radio" aria-checked={profile.colour === i} aria-label={c.name} disabled={taken.includes(i)} onClick={() => set({ colour: i })} className="grid h-11 place-items-center disabled:opacity-25">
              <span className={cx('size-7 rounded-full border-2 border-surface', profile.colour === i && 'ring-3 ring-primary')} style={{ background: c.body }} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2"><span className="flex-1 font-bold">Wearing</span>
          <button className="icon-btn" aria-label="Previous accessory" onClick={() => hat(-1)}><ChevronLeft size={20} /></button>
          <span className="w-24 text-center font-semibold" aria-live="polite">{HATS[profile.hat].name}</span>
          <button className="icon-btn" aria-label="Next accessory" onClick={() => hat(1)}><ChevronRight size={20} /></button>
        </div>
      </div>
    </div>
  );
}
