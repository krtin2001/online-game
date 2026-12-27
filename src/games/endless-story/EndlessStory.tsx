import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Compass, Feather, Ghost, Heart, Laugh, Moon, Rocket, ScrollText, Search, Sparkles, Zap, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Portrait } from '@/components/art/Portrait';
import { GameIntro, RewardSummary, ShareButton } from '@/components/GameParts';
import { GameShell } from '@/components/layout/GameShell';
import { Modal, ProgressBar, Prose, cx } from '@/components/ui';
import { GENRES, WORLDS } from '@/data/stories';
import { nextChallenge } from '@/engines/challenge';
import { randomSeed } from '@/engines/rng';
import { toTop, useNumberKeys, useSaved, useSeedParams } from '@/hooks';
import { isDailySeed } from '@/progress/daily';
import { progressStore, recordGame } from '@/progress/store';
import type { Reward } from '@/types';
import { celebrate } from '@/utils/confetti';
import { play } from '@/utils/sound';
import { BEATS, advance, choices, choose, nextChapter, storyEngine } from './engine';
import type { GenreId, RoleId, StoryState, Tone } from './types';

const ICONS: Record<GenreId, LucideIcon> = { mystery: Search, romance: Heart, fantasy: Sparkles, adventure: Compass, comedy: Laugh, thriller: Zap, scifi: Rocket, suspense: Ghost };
const HUES: Record<GenreId, string> = { mystery: '#6757ab', romance: '#d9487d', fantasy: '#7a4fd0', adventure: '#1f7f79', comedy: '#c2620f', thriller: '#a83248', scifi: '#3f57ad', suspense: '#4a3b66' };
const TONES: Record<Tone, string> = { bright: 'A bright ending', bittersweet: 'A bittersweet ending', strange: 'A strange ending', dark: 'A dark ending' };
const label = (g: GenreId) => GENRES.find((x) => x.id === g)!.label;

type Saved = StoryState & { reward?: Reward };

export default function EndlessStory() {
  const link = useSeedParams();
  const [story, setStory] = useSaved<Saved | null>('save:story', null);
  const [browsing, setBrowsing] = useState(!story);
  const [replacing, setReplacing] = useState<{ genre: GenreId; seed?: string } | null>(null);

  const begin = (genre: GenreId, seed?: string) => {
    play('open');
    link.clear();
    toTop();
    setReplacing(null);
    setBrowsing(false);
    setStory(nextChallenge(storyEngine, { difficulty: 1, options: { genre }, seed }).challenge);
  };
  const ask = (genre: GenreId, seed?: string) => (story && !story.ending ? setReplacing({ genre, seed }) : begin(genre, seed));
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !link.seed) return;
    opened.current = true;
    const genre = GENRES.find((g) => g.id === link.mode)?.id ?? 'mystery';
    if (story?.seed === link.seed) link.clear();
    else ask(genre, link.seed);
  });

  const confirm = (
    <Modal open={Boolean(replacing)} onClose={() => { setReplacing(null); link.clear(); }} title="Leave this story?">
      <p>“{story?.title}” isn’t finished. Starting a new one means you won’t find out how it ends.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><button className="btn btn-soft" onClick={() => { setReplacing(null); link.clear(); setBrowsing(false); }}>Keep reading</button><button className="btn" onClick={() => begin(replacing!.genre, replacing!.seed)}>Start the new one</button></div>
    </Modal>
  );

  if (!story || browsing)
    return (
      <GameShell game="endless-story">
        <GameIntro game="endless-story">
          {story && !story.ending && <button className="btn mb-5 w-full text-lg" onClick={() => { play('open'); setBrowsing(false); }}><BookOpen size={20} />Continue “{story.title}”</button>}
          <h2 className="mb-3 text-2xl">Choose a story</h2>
          <GenreGrid onPick={ask} />
        </GameIntro>
        {confirm}
      </GameShell>
    );
  return <><Reader key={story.seed + story.chapter} story={story} setStory={setStory} browse={() => { toTop(); setBrowsing(true); }} />{confirm}</>;
}

