import type { Look, Pronoun } from '@/data/people';

export type GenreId = 'mystery' | 'romance' | 'fantasy' | 'adventure' | 'comedy' | 'thriller' | 'scifi' | 'suspense';
export type StatId = 'nerve' | 'wit' | 'heart';
/** A = ally, B = rival or obstacle, X = wildcard. */
export type RoleId = 'A' | 'B' | 'X';

export interface Character {
  role: RoleId;
  first: string;
  last: string;
  name: string;
  pronoun: Pronoun;
  look: Look;
  job: string;
  quirk: string;
}

export interface StoryBeat {
  sceneId: string;
  text: string;
  /** A line recalling an earlier decision. */
  echo?: string;
  choice?: string;
  choiceIndex?: number;
  result?: string;
}

/** Fully serialisable: this is exactly what gets saved. */
export interface StoryState {
  seed: string;
  genre: GenreId;
  title: string;
  truth: string;
  cast: Record<RoleId, Character>;
  flags: string[];
  stats: Record<StatId, number>;
  trust: Record<RoleId, number>;
  beats: StoryBeat[];
  /** Decisions already brought back up, so each is echoed once. */
  echoed: string[];
  /** Set once the last choice has been made. */
  ending?: { id: string; title: string; tone: Tone; text: string };
  chapter: number;
  /** What the previous chapter left behind. */
  legacy?: { endingTitle: string; friend: Character; tone: Tone };
}

export type Tone = 'bright' | 'bittersweet' | 'strange' | 'dark';

/** What scene text can see. Only state the player created or was dealt. */
export interface Ctx {
  A: Voice;
  B: Voice;
  X: Voice;
  truth: string;
  has: (flag: string) => boolean;
  stat: (s: StatId) => number;
  trust: (r: RoleId) => number;
}
export interface Voice extends Character {
  sub: string;
  obj: string;
  pos: string;
  Sub: string;
  /** v('smiles', 'smile') agrees with the pronoun. */
  v: (singular: string, plural: string) => string;
}

type Text = string | ((c: Ctx) => string);

export interface Effect {
  set?: string[];
  nerve?: number;
  wit?: number;
  heart?: number;
  A?: number;
  B?: number;
  X?: number;
  /** Only on final choices. */
  end?: string | ((c: Ctx) => string);
}
export type Choice = [label: Text, result: Text, effect: Effect, when?: (c: Ctx) => boolean];

export interface Scene {
  id: string;
  when?: (c: Ctx) => boolean;
  /** Higher = more likely now. Lets earlier choices pull particular scenes in. */
  pull?: (c: Ctx) => number;
  text: Text;
  choices: Choice[];
}

export interface World {
  genre: GenreId;
  titles: string[];
  cast: Record<RoleId, { jobs: string[]; quirks: string[] }>;
  truths: string[];
  openings: Scene[];
  events: Scene[];
  /** Keyed by truth. */
  twists: Record<string, Scene>;
  crises: Record<string, Scene>;
  endings: Record<string, { title: string; tone: Tone; text: Text }>;
}
