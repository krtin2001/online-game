const LOOKS: Record<string, { body: string; inner: string; bg: string }> = {
  cat: { body: '#f3a95f', inner: '#ffd9ae', bg: '#ffe3ec' },
  bunny: { body: '#fff8f1', inner: '#ffc1d3', bg: '#d9ccff' },
  bear: { body: '#a9705a', inner: '#e3b595', bg: '#fff0cf' },
  fox: { body: '#ee7f55', inner: '#fff4ea', bg: '#d6f0ea' },
  ghost: { body: '#fdfbff', inner: '#e6dcff', bg: '#c3adf7' },
  dragon: { body: '#8a62da', inner: '#ffd98a', bg: '#ffd6e2' },
};

/** The player's avatar. */
export function Mascot({ id, className }: { id: string; className?: string }) {
  const c = LOOKS[id] ?? LOOKS.cat;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" fill={c.bg} />
      {(id === 'cat' || id === 'fox') && <><path d="M22 46 24 14l26 18zM78 46 76 14 50 32z" fill={c.body} strokeLinejoin="round" stroke={c.body} strokeWidth="4" /><path d="m30 32 1-9 9 7zM70 32l-1-9-9 7z" fill={c.inner} /></>}
      {id === 'bunny' && <><g fill={c.body}><ellipse cx="36" cy="24" rx="9" ry="20" /><ellipse cx="64" cy="24" rx="9" ry="20" /></g><g fill={c.inner}><ellipse cx="36" cy="25" rx="4" ry="14" /><ellipse cx="64" cy="25" rx="4" ry="14" /></g></>}
      {id === 'bear' && <><g fill={c.body}><circle cx="26" cy="32" r="13" /><circle cx="74" cy="32" r="13" /></g><g fill={c.inner}><circle cx="26" cy="32" r="6" /><circle cx="74" cy="32" r="6" /></g></>}
      {id === 'dragon' && <><path d="M30 34 24 10l18 14zM70 34l6-24-18 14z" fill={c.inner} /><path d="m50 12 8 18H42z" fill="#f58bb0" /></>}
      {id === 'ghost' ? <path d="M18 56a32 34 0 0 1 64 0v40l-11-8-10 8-11-8-11 8-10-8-11 8z" fill={c.body} /> : <ellipse cx="50" cy="58" rx="33" ry="30" fill={c.body} />}
      {id === 'fox' && <path d="M18 60c10 0 20 6 32 22 12-16 22-22 32-22-2 18-16 28-32 28S20 78 18 60z" fill={c.inner} />}
      {id === 'bear' && <ellipse cx="50" cy="69" rx="14" ry="11" fill={c.inner} />}
      {id === 'dragon' && <ellipse cx="50" cy="72" rx="17" ry="11" fill="#a585ea" />}
      <g fill="#35204d"><circle cx="38" cy="56" r="4" /><circle cx="62" cy="56" r="4" /></g><g fill="#fff"><circle cx="39.5" cy="54.5" r="1.4" /><circle cx="63.5" cy="54.5" r="1.4" /></g>
      <g fill="#f0608f" opacity="0.4"><circle cx="29" cy="65" r="5" /><circle cx="71" cy="65" r="5" /></g>
      {id === 'dragon' ? <g fill="#35204d"><circle cx="45" cy="70" r="2" /><circle cx="55" cy="70" r="2" /></g> : id !== 'ghost' && <path d="M46 64h8l-4 5z" fill="#35204d" strokeLinejoin="round" stroke="#35204d" strokeWidth="1.5" />}
      <path d={id === 'dragon' ? 'M44 77c4 3 8 3 12 0' : 'M43 72c3 3 6 2 7-1 1 3 4 4 7 1'} fill="none" stroke="#35204d" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