function GenreGrid({ onPick }: { onPick: (g: GenreId) => void }) {
  const seen = progressStore.use().seen;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {GENRES.map((g) => {
        const Icon = ICONS[g.id];
        const total = Object.keys(WORLDS.find((w) => w.genre === g.id)!.endings).length;
        const got = seen.filter((s) => s.startsWith(`ending:${g.id}:`)).length;
        return (
          <button key={g.id} className="option flex items-center gap-3" onClick={() => onPick(g.id)}>
            <span className="grid h-16 w-12 shrink-0 place-items-center rounded-r-xl rounded-l-md border-l-4 border-black/20 text-white" style={{ background: HUES[g.id] }}><Icon size={22} /></span>
            <span><span className="block font-display text-lg leading-tight font-normal">{g.label}</span><span className="block text-[0.9375rem] leading-snug font-medium text-mute">{g.blurb}</span>{got > 0 && <span className="num text-sm text-primary">{got} of {total} endings found</span>}</span>
          </button>
        );
      })}
    </div>
  );
}

function Reader({ story, setStory, browse }: { story: Saved; setStory: (s: Saved) => void; browse: () => void }) {
  const [log, setLog] = useState(false);
  const [sequel, setSequel] = useState(false);
  const beat = story.beats[story.beats.length - 1];
  const options = choices(story);
  const hue = HUES[story.genre];
  const after = useRef<HTMLDivElement>(null);
  const cont = useRef<HTMLButtonElement>(null);

  const pick = (i: number) => {
    const next: Saved = choose(story, options[i].index);
    play('click');
    if (next.ending) {
      const friend = story.cast.A.first;
      next.reward = recordGame({ game: 'endless-story', label: story.title, won: true, score: story.chapter, xp: 45 + story.chapter * 10, seed: story.seed, skillKey: undefined, counters: { 'best-chapter': story.chapter }, seen: [`genre:${story.genre}`, `ending:${story.genre}:${next.ending.id}`, `friend:${friend}`], daily: isDailySeed(story.seed) });
      play('complete');
      void celebrate(next.ending.tone === 'bright' ? 'big' : 'small');
    }
    setStory(next);
    setTimeout(() => { after.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); cont.current?.focus({ preventScroll: true }); }, 120);
  };
  const go = () => { play('open'); setStory(advance(story)); toTop(); };
  useNumberKeys(options.length, pick, options.length > 0);

  const cast = (['A', 'B', 'X'] as RoleId[]).map((r) => story.cast[r]).filter((c) => JSON.stringify(story.beats).includes(c.first));
  const total = WORLDS.find((w) => w.genre === story.genre)!.endings;
  const got = progressStore.use().seen.filter((s) => s.startsWith(`ending:${story.genre}:`)).length;

  return (
    <GameShell game="endless-story" status={<button className="icon-btn" aria-label="The story so far" onClick={() => { play('open'); setLog(true); }}><ScrollText size={20} /></button>}>
      <div className="mb-4 rounded-3xl p-5 text-white" style={{ background: hue }}>
        <p className="font-semibold text-white/85">{label(story.genre)}{story.chapter > 1 ? `, chapter ${story.chapter}` : ''}</p>
        <h2 className="text-3xl">{story.title}</h2>
      </div>
      <ProgressBar className="mb-4 h-2" value={story.beats.length - (beat.choice ? 0 : 1)} max={BEATS.length} label="Chapter progress" />

      <AnimatePresence mode="wait">
        <motion.article key={story.beats.length} className="card p-5 sm:p-9" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}>
          {beat.echo && <div className="mb-5 flex gap-3 rounded-2xl bg-tint p-4"><Feather size={20} className="mt-1 shrink-0 text-primary" /><Prose text={beat.echo} /></div>}
          <Prose text={beat.text} className="text-[1.125rem] leading-[1.7] sm:text-xl sm:leading-[1.7]" />
          {options.length > 0 && (
            <div className="mt-7 space-y-3">
              <h3 className="text-xl">What do you do?</h3>
              {options.map((o, i) => <button key={o.index} className={cx('option flex items-start gap-3', o.earned && 'border-pink')} onClick={() => pick(i)}><kbd className="num mt-0.5 hidden size-6 shrink-0 place-items-center rounded-lg bg-tint2 font-sans text-sm [@media(pointer:fine)]:grid">{i + 1}</kbd><span><Prose text={o.label} />{o.earned && <span className="block text-sm font-semibold text-primary">Open to you because of an earlier choice</span>}</span></button>)}
            </div>
          )}
          {beat.choice && (
            <motion.div ref={after} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-7" aria-live="polite">
              <div className="mb-4 w-fit max-w-full rounded-2xl bg-tint2 px-4 py-2 font-semibold"><Prose text={beat.choice} /></div>
              {beat.result && <Prose text={beat.result} className="text-[1.125rem] leading-[1.7] sm:text-xl sm:leading-[1.7]" />}
              {!story.ending && <button ref={cont} className="btn mt-6 w-full text-lg" onClick={go}>Continue</button>}
            </motion.div>
          )}
        </motion.article>
      </AnimatePresence>

      {story.ending && (
        <motion.section className="card mt-5 p-5 text-center sm:p-9" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }}>
          <Moon className="mx-auto" size={30} style={{ color: hue }} fill="currentColor" />
          <p className="mt-2 font-semibold text-mute">{TONES[story.ending.tone]}. {got} of {Object.keys(total).length} found in {label(story.genre).toLowerCase()}.</p>
          <h2 className="mt-1 text-4xl">{story.ending.title}</h2>
          <Prose text={story.ending.text} className="mt-5 text-left text-[1.125rem] leading-[1.7] sm:text-xl" />
          {story.reward && <div className="mt-6 text-left"><RewardSummary reward={story.reward} score={story.chapter} scoreLabel="Chapters in this saga" /></div>}
          <div className="mt-6 rounded-3xl bg-tint p-5">
            <div className="flex items-center gap-4 text-left"><Portrait look={story.cast.A.look} mood="happy" className="size-20 shrink-0 rounded-2xl" /><p className="text-lg">The story never ends. {story.cast.A.first} would come with you into the next chapter.</p></div>
            {sequel ? <div className="mt-4 text-left"><p className="mb-3 font-bold">What kind of chapter?</p><GenreGrid onPick={(g) => { play('open'); toTop(); setStory(nextChapter(story, randomSeed(), g)); }} /></div>
              : <button className="btn mt-4 w-full text-lg" onClick={() => { play('open'); setSequel(true); }}>Begin chapter {story.chapter + 1}</button>}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><button className="btn btn-soft" onClick={browse}>A new story</button>{story.chapter === 1 && <ShareButton game="endless-story" seed={story.seed} difficulty={1} extra={`&mode=${story.genre}`} />}</div>
        </motion.section>
      )}

      {!story.ending && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-3" aria-label="People you’ve met">{cast.map((c) => <li key={c.role} className="flex items-center gap-2 text-[0.9375rem]"><Portrait look={c.look} className="size-10 rounded-xl" /><span className="leading-tight"><strong className="block">{c.first}</strong><span className="text-mute">{c.job}</span></span></li>)}</ul>
          <button className="min-h-11 font-semibold text-mute underline underline-offset-4" onClick={browse}>Other stories</button>
        </div>
      )}

      <Modal open={log} onClose={() => setLog(false)} title="The story so far" wide>
        <div className="space-y-5">
          {story.legacy && <p className="text-mute">Last chapter: “{story.legacy.endingTitle}”.</p>}
          {story.beats.filter((b) => b.choice).map((b, i) => <div key={i} className="space-y-3 border-b-2 border-line pb-5 last:border-0"><Prose text={b.text} /><div className="w-fit rounded-2xl bg-tint2 px-4 py-2 font-semibold"><Prose text={b.choice!} /></div>{b.result && <Prose text={b.result} />}</div>)}
          {!story.beats.some((b) => b.choice) && <p>Nothing yet. This is where it begins.</p>}
        </div>
      </Modal>
    </GameShell>
  );
}
