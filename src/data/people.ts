import type { Rng } from '@/engines/rng';

export type Pronoun = 'she' | 'he' | 'they';

/** Everything the <Portrait/> component needs to draw a face. */
export interface Look {
  skin: number;
  hair: number;
  hairStyle: number;
  outfit: number;
  extra: number;
  backdrop: number;
}

const FIRST: Record<Pronoun, string[]> = {
  she: ['Odette', 'Priya', 'Marguerite', 'Imani', 'Saoirse', 'Beatrix', 'Leila', 'Ingrid', 'Noor', 'Cordelia', 'Yuki', 'Rosalind', 'Amara', 'Freya', 'Lucia', 'Winifred', 'Zadie', 'Anneke', 'Mirela', 'Philippa', 'Thandi', 'Esme'],
  he: ['Jasper', 'Arjun', 'Bertrand', 'Kofi', 'Lorcan', 'Matteo', 'Edmund', 'Tomasz', 'Idris', 'Percival', 'Haruto', 'Felix', 'Nikolai', 'Barnaby', 'Rafael', 'Alistair', 'Samir', 'Otto', 'Desmond', 'Cyrus', 'Hugo', 'Lucian'],
  they: ['Wren', 'Marlowe', 'Indigo', 'Sasha', 'Quill', 'Rowan', 'Ellis', 'Ash', 'Linden', 'Remy', 'Sorrel', 'Kit'],
};

const LAST = ['Vane', 'Okonkwo', 'Ashdown', 'Marchetti', 'Pemberton', 'Rao', 'Thistlewood', 'Lindqvist', 'Carrow', 'Desrosiers', 'Finch', 'Haddad', 'Blackwood', 'Moreau', 'Tanaka', 'Quince', 'Abernathy', 'Novak', 'Sinclair', 'Bellweather', 'Osei', 'Larkspur', 'Whitlock', 'Castellan', 'Grimaldi', 'Penrose', 'Mbeki', 'Hollis', 'Sterling', 'Farrow', 'Kapoor', 'Wexley', 'Duval', 'Rooke', 'Santoro', 'Merriweather'];

export interface Person {
  first: string;
  last: string;
  name: string;
  pronoun: Pronoun;
  look: Look;
}

export function makeLook(rng: Rng): Look {
  return {
    skin: rng.int(0, 5),
    hair: rng.int(0, 7),
    hairStyle: rng.int(0, 6),
    outfit: rng.int(0, 7),
    extra: rng.int(0, 5),
    backdrop: rng.int(0, 5),
  };
}

/** A cast with no shared first names, surnames or first initials (easier to keep straight). */
export function makePeople(rng: Rng, n: number): Person[] {
  const lasts = rng.shuffle(LAST);
  const out: Person[] = [];
  const initials = new Set<string>();
  while (out.length < n) {
    const pronoun = rng.weighted<Pronoun>(['she', 'he', 'they'], (p) => (p === 'they' ? 1 : 4));
    const first = rng.pick(FIRST[pronoun]);
    if (initials.has(first[0])) continue;
    initials.add(first[0]);
    const last = lasts[out.length];
    out.push({ first, last, name: `${first} ${last}`, pronoun, look: makeLook(rng) });
  }
  return out;
}

export const subj = (p: Pronoun) => p;
export const obj = (p: Pronoun) => ({ she: 'her', he: 'him', they: 'them' })[p];
export const poss = (p: Pronoun) => ({ she: 'her', he: 'his', they: 'their' })[p];
/** verb(p, 'was', 'were') → agrees with singular they. */
export const verb = (p: Pronoun, singular: string, plural: string) => (p === 'they' ? plural : singular);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
