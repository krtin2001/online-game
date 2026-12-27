import type { Look } from '@/data/people';

const SKIN = ['#fbdcc8', '#f1c19f', '#d99f76', '#b97a52', '#8d5638', '#6a3f2b'];
const HAIR = ['#35204d', '#6b3f2a', '#b5653a', '#e3b45e', '#8a8398', '#d9487d', '#1f1726', '#f3ede6'];
const OUTFIT = ['#7a4fd0', '#f0608f', '#3e8f8a', '#f3a95f', '#4c6fc4', '#8d3f5f', '#5d7a4a', '#35204d'];
const BACK = ['#ffd6e2', '#e6dcff', '#fff0cf', '#d6f0ea', '#ffe1d6', '#d9e6ff'];

/** A generated face. Same look, same person, everywhere they appear. */
export function Portrait({ look, className, mood = 'calm' }: { look: Look; className?: string; mood?: 'calm' | 'worried' | 'happy' }) {
  const skin = SKIN[look.skin], hair = HAIR[look.hair], fit = OUTFIT[look.outfit], s = look.hairStyle;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" fill={BACK[look.backdrop]} />
      {s === 0 && <path d="M22 50c-4-34 60-34 56 0l4 36H18z" fill={hair} />}
      {s === 1 && <circle cx="50" cy="17" r="13" fill={hair} />}
      {s === 5 && <g fill={hair}><circle cx="21" cy="42" r="13" /><circle cx="79" cy="42" r="13" /></g>}
      {s === 6 && <path d="M24 46c0-30 52-30 52 0v22c0 8-52 8-52 0z" fill={hair} />}
      <path d="M12 104c0-24 16-32 38-32s38 8 38 32z" fill={fit} />
      <path d="M41 62h18v13a9 9 0 0 1-18 0z" fill={skin} /><path d="M41 67c6 5 12 5 18 0v4a9 9 0 0 1-18 0z" fill="#35204d" opacity="0.14" />
      {look.extra === 1 && <path d="m50 82-11-6v14zM50 82l11-6v14z" fill="#ffd98a" />}
      {look.extra === 2 && <path d="M34 76c8 10 24 10 32 0" fill="none" stroke="#fff8f1" strokeWidth="4" strokeDasharray="1 6" strokeLinecap="round" />}
      <circle cx="28" cy="50" r="5" fill={skin} /><circle cx="72" cy="50" r="5" fill={skin} /><ellipse cx="50" cy="47" rx="22" ry="24" fill={skin} />
      {s === 0 && <path d="M28 46c0-26 44-26 44 0-8-12-14-16-24-15-8 0-14 5-20 15z" fill={hair} />}
      {s === 1 && <path d="M28 44c0-28 44-28 44 0-10-10-34-10-44 0z" fill={hair} />}
      {s === 2 && <path d="M27 46c-3-30 49-34 46-2-4-8-8-11-14-12-10 6-24 4-32 14z" fill={hair} />}
      {s === 3 && <path d="M28 41c4-22 40-22 44 0-6-7-10-9-22-9s-16 2-22 9z" fill={hair} />}
      {s === 4 && <g fill={hair}><circle cx="34" cy="28" r="10" /><circle cx="50" cy="22" r="12" /><circle cx="66" cy="28" r="10" /><circle cx="28" cy="38" r="6" /><circle cx="72" cy="38" r="6" /></g>}
      {s === 5 && <path d="M28 44c0-28 44-28 44 0-6-9-16-10-22-13-6 3-16 4-22 13z" fill={hair} />}
      {s === 6 && <path d="M27 48c-1-32 47-32 46 0l-5-12H32z" fill={hair} />}
      <g fill="#35204d"><ellipse cx="41" cy="50" rx="2.6" ry="3.4" /><ellipse cx="59" cy="50" rx="2.6" ry="3.4" /></g>
      <path d={mood === 'worried' ? 'm36 44 8-3M64 44l-8-3' : 'M36 42c3-2 6-2 8 0M56 42c3-2 6-2 8 0'} stroke={look.hair === 7 ? '#8a8398' : hair} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <g fill="#f0608f" opacity="0.32"><circle cx="35" cy="57" r="4" /><circle cx="65" cy="57" r="4" /></g>
      <path d={mood === 'worried' ? 'M44 63c4-4 8-4 12 0' : mood === 'happy' ? 'M42 59c4 7 12 7 16 0z' : 'M44 60c4 3.5 8 3.5 12 0'} stroke="#35204d" strokeWidth="2.4" strokeLinecap="round" fill={mood === 'happy' ? '#fff8f1' : 'none'} />
      {look.extra === 3 && <g fill="none" stroke="#35204d" strokeWidth="2.2"><circle cx="41" cy="50" r="7" /><circle cx="59" cy="50" r="7" /><path d="M48 50h4" /></g>}
      {look.extra === 4 && <path d="M40 58c4-3 8-2 10 0 2-2 6-3 10 0-3 4-8 3-10 1-2 2-7 3-10-1z" fill={hair} />}
      {look.extra === 5 && <><path d="M24 33c6-24 46-24 52 0z" fill={fit} /><ellipse cx="50" cy="33" rx="33" ry="5" fill={fit} /><path d="M27 29c14 5 32 5 46 0" stroke="#ffd98a" strokeWidth="3" fill="none" /></>}
    </svg>
  );
}
