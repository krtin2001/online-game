export type PuzzleKind = 'sequence' | 'missing' | 'shapes' | 'transform' | 'odd' | 'logic' | 'math' | 'visual';

export type ShapeName = 'circle' | 'square' | 'triangle' | 'diamond' | 'star' | 'hexagon' | 'heart' | 'arrow' | 'moon';

/** A drawable shape. */
export interface Figure {
  type: 'figure';
  shape: ShapeName;
  colour: number; // 0–3
  rotation: number; // degrees
  count: number; // 1–4
  filled: boolean;
}
/** A 3×3 pixel tile, read row by row. */
export interface Tile {
  type: 'tile';
  cells: number[]; // 0 = empty, 1–3 = colour
}
export type Glyph = Figure | Tile;

export type Visual =
  | { type: 'numbers'; items: (number | null)[] }
  | { type: 'glyphs'; items: (Glyph | null)[] }
  | { type: 'matrix'; cells: (Glyph | null)[] }
  | { type: 'grid'; rows: (number | null)[][] }
  | { type: 'pyramid'; rows: (number | null)[][] }
  | { type: 'equations'; lines: string[][] }
  | { type: 'analogy'; pairs: [Glyph, Glyph][]; from: Glyph }
  | { type: 'statements'; lines: string[] }
  | { type: 'none' };

export interface Option {
  id: string;
  label?: string;
  glyph?: Glyph;
}

export interface Puzzle {
  kind: PuzzleKind;
  /** Internal rule name, used for variety and tests. */
  rule: string;
  prompt: string;
  visual: Visual;
  /** Absent → the player types a number. */
  options?: Option[];
  /** Option id, or the number as text. */
  answer: string;
  explanation: string;
  hint: string;
  /** Re-derives every defensible answer from the visible puzzle. Must equal [answer]. */
  solutions: string[];
}
