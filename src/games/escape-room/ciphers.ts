import type { Rng } from '@/engines/rng';
import { ACROSTIC, INKS, MORSE, RUNES } from '@/data/escape/mechanics';
import type { CipherKind, ClueView, LockInput } from './types';

export interface Cipher {
  kind: CipherKind;
  input: LockInput;
  answer: string;
  /** One or more pieces. Each can be hidden in a different place. */
  pieces: { title: string; caption: string; view: ClueView }[];
}

const NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const shiftLetter = (ch: string, by: number) => String.fromCharCode(((ch.charCodeAt(0) - 97 + by + 26) % 26) + 97);
const digits = (rng: Rng, n: number, min = 1) => Array.from({ length: n }, () => rng.int(min, 9));

const NUMERIC: Record<string, (rng: Rng, d: number) => Cipher> = {
  tally(rng, d) {
    const n = d >= 7 ? 4 : 3;
    const runes = rng.sample(RUNES, n);
    const counts = runes.map(() => rng.int(1, 7));
    const order = rng.shuffle(runes);
    return { kind: 'tally', input: 'digits', answer: order.map((r) => counts[runes.indexOf(r)]).join(''), pieces: [
      { title: 'Scratched marks', caption: 'Somebody has been keeping count of something.', view: { type: 'tally', rows: runes.map((rune, i) => ({ rune, count: counts[i] })) } },
      { title: 'A line of signs', caption: 'Signs in a very deliberate order.', view: { type: 'runes', runes: order } } ] };
  },
  inks(rng, d) {
    const n = d >= 7 ? 4 : 3;
    const inks = rng.sample(INKS, n + 1);
    const ds = digits(rng, n + 1, 0);
    const order = rng.sample(inks, n);
    return { kind: 'inks', input: 'digits', answer: order.map((k) => ds[inks.indexOf(k)]).join(''), pieces: [
      { title: 'Coloured numbers', caption: 'Numbers in different inks. They can’t all matter.', view: { type: 'inks', items: rng.shuffle(inks.map((k, i) => ({ ink: k.id, digit: ds[i] }))) } },
      { title: 'A striped ribbon', caption: 'The stripes run from left to right.', view: { type: 'stripes', inks: order.map((k) => k.id) } } ] };
  },
  runes(rng, d) {
    const n = d >= 6 ? 4 : 3;
    const runes = rng.sample(RUNES, 6);
    const values = rng.sample([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 6);
    const msg = Array.from({ length: n }, () => rng.int(0, 5));
    return { kind: 'runes', input: 'digits', answer: msg.map((i) => values[i]).join(''), pieces: [
      { title: 'A table of signs', caption: 'Each sign has a number beside it.', view: { type: 'legend', rows: runes.map((rune, i) => ({ rune, value: String(values[i]) })) } },
      { title: 'A carved message', caption: 'Cut into the surface with something sharp.', view: { type: 'runes', runes: msg.map((i) => runes[i]) } } ] };
  },
  clock(rng) {
    const hour = rng.int(1, 12), minute = rng.int(2, 11) * 5;
    return { kind: 'clock', input: 'digits', answer: `${hour}${String(minute).padStart(2, '0')}`, pieces: [
      { title: 'A drawing of a clock', caption: '“It all began at this very minute.” Hours first, then minutes.', view: { type: 'clock', hour, minute } } ] };
  },
  sums(rng, d) {
    const ds = digits(rng, d >= 5 ? 4 : 3);
    const line = (x: number) => rng.pick([() => { const a = rng.int(0, x); return `${a} + ${x - a}`; }, () => { const a = rng.int(1, 9); return `${x + a} − ${a}`; }, () => { const a = rng.int(2, 6); return `${x * a} ÷ ${a}`; }])();
    return { kind: 'sums', input: 'digits', answer: ds.join(''), pieces: [{ title: 'Homework', caption: 'Someone’s sums, with the answers left blank.', view: { type: 'text', big: true, lines: ds.map((x) => `${line(x)} =`) } }] };
  },
  numerals(rng, d) {
    const ds = digits(rng, d >= 5 ? 4 : 3);
    return { kind: 'numerals', input: 'digits', answer: ds.join(''), pieces: [{ title: 'Numbered volumes', caption: 'A picture of books on a shelf, in a curious order.', view: { type: 'spines', numerals: ds.map((x) => NUMERALS[x]) } }] };
  },
  plaques(rng, d) {
    const n = d >= 7 ? 4 : 3;
    const names = rng.sample(['Agatha', 'Barnabas', 'Cornelius', 'Drusilla', 'Edith', 'Ferdinand', 'Griselda', 'Horatio'], n);
    const years = rng.shuffle([1702, 1730, 1766, 1794, 1821, 1858].slice(0, 6)).slice(0, n).map((y) => y + rng.int(0, 9));
    const rows = names.map((name, i) => ({ name, year: years[i] }));
    return { kind: 'plaques', input: 'digits', answer: [...rows].sort((a, b) => a.year - b.year).map((r) => r.year % 10).join(''), pieces: [
      { title: 'Brass plaques', caption: 'Names and dates, in no particular order.', view: { type: 'plaques', rows } },
      { title: 'A reminder', caption: 'In small, tidy handwriting.', view: { type: 'text', lines: ['Oldest first, always.', 'Only the last figure of each year matters.'] } } ] };
  },
};

const VERBAL: Record<string, (rng: Rng, word: string, d: number) => Cipher> = {
  caesar(rng, word, d) {
    const by = d <= 5 ? rng.int(1, 3) : rng.int(2, 6);
    return { kind: 'caesar', input: 'letters', answer: word, pieces: [
      { title: 'Nonsense on a card', caption: 'It’s not in any language you know.', view: { type: 'text', big: true, lines: [[...word].map((c) => shiftLetter(c, by)).join('').toUpperCase()] } },
      { title: 'A note about letters', caption: 'It’s underlined three times.', view: { type: 'text', lines: [`Every letter has walked ${by} ${by === 1 ? 'step' : 'steps'} forward in the alphabet.`, 'Walk it back.'] } } ] };
  },
  acrostic(rng, word) {
    const used: Record<string, number> = {};
    return { kind: 'acrostic', input: 'letters', answer: word, pieces: [
      { title: 'A strange poem', caption: 'It doesn’t rhyme. The first letters are oddly bold.', view: { type: 'text', lines: [...word].map((c) => ACROSTIC[c][(used[c] = (used[c] ?? rng.int(0, 1)) + 1) % 2]) } } ] };
  },
  runeword(rng, word, d) {
    const letters = [...new Set(word)];
    const extra = rng.sample([...'abcdefghilmnoprstuw'].filter((c) => !letters.includes(c)), d >= 6 ? 4 : 2);
    const runes = rng.sample(RUNES, letters.length + extra.length);
    const rows = rng.shuffle([...letters, ...extra].map((c, i) => ({ rune: runes[i], value: c.toUpperCase() })));
    const rune = (c: string) => rows.find((r) => r.value === c.toUpperCase())!.rune;
    return { kind: 'runeword', input: 'letters', answer: word, pieces: [
      { title: 'A cipher key', caption: 'Each sign stands for a letter.', view: { type: 'legend', rows } },
      { title: 'A coded message', caption: 'A single word, by the look of it.', view: { type: 'runes', runes: [...word].map(rune) } } ] };
  },
  morse(_rng, word) {
    return { kind: 'morse', input: 'letters', answer: word, pieces: [
      { title: 'Dots and dashes', caption: 'Tapped out in neat little groups.', view: { type: 'morse', groups: [...word].map((c) => MORSE[c]) } },
      { title: 'A signaller’s chart', caption: 'It’s well thumbed.', view: { type: 'morsechart' } } ] };
  },
  dots(rng, word) {
    return { kind: 'dots', input: 'letters', answer: word, pieces: [
      { title: 'Loose letter tiles', caption: 'Each has a different number of dots.', view: { type: 'dots', tiles: rng.shuffle([...word].map((letter, i) => ({ letter: letter.toUpperCase(), dots: i + 1 }))) } } ] };
  },
  mask(rng, word) {
    const spots = rng.sample(Array.from({ length: 16 }, (_, i) => i), word.length).sort((a, b) => a - b);
    const cells = Array.from({ length: 16 }, () => rng.pick([...'ABCDEFGHIKLMNOPRSTUVWY']));
    spots.forEach((p, i) => (cells[p] = word[i].toUpperCase()));
    return { kind: 'mask', input: 'letters', answer: word, pieces: [
      { title: 'A square of letters', caption: 'It’s gibberish, in four neat rows.', view: { type: 'letters', cells } },
      { title: 'A card with holes', caption: 'It’s the same size as a square of four by four.', view: { type: 'mask', holes: Array.from({ length: 16 }, (_, i) => spots.includes(i)) } } ] };
  },
  mirror(_rng, word) {
    return { kind: 'mirror', input: 'letters', answer: word, pieces: [
      { title: 'Backwards writing', caption: 'You’d need a mirror, or a flexible mind.', view: { type: 'text', big: true, mirrored: true, lines: ['the word is', word.toUpperCase()] } } ] };
  },
};

export function makeCipher(rng: Rng, d: number, words: string[], avoid: Set<CipherKind>): Cipher {
  const input = rng.weighted<LockInput>(['digits', 'letters', 'arrows'], (x) => ({ digits: 5, letters: 5, arrows: 1.5 })[x]);
  if (input === 'arrows' && !avoid.has('route')) {
    const steps: string[] = [];
    const opposite: Record<string, string> = { U: 'D', D: 'U', L: 'R', R: 'L' };
    const n = d <= 4 ? 4 : 5;
    while (steps.length < n) {
      const s = rng.pick(['U', 'D', 'L', 'R']);
      if (steps.length && opposite[s] === steps[steps.length - 1]) continue;
      steps.push(s);
    }
    return { kind: 'route', input, answer: steps.join(''), pieces: [{ title: 'A sketched route', caption: 'Start at the ring. Each line is one step.', view: { type: 'route', steps: steps.join('') } }] };
  }
  const table = input === 'letters' ? VERBAL : NUMERIC;
  // Two-piece ciphers are harder, so easy rooms lean on single notes.
  const single = ['clock', 'sums', 'numerals', 'acrostic', 'dots', 'mirror'];
  const all = Object.keys(table) as CipherKind[];
  const fresh = all.filter((k) => !avoid.has(k));
  const kind = rng.weighted(fresh.length ? fresh : all, (k) => (single.includes(k) ? Math.max(1, 6 - d / 2) : 1 + d / 2));
  return input === 'letters' ? VERBAL[kind](rng, rng.pick(words.filter((w) => w.length <= (d <= 4 ? 6 : 8))), d) : NUMERIC[kind](rng, d);
}

/** Work the answer out from the visible pieces only. Used to prove every lock is fair. */
export function decode(kind: CipherKind, views: ClueView[]): string {
  const get = <T extends ClueView['type']>(type: T) => views.find((v) => v.type === type) as Extract<ClueView, { type: T }>;
  switch (kind) {
    case 'tally': return get('runes').runes.map((r) => get('tally').rows.find((x) => x.rune === r)!.count).join('');
    case 'inks': return get('stripes').inks.map((k) => get('inks').items.find((x) => x.ink === k)!.digit).join('');
    case 'runes': case 'runeword': return get('runes').runes.map((r) => get('legend').rows.find((x) => x.rune === r)!.value).join('').toLowerCase();
    case 'clock': return `${get('clock').hour}${String(get('clock').minute).padStart(2, '0')}`;
    case 'sums': return get('text').lines.map((l) => { const [a, op, b] = l.split(' '); return op === '+' ? +a + +b : op === '−' ? +a - +b : +a / +b; }).join('');
    case 'numerals': return get('spines').numerals.map((x) => NUMERALS.indexOf(x)).join('');
    case 'plaques': return [...get('plaques').rows].sort((a, b) => a.year - b.year).map((r) => String(r.year).slice(-1)).join('');
    case 'caesar': {
      const texts = views.filter((v) => v.type === 'text');
      const by = Number(/walked (\d+)/.exec(texts.map((t) => t.lines.join(' ')).join(' '))![1]);
      return [...texts.find((t) => t.big)!.lines[0].toLowerCase()].map((c) => shiftLetter(c, -by)).join('');
    }
    case 'acrostic': return get('text').lines.map((l) => l[0]).join('').toLowerCase();
    case 'morse': return get('morse').groups.map((g) => Object.keys(MORSE).find((k) => MORSE[k] === g)).join('');
    case 'dots': return [...get('dots').tiles].sort((a, b) => a.dots - b.dots).map((t) => t.letter).join('').toLowerCase();
    case 'mask': return get('letters').cells.filter((_, i) => get('mask').holes[i]).join('').toLowerCase();
    case 'mirror': return get('text').lines[1].toLowerCase();
    case 'route': return get('route').steps;
  }
}
