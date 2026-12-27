import { CHARACTERS, COLOURS, HATS, type Profile } from '../characters';

/** A flat portrait, for lists where a 3D view would be too much. */
export function Face({ profile, className }: { profile: Profile; className?: string }) {
  const { body, light } = COLOURS[profile.colour], { form } = CHARACTERS[profile.char], hat = HATS[profile.hat].id;
  const eye = (x: number, y: number, r = 9) => <g key={x}><circle cx={x} cy={y} r={r} fill="#fff" /><circle cx={x} cy={y + 1} r={r * 0.55} fill="#35204d" /><circle cx={x + r * 0.2} cy={y - r * 0.2} r={r * 0.18} fill="#fff" /></g>;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" fill="#c9f4f0" /><path d="M0 84q12-7 25 0t25 0 25 0 25 0v16H0z" fill="#35d0d0" />
      {form === 'bear' && <g fill={body}><circle cx="25" cy="29" r="12" /><circle cx="75" cy="29" r="12" /><g fill={light}><circle cx="25" cy="30" r="6" /><circle cx="75" cy="30" r="6" /></g></g>}
      {form === 'gronk' && <path d="M27 30 20 8l18 14zM73 30l7-22-18 14z" fill="#ffe9b8" />}
      {form === 'frog' && <g fill={body}><circle cx="32" cy="28" r="14" /><circle cx="68" cy="28" r="14" /></g>}
      {(form === 'duck' || form === 'chick') && <path d="M44 24q-6-14 4-15 1 6 3 9 4-9 10-5-2 7-8 12z" fill={body} />}
      {form === 'blob' && <><path d="M50 24V10" stroke={body} strokeWidth="4" /><circle cx="50" cy="9" r="6" fill="#ffd24d" /></>}
      {form === 'monster' && <path d="m32 24 6-14 8 12 6-15 6 15 9-11 3 14z" fill="#ffb23e" />}
      <path d="M50 20c24 0 34 18 34 42 0 22-12 30-34 30S16 84 16 62c0-24 10-42 34-42z" fill={body} />
      <ellipse cx="50" cy="74" rx="21" ry="17" fill={light} />
      {form === 'penguin' && <g fill={light}><circle cx="38" cy="45" r="15" /><circle cx="62" cy="45" r="15" /></g>}
      {form === 'gronk' ? eye(50, 45, 15) : form === 'frog' ? [eye(32, 28), eye(68, 28)] : [eye(37, 45, 10), eye(63, 45, 10)]}
      {form === 'duck' && <ellipse cx="50" cy="61" rx="17" ry="6.500" fill="#ff7a2e" />}
      {(form === 'chick' || form === 'penguin') && <path d="M43 57h14l-7 9z" fill="#ff8a3d" stroke="#ff8a3d" strokeWidth="2" strokeLinejoin="round" />}
      {form === 'bear' && <><ellipse cx="50" cy="61" rx="12" ry="9" fill={light} /><ellipse cx="50" cy="57" rx="5" ry="3.500" fill="#35204d" /></>}
      {(form === 'blob' || form === 'frog') && <path d="M38 57q12 11 24 0" fill="none" stroke="#35204d" strokeWidth="3.500" strokeLinecap="round" />}
      {form === 'gronk' && <><path d="M38 66q12 6 24 0" fill="none" stroke="#35204d" strokeWidth="3.500" strokeLinecap="round" /><path d="m42 68 3 7 3-6zM52 69l3 6 3-7z" fill="#fff" /></>}
      {form === 'monster' && <><rect x="33" y="58" width="34" height="11" rx="4" fill="#35204d" /><path d="m35 58 4 6 4-6zM46 58l4 6 4-6zM57 58l4 6 4-6z" fill="#fff" /></>}
      {hat === 'party' && <><path d="M50 -2 62 25H38z" fill="#ff5f9e" /><circle cx="50" cy="3" r="4" fill="#ffd24d" /></>}
      {hat === 'shades' && <path d="M23 38h54v4c0 10-6 13-13 13s-11-5-12-11h-4c-1 6-5 11-12 11s-13-3-13-13z" fill="#241435" />}
      {hat === 'bow' && <><path d="M50 23 32 13v20zM50 23l18-10v20z" fill="#ff3d7f" /><circle cx="50" cy="23" r="5" fill="#ffd24d" /></>}
      {hat === 'snorkel' && <><rect x="21" y="32" width="58" height="26" rx="12" fill="none" stroke="#3ec6b8" strokeWidth="5" /><path d="M85 60V14" stroke="#ffd24d" strokeWidth="5" strokeLinecap="round" /></>}
      {hat === 'flower' && <g fill="#fff"><circle cx="70" cy="18" r="5" /><circle cx="79" cy="25" r="5" /><circle cx="75" cy="35" r="5" /><circle cx="64" cy="35" r="5" /><circle cx="61" cy="25" r="5" /><circle cx="70" cy="27" r="5" fill="#ffd24d" /></g>}
    </svg>
  );
}
