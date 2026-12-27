import type { Emblem, PropKind } from '@/data/escape/environments';

/** What a clue looks like. Views hold only what the player can see. */
export type ClueView =
  | { type: 'text'; lines: string[]; mirrored?: boolean; big?: boolean }
  | { type: 'tally'; rows: { rune: string; count: number }[] }
  | { type: 'runes'; runes: string[] }
  | { type: 'legend'; rows: { rune: string; value: string }[] }
  | { type: 'inks'; items: { ink: string; digit: number }[] }
  | { type: 'stripes'; inks: string[] }
  | { type: 'clock'; hour: number; minute: number }
  | { type: 'spines'; numerals: string[] }
  | { type: 'letters'; cells: string[] }
  | { type: 'mask'; holes: boolean[] }
  | { type: 'route'; steps: string }
  | { type: 'morse'; groups: string[] }
  | { type: 'morsechart' }
  | { type: 'dots'; tiles: { letter: string; dots: number }[] }
  | { type: 'plaques'; rows: { name: string; year: number }[] };

export type CipherKind = 'tally' | 'inks' | 'runes' | 'clock' | 'sums' | 'numerals' | 'plaques' | 'caesar' | 'acrostic' | 'runeword' | 'morse' | 'dots' | 'mask' | 'mirror' | 'route';
export type LockInput = 'digits' | 'letters' | 'arrows';

export interface Clue {
  id: string;
  title: string;
  caption: string;
  view: ClueView;
  puzzleId: string;
  emblem: Emblem;
}
export interface Item { id: string; name: string; icon: string; text: string }
export interface Recipe { parts: [string, string]; makes: string; text: string; /** Mended notes turn into a clue. */ clueId?: string }

export type Lock =
  | { type: 'code'; input: LockInput; answer: string; puzzleId: string; cipher: CipherKind; clueIds: string[]; emblem: Emblem; text: string }
  | { type: 'item'; itemId: string; obstacle: string; action: string };

export interface RoomObject {
  id: string;
  prop: PropKind | 'door';
  name: string;
  text: string;
  lock?: Lock;
  /** Found when the object is searched (or once it's unlocked). */
  items: string[];
  clues: string[];
}
export interface Room { id: string; name: string; text: string; objects: RoomObject[]; door: RoomObject }
export interface EscapeGame {
  envId: string;
  title: string;
  intro: string;
  finale: string;
  palette: [string, string, string, string];
  rooms: Room[];
  items: Record<string, Item>;
  clues: Record<string, Clue>;
  recipes: Recipe[];
}

export interface EscapeState {
  room: number; // furthest unlocked
  viewing: number;
  searched: string[];
  opened: string[];
  inventory: string[];
  clues: string[];
  escaped: boolean;
}
