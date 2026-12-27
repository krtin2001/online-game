import { storage } from '@/storage/adapter';

/** Eight originals, all built from simple shapes. `form` decides which parts they get. */
export const CHARACTERS = [
  { id: 'duck', name: 'Quackers', form: 'duck', colour: 0 },
  { id: 'blob', name: 'Blip', form: 'blob', colour: 1 },
  { id: 'frog', name: 'Hopkins', form: 'frog', colour: 2 },
  { id: 'gronk', name: 'Grimble', form: 'gronk', colour: 3 },
  { id: 'bear', name: 'Bramble', form: 'bear', colour: 4 },
  { id: 'chick', name: 'Pip', form: 'chick', colour: 5 },
  { id: 'monster', name: 'Gnash', form: 'monster', colour: 6 },
  { id: 'penguin', name: 'Flo', form: 'penguin', colour: 7 },
] as const;
export type Form = (typeof CHARACTERS)[number]['form'];

export const COLOURS = [
  { name: 'Orange', body: '#ff9a3d', light: '#ffe0b5' }, { name: 'Blue', body: '#4aa8ff', light: '#cfeaff' },
  { name: 'Green', body: '#5fce5a', light: '#e2f9c9' }, { name: 'Purple', body: '#a06cf0', light: '#e6d6ff' },
  { name: 'Brown', body: '#b0744f', light: '#f0d2ae' }, { name: 'Yellow', body: '#ffd23e', light: '#fff4c4' },
  { name: 'Red', body: '#f2545b', light: '#ffd0c4' }, { name: 'Pink', body: '#ff86b8', light: '#fff1f5' },
] as const;

export const HATS = [{ id: 'none', name: 'Nothing' }, { id: 'party', name: 'Party hat' }, { id: 'shades', name: 'Shades' }, { id: 'bow', name: 'Bow' }, { id: 'snorkel', name: 'Snorkel' }, { id: 'flower', name: 'Flower' }] as const;

/** Everything that decides how someone looks. Small numbers, so it's cheap to send. */
export interface Profile { name: string; char: number; colour: number; hat: number }

const FIRST = ['Soggy', 'Wobbly', 'Captain', 'Salty', 'Bouncy', 'Splashy', 'Dizzy', 'Sneaky'];
const LAST = ['Biscuit', 'Pickle', 'Noodle', 'Waffle', 'Turnip', 'Pudding', 'Crumpet', 'Nugget'];
const any = (n: number) => Math.floor(Math.random() * n);
const within = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);

/** Names and looks arrive from other people's browsers, so never trust their shape. */
export function cleanProfile(p: unknown): Profile {
  const o = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
  // eslint-disable-next-line no-control-regex
  const name = typeof o.name === 'string' ? o.name.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 14) : '';
  return { name: name || 'Mystery rafter', char: within(o.char, CHARACTERS.length), colour: within(o.colour, COLOURS.length), hat: within(o.hat, HATS.length) };
}

export function loadProfile(): Profile {
  const saved = storage.read<Profile | null>('raft:profile', null);
  if (saved) return cleanProfile(saved);
  const char = any(CHARACTERS.length);
  const made = { name: `${FIRST[any(FIRST.length)]} ${LAST[any(LAST.length)]}`.slice(0, 14).trim(), char, colour: CHARACTERS[char].colour, hat: 0 };
  storage.write('raft:profile', made);
  return made;
}
export const saveProfile = (p: Profile) => storage.write('raft:profile', p);

/** Crewmates who look like nobody already aboard. */
export function botProfiles(n: number, taken: Profile[]): Profile[] {
  const free = CHARACTERS.map((_, i) => i).filter((i) => !taken.some((t) => t.char === i));
  const colours = COLOURS.map((_, i) => i).filter((i) => !taken.some((t) => t.colour === i));
  return Array.from({ length: n }, (_, i) => {
    const char = free[i % free.length];
    const own = CHARACTERS[char].colour;
    const colour = colours.includes(own) ? own : colours[0] ?? own;
    colours.splice(colours.indexOf(colour), 1);
    return { name: CHARACTERS[char].name, char, colour, hat: (i * 2 + 1) % HATS.length };
  });
}
