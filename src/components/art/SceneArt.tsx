import type { ReactNode } from 'react';
import type { GameId } from '@/types';

/** The six rooms of the house. Each is drawn on the same 320×220 stage. */
const SCENES: Record<GameId, ReactNode> = {
  'mystery-room': (
    <>
      <rect width="320" height="220" fill="#6757ab" />
      <g stroke="#7867bd" strokeWidth="10">{[20, 60, 100, 140, 180, 220, 260, 300].map((x) => <path key={x} d={`M${x} 0v150`} />)}</g>
      <rect y="150" width="320" height="70" fill="#4a3a80" /><rect y="146" width="320" height="8" fill="#8f7fd1" />
      {/* window and moon */}
      <rect x="26" y="22" width="74" height="96" rx="37" fill="#2b2050" stroke="#ffd98a" strokeWidth="6" />
      <circle cx="68" cy="56" r="17" fill="#ffeebf" /><circle cx="60" cy="50" r="15" fill="#2b2050" />
      <path d="M63 24v92M28 78h70" stroke="#ffd98a" strokeWidth="4" />
      {/* evidence board */}
      <rect x="126" y="20" width="168" height="96" rx="8" fill="#e9b98d" stroke="#8a5a45" strokeWidth="6" />
      <path d="M154 48 208 40 262 58 214 90 160 88z" fill="none" stroke="#e0486f" strokeWidth="3" />
      {([[140, 34, '#fff8f1', -5], [194, 28, '#ffd6e2', 4], [246, 44, '#fff8f1', 6], [198, 76, '#d9ccff', -4], [146, 74, '#fff0c9', 5]] as const).map(([x, y, f, r]) => (
        <g key={`${x}-${y}`} transform={`rotate(${r} ${x + 14} ${y + 14})`}>
          <rect x={x} y={y} width="30" height="30" rx="3" fill={f} /><circle cx={x + 15} cy={y + 12} r="6" fill="#7a4fd0" />
          <path d={`M${x + 5} ${y + 27}a10 8 0 0 1 20 0z`} fill="#7a4fd0" /><circle cx={x + 15} cy={y} r="3" fill="#e0486f" />
        </g>
      ))}
      {/* desk, lamp, magnifier */}
      <ellipse cx="82" cy="166" rx="78" ry="20" fill="#ffd98a" opacity="0.28" />
      <rect y="166" width="320" height="14" rx="4" fill="#c27f62" /><rect x="14" y="180" width="292" height="40" fill="#9c5f4b" />
      <path d="M56 166h34M73 166v-28" stroke="#ffd98a" strokeWidth="6" strokeLinecap="round" /><path d="M44 142h58l-14-24H58z" fill="#f58bb0" />
      <rect x="126" y="157" width="70" height="8" rx="3" fill="#fff8f1" /><rect x="134" y="149" width="60" height="8" rx="3" fill="#d9ccff" />
      <path d="m250 158 26 14" stroke="#35204d" strokeWidth="9" strokeLinecap="round" /><circle cx="232" cy="144" r="21" fill="#cdeef5" fillOpacity="0.8" stroke="#ffd98a" strokeWidth="6" />
      <path d="M222 140a12 12 0 0 1 12-9" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
    </>
  ),
  'word-wizard': (
    <>
      <rect width="320" height="220" fill="#ffc1d3" /><circle cx="160" cy="118" r="106" fill="#ffd6e2" /><circle cx="160" cy="118" r="74" fill="#ffe8ef" />
      <rect y="178" width="320" height="42" fill="#e8709b" /><rect y="174" width="320" height="7" fill="#fff0f4" />
      <rect x="14" y="158" width="66" height="16" rx="4" fill="#7a4fd0" /><rect x="22" y="143" width="54" height="15" rx="4" fill="#ffd98a" /><rect x="18" y="129" width="50" height="14" rx="4" fill="#fff8f1" />
      {/* hat */}
      <path d="M160 38c12 18 28 80 46 114h-92c14-32 24-72 26-92 2-12 8-20 20-22z" fill="#7a4fd0" /><path d="M160 38c-12 2-18 10-20 22 6-8 16-10 26-6z" fill="#5832a6" />
      <path d="M121 134c26 10 52 10 78 0l7 18h-92z" fill="#ffd98a" /><ellipse cx="160" cy="160" rx="78" ry="16" fill="#5832a6" /><path d="M82 156c0-9 22-13 34-14 26 11 62 11 88 0 12 1 34 5 34 14 0 19-156 19-156 0z" fill="#8a62da" />
      <path d="m168 86 4 8 9 1-6 6 1 9-8-4-8 4 2-9-7-6 9-1z" fill="#ffd98a" /><circle cx="146" cy="116" r="4" fill="#ffd98a" /><circle cx="184" cy="122" r="3" fill="#ffd98a" />
      {([['W', 40, 36, -14, '#fff8f1'], ['O', 84, 80, 10, '#ffd98a'], ['R', 222, 26, 12, '#fff8f1'], ['D', 262, 76, -10, '#d9ccff'], ['S', 226, 112, 8, '#fff8f1']] as const).map(([l, x, y, r, f]) => (
        <g key={l} transform={`rotate(${r} ${x + 17} ${y + 17})`}>
          <rect x={x} y={y + 4} width="34" height="34" rx="8" fill="#d95b8a" /><rect x={x} y={y} width="34" height="34" rx="8" fill={f} />
          <text x={x + 17} y={y + 25} textAnchor="middle" fontFamily="Bagel Fat One, sans-serif" fontSize="23" fill="#35204d">{l}</text>
        </g>
      ))}
      <g fill="#fff">{[[24, 100], [120, 30], [206, 74], [298, 40], [290, 140]].map(([x, y]) => <path key={x} d={`M${x} ${y - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z`} />)}</g>
    </>
  ),
  'pattern-breaker': (
    <>
      <rect width="320" height="220" fill="#ffe9c2" />
      <g fill="#ffdd9f">{Array.from({ length: 28 }, (_, i) => <circle key={i} cx={(i % 7) * 48 + 16} cy={Math.floor(i / 7) * 44 + 18} r="6" />)}</g>
      <rect y="176" width="320" height="44" fill="#f3a95f" /><rect y="172" width="320" height="7" fill="#fff5e0" />
      <rect x="100" y="16" width="120" height="120" rx="14" fill="#7a4fd0" /><rect x="108" y="24" width="104" height="104" rx="9" fill="#fff8f1" />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 126 + (i % 3) * 34, y = 42 + Math.floor(i / 3) * 34, c = ['#f58bb0', '#8a62da', '#f3a95f'][(i + Math.floor(i / 3)) % 3];
        if (i === 8) return <text key={i} x={x} y={y + 9} textAnchor="middle" fontFamily="Bagel Fat One, sans-serif" fontSize="26" fill="#35204d">?</text>;
        if (i % 3 === 0) return <circle key={i} cx={x} cy={y} r="11" fill={c} />;
        if (i % 3 === 1) return <rect key={i} x={x - 10} y={y - 10} width="20" height="20" rx="5" fill={c} />;
        return <path key={i} d={`M${x} ${y - 9}l10 18h-20z`} fill={c} strokeLinejoin="round" stroke={c} strokeWidth="4" />;
      })}
      <rect x="18" y="134" width="40" height="40" rx="8" fill="#f58bb0" /><circle cx="38" cy="154" r="10" fill="#fff8f1" />
      <rect x="60" y="134" width="40" height="40" rx="8" fill="#b79af5" /><rect x="71" y="145" width="18" height="18" rx="4" fill="#fff8f1" />
      <rect x="38" y="93" width="40" height="40" rx="8" fill="#fff8f1" /><path d="m58 103 10 19H48z" fill="#7a4fd0" stroke="#7a4fd0" strokeWidth="3" strokeLinejoin="round" />
      <path d="M236 174v-52a26 26 0 0 1 52 0v52h-15v-50a11 11 0 0 0-22 0v50z" fill="#f58bb0" /><circle cx="262" cy="79" r="17" fill="#8a62da" /><path d="M130 171h50l-25-26z" fill="#8a62da" stroke="#8a62da" strokeWidth="6" strokeLinejoin="round" />
    </>
  ),
  'escape-room': (
    <>
      <rect width="320" height="220" fill="#b777c4" />
      <g fill="#c78ad2">{Array.from({ length: 21 }, (_, i) => <rect key={i} x={(i % 7) * 58 - (Math.floor(i / 7) % 2) * 28} y={Math.floor(i / 7) * 52 + 8} width="50" height="20" rx="5" />)}</g>
      <rect y="172" width="320" height="48" fill="#7b3f94" /><rect y="168" width="320" height="7" fill="#eebfe6" />
      <path d="M104 172V84a56 56 0 0 1 112 0v88z" fill="#5c2c73" /><path d="M114 172V84a46 46 0 0 1 92 0v88z" fill="#ffe9a8" />
      <path d="M114 172V84a46 46 0 0 1 66-41v129z" fill="#8a4f3f" /><path d="M130 172V60M148 172V46M165 172V42" stroke="#743d31" strokeWidth="3" /><path d="M114 88h66M114 140h66" stroke="#ffd98a" strokeWidth="6" />
      <circle cx="166" cy="114" r="10" fill="#ffd98a" /><circle cx="166" cy="112" r="3.5" fill="#35204d" /><path d="m166 113 3 8h-6z" fill="#35204d" />
      <path d="M180 172h26l54 48h-90z" fill="#ffe9a8" opacity="0.6" />
      <path d="M262 26v14" stroke="#5c2c73" strokeWidth="5" strokeLinecap="round" />
      <g transform="rotate(14 262 56)" fill="none" stroke="#ffd98a" strokeWidth="7" strokeLinecap="round"><circle cx="262" cy="56" r="14" /><path d="M262 70v40M262 94h13M262 108h10" /></g>
      <path d="M20 140a22 22 0 0 1 22-22h24a22 22 0 0 1 22 22z" fill="#e58a6b" /><rect x="18" y="138" width="72" height="36" rx="5" fill="#c4694f" /><rect x="46" y="130" width="16" height="18" rx="4" fill="#ffd98a" />
      <circle cx="260" cy="134" r="24" fill="#ffd98a" opacity="0.28" /><rect x="252" y="146" width="16" height="28" rx="4" fill="#fff8f1" /><path d="M260 122c9 9 7 20 0 20s-9-11 0-20z" fill="#ffc45e" /><ellipse cx="260" cy="175" rx="17" ry="4" fill="#ffd98a" />
    </>
  ),
  'endless-story': (
    <>
      <rect width="320" height="220" fill="#ffcdbf" /><circle cx="160" cy="112" r="94" fill="#ffddd2" /><circle cx="160" cy="112" r="64" fill="#ffeee6" /><circle cx="216" cy="46" r="17" fill="#ffd98a" />
      <path d="M70 152c16-44 34-62 48-62s22 24 34 30c12-34 30-56 44-56s36 40 52 88z" fill="#c3adf7" /><path d="M84 156c22-28 40-36 60-28s54-22 96 28z" fill="#8a62da" />
      <path d="M164 122V88h7v-9h6v9h9v-9h6v9h7v34z" fill="#fff8f1" /><path d="M175 124v-15a6 6 0 0 1 12 0v15z" fill="#7a4fd0" /><path d="M181 79V60l15 6-15 6" fill="#f0608f" stroke="#f0608f" strokeWidth="2" />
      <path d="M158 154c-6-14 24-14 22-30" fill="none" stroke="#ffeec2" strokeWidth="6" strokeLinecap="round" /><g fill="#ee8fa6"><path d="m108 146 12-28 12 28z" /><path d="m208 148 9-22 9 22z" /></g>
      <path d="M42 190c50-9 92-3 118 12 26-15 68-21 118-12v-12H42z" fill="#d9487d" />
      <path d="M160 196c-24-16-66-18-112-10v-44c46-8 88-6 112 10 24-16 66-18 112-10v44c-46-8-88-6-112 10z" fill="#fff8f1" /><path d="M160 152v44" stroke="#ecd9e8" strokeWidth="4" />
      <g stroke="#e3cfe4" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M64 156c24-2 48-1 78 6M64 170c24-2 48-1 78 6M256 156c-24-2-48-1-78 6M256 170c-24-2-48-1-78 6" /></g>
      <g fill="#fff">{[[70, 60], [112, 40], [262, 92], [46, 108], [150, 30]].map(([x, y]) => <path key={x} d={`M${x} ${y - 8}l2 6 6 2-6 2-2 6-2-6-6-2 6-2z`} />)}</g>
      <path d="M60 86q8-10 12 0 6-10 14-2-8 0-13 8-5-8-13-6zM248 122q8-10 12 0 6-10 14-2-8 0-13 8-5-8-13-6z" fill="#7a4fd0" />
    </>
  ),
  'raft-rumble': (
    <>
      <rect width="320" height="220" fill="#bfe9f7" /><circle cx="252" cy="40" r="22" fill="#fff0c0" />
      <path d="M0 40 34 26l28 18 22-8 26 40-8 40H0z" fill="#f29a7c" /><path d="M0 40 34 26l28 18-6 12-24-10L0 58z" fill="#9ddc92" /><path d="M0 78l60 6 36 14v16H0z" fill="#e9836f" />
      <path d="M320 52l-36-18-30 16-20-4-24 34 4 34h106z" fill="#f29a7c" /><path d="M320 52l-36-18-30 16 6 12 26-8 34 14z" fill="#9ddc92" /><path d="M320 88l-62 4-40 12v10h102z" fill="#e58fa3" />
      <path d="M0 108h320v112H0z" fill="#18b9c9" /><path d="M96 108h128l96 74v38H0v-38z" fill="#35d0d0" />
      <g stroke="#d6fffb" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M112 122h26M180 118h34M66 146h30M236 140h30M22 184h44M258 186h40M96 208h36M196 210h40" /></g>
      {/* rock and sweeping arm */}
      <path d="M34 150l12-26 20-8 18 16 6 18z" fill="#8d7bb8" /><path d="m46 124 20-8 12 10-16 4z" fill="#8fd39a" /><path d="M28 152h68" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M288 160v-40" stroke="#7a4fd0" strokeWidth="14" strokeLinecap="round" /><path d="M288 124l-66-14" stroke="#ff5f9e" strokeWidth="12" strokeLinecap="round" /><path d="M288 124l-66-14" stroke="#fff4ea" strokeWidth="12" strokeDasharray="12 14" /><circle cx="288" cy="114" r="11" fill="#ffd24d" />
      {/* raft and crew */}
      <ellipse cx="160" cy="192" rx="98" ry="20" fill="#0f95a8" opacity="0.5" /><ellipse cx="160" cy="180" rx="94" ry="29" fill="#e0457f" /><ellipse cx="160" cy="176" rx="82" ry="21" fill="none" stroke="#ff5f9e" strokeWidth="24" /><ellipse cx="160" cy="176" rx="82" ry="21" fill="none" stroke="#fff4ea" strokeWidth="24" pathLength="16" strokeDasharray="1 1" /><ellipse cx="160" cy="171" rx="74" ry="18" fill="#ffd24d" /><ellipse cx="160" cy="171" rx="46" ry="10" fill="#fff0c9" />
      {([[108, 128, '#5fce5a', '#e2f9c9'], [160, 116, '#ff9a3d', '#ffe0b5'], [212, 130, '#a06cf0', '#e6d6ff']] as const).map(([x, y, a, b], i) => (
        <g key={x} transform={`rotate(${[-9, 4, 12][i]} ${x} ${y + 40})`}>
          <ellipse cx={x} cy={y + 24} rx="22" ry="27" fill={a} /><ellipse cx={x} cy={y + 34} rx="13" ry="14" fill={b} />
          <path d={i === 1 ? `M${x - 20} ${y + 18}l-16-14M${x + 20} ${y + 18}l16-14` : `M${x - 20} ${y + 22}l-13 6M${x + 20} ${y + 22}l13-10`} stroke={a} strokeWidth="9" strokeLinecap="round" />
          <circle cx={x - 8} cy={y + 13} r="7" fill="#fff" /><circle cx={x + 8} cy={y + 13} r="7" fill="#fff" /><circle cx={x - 7} cy={y + 14} r="3.6" fill="#35204d" /><circle cx={x + 7} cy={y + 14} r="3.6" fill="#35204d" />
          {i === 1 ? <ellipse cx={x} cy={y + 24} rx="11" ry="4.5" fill="#ff6a1f" /> : <path d={`M${x - 7} ${y + 24}q7 8 14 0z`} fill="#35204d" />}
        </g>
      ))}
      <g fill="#cdee7a"><circle cx="248" cy="164" r="9" /><circle cx="262" cy="156" r="6" /><circle cx="262" cy="170" r="5" /></g>
      <g fill="#fff"><circle cx="62" cy="176" r="5" /><circle cx="54" cy="164" r="3.500" /><circle cx="70" cy="162" r="3" /><circle cx="258" cy="192" r="5" /></g>
    </>
  ),
};

/** `view` picks out part of the stage, for unusually shaped windows. */
export function SceneArt({ game, className, view = '0 0 320 220' }: { game: GameId; className?: string; view?: string }) {
  return <svg viewBox={view} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">{SCENES[game]}</svg>;
}
