/** Purely cosmetic rewards. Each unlocks at a player level. */
export interface Cosmetic { id: string; name: string; level: number }

export const THEMES: (Cosmetic & { swatch: [string, string, string] })[] = [
  { id: 'blush', name: 'Blush', level: 1, swatch: ['#ffe3ec', '#f58bb0', '#7a4fd0'] },
  { id: 'lavender', name: 'Lavender', level: 2, swatch: ['#eee6ff', '#b79af5', '#6a45c4'] },
  { id: 'vanilla', name: 'Vanilla', level: 4, swatch: ['#fff3dc', '#f6c778', '#b4516f'] },
  { id: 'dusk', name: 'Dusk', level: 6, swatch: ['#2a1c40', '#f58bb0', '#c3adf7'] },
];

export const AVATARS: Cosmetic[] = [
  { id: 'cat', name: 'Biscuit', level: 1 },
  { id: 'bunny', name: 'Clover', level: 1 },
  { id: 'bear', name: 'Truffle', level: 3 },
  { id: 'fox', name: 'Marmalade', level: 5 },
  { id: 'ghost', name: 'Boo', level: 7 },
  { id: 'dragon', name: 'Ember', level: 10 },
];

export const CONFETTI: (Cosmetic & { shape: string })[] = [
  { id: 'classic', name: 'Paper', level: 1, shape: '' },
  { id: 'hearts', name: 'Hearts', level: 3, shape: 'M0 3C0-1 5-3 7 1 9-3 14-1 14 3c0 4-7 9-7 9S0 7 0 3z' },
  { id: 'stars', name: 'Stars', level: 5, shape: 'M7 0l2 5 5 .4-4 3.4L11.400 14 7 11l-4.400 3L4 8.800 0 5.400 5 5z' },
];
