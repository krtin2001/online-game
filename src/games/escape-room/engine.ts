import type { ChallengeEngine } from '@/engines/challenge';
import type { Rng } from '@/engines/rng';
import { EMBLEMS, ENVIRONMENTS, WALL_PROPS, type Emblem, type PropKind } from '@/data/escape/environments';
import { GATES, type Gate } from '@/data/escape/mechanics';
import { decode, makeCipher } from './ciphers';
import type { CipherKind, Clue, EscapeGame, EscapeState, Item, Lock, Recipe, Room, RoomObject } from './types';

/** Things only a door or a box could carry a dial on. */
const DIAL_PROPS: PropKind[] = ['safe', 'chest', 'cabinet', 'locker', 'desk', 'crate', 'console', 'clock', 'globe', 'piano'];

/**
 * Rooms are built backwards from the exit. The door gets a lock; whatever opens
 * it becomes something that must be hidden; its hiding place may itself be
 * locked, which creates new things to hide… until the lock budget is spent and
 * the rest goes in plain sight. Each new requirement goes into an object that
 * nothing already depends on, so the result is a tree and can't deadlock.
 */
function generate(rng: Rng, { difficulty: d }: { difficulty: number }): EscapeGame {
  const env = rng.pick(ENVIRONMENTS);
  const roomCount = d <= 3 ? 2 : 3;
  const rooms = rng.sample(env.rooms, roomCount);
  const items: Record<string, Item> = {};
  const clues: Record<string, Clue> = {};
  const recipes: Recipe[] = [];
  const emblems = rng.shuffle(EMBLEMS);
  const usedCiphers = new Set<CipherKind>();
  const usedWords = new Set<string>();
  const gates = rng.shuffle(GATES);
  const usedTools = new Set<string>();
  const props = rng.shuffle(env.objects).map((line) => { const [prop, name, text] = line.split('|'); return { prop: prop as PropKind, name, text }; });
  const wall = props.filter((p) => WALL_PROPS.includes(p.prop));
  const floor = props.filter((p) => !WALL_PROPS.includes(p.prop));
  let puzzleNo = 0;
  /** Item requirements a later room hands back to an earlier one. */
  let carried: { kind: 'item'; id: string }[] = [];

  const built: Room[] = [];
  for (let r = roomCount - 1; r >= 0; r--) {
    const objects: RoomObject[] = [...wall.splice(0, 3), ...floor.splice(0, r === roomCount - 1 && d >= 6 ? 5 : 4)].map((p, i) => ({ id: `r${r}o${i}`, ...p, items: [], clues: [] }));
    const door: RoomObject = { id: `r${r}door`, prop: 'door', name: r === roomCount - 1 ? env.exit[0].toUpperCase() + env.exit.slice(1) : `Door to ${rooms[r + 1].name.replace('The ', 'the ')}`, text: r === roomCount - 1 ? 'Beyond it you can hear the outside world.' : 'It leads further in. That still counts as progress.', items: [], clues: [] };
    const free = rng.shuffle(objects);
    const open: RoomObject[] = [];
    type Need = { kind: 'item' | 'clue'; id: string };
    const pending: Need[] = [...carried];
    carried = [];
    let budget = d <= 2 ? 1 : d <= 4 ? 2 : d <= 7 ? 3 : 4;
    // Dials are satisfying in moderation; the rest of the locks need objects.
    let dials = d <= 3 ? 1 : 2;

    const cipherLock = (): Lock => {
      const c = makeCipher(rng, d, env.words.filter((w) => !usedWords.has(w)), usedCiphers);
      usedCiphers.add(c.kind);
      usedWords.add(c.answer);
      const puzzleId = `z${puzzleNo++}`;
      const emblem: Emblem = emblems[puzzleNo % emblems.length];
      const ids = c.pieces.map((p, i) => {
        const id = `${puzzleId}p${i}`;
        clues[id] = { id, puzzleId, emblem, ...p };
        return id;
      });
      // A note can arrive torn in two, so it has to be pieced together first.
      if (d >= 3 && rng.chance(0.3)) {
        const whole = ids.pop()!;
        const [a, b] = ['a', 'b'].map((s) => {
          const id = `${whole}torn${s}`;
          items[id] = { id, name: `Torn paper (${s === 'a' ? 'left' : 'right'} half)`, icon: 'paper', text: `One half of a torn note. There’s part of ${/^[aeiou]/.test(emblem) ? 'an' : 'a'} ${emblem} on the edge.` };
          pending.push({ kind: 'item', id });
          return id;
        });
        recipes.push({ parts: [a, b], makes: '', clueId: whole, text: 'The torn edges match. You can read the whole note.' });
      }
      ids.forEach((id) => pending.push({ kind: 'clue', id }));
      const what = c.input === 'digits' ? `a ${c.answer.length}-number dial` : c.input === 'letters' ? `a ${c.answer.length}-letter dial` : 'a panel with four arrows';
      return { type: 'code', input: c.input, answer: c.answer, puzzleId, cipher: c.kind, clueIds: c.pieces.map((_, i) => `${puzzleId}p${i}`), emblem, text: `It’s sealed with ${what}. A tiny ${emblem} is stamped beside it.` };
    };
    const itemLock = (gate: Gate): Lock => {
      usedTools.add(gate.id);
      const add = (t: Item) => { items[t.id] = { ...t }; return t.id; };
      add(gate.tool);
      if (gate.parts && d >= 3 ? rng.chance(0.75) : false) {
        const [a, b] = gate.parts!;
        [a, b].forEach((p) => { add(p); pending.push({ kind: 'item', id: p.id }); });
        recipes.push({ parts: [a.id, b.id], makes: gate.tool.id, text: gate.joined! });
      } else if (r > 0 && d >= 5 && !carried.length && rng.chance(0.35)) {
        // Meant for this room, but found in the one before.
        carried.push({ kind: 'item', id: gate.tool.id });
      } else pending.push({ kind: 'item', id: gate.tool.id });
      return { type: 'item', itemId: gate.tool.id, obstacle: gate.obstacle, action: gate.action };
    };

    // Long games can use up every key, in which case the door gets a dial.
    const doorKey = gates.find((g) => !usedTools.has(g.id) && g.props.includes('safe') && !g.parts);
    door.lock = rng.chance(0.8) || !doorKey ? cipherLock() : itemLock(doorKey);

    while (pending.length) {
      const need = pending.splice(rng.int(0, pending.length - 1), 1)[0];
      const put = (o: RoomObject) => (need.kind === 'item' ? o.items : o.clues).push(need.id);
      if (budget > 0 && free.length > 1) {
        // Lock a fresh object around it, if some lock suits one that's left.
        const useCode = dials > 0 && rng.chance(0.4);
        const dial = useCode ? free.findIndex((o) => DIAL_PROPS.includes(o.prop as PropKind)) : -1;
        if (dial >= 0) {
          const [o] = free.splice(dial, 1);
          put(o);
          o.lock = cipherLock();
          budget--;
          dials--;
          continue;
        }
        const gate = gates.find((g) => !usedTools.has(g.id) && free.some((o) => g.props.includes(o.prop as PropKind)));
        if (gate) {
          const [o] = free.splice(free.findIndex((x) => gate.props.includes(x.prop as PropKind)), 1);
          put(o);
          o.lock = itemLock(gate);
          budget--;
          continue;
        }
      }
      // In plain sight. Open objects can be shared, because nothing gates them.
      if (free.length && (open.length < 3 || rng.chance(0.5))) {
        const o = free.pop()!;
        open.push(o);
        put(o);
      } else if (open.length) put(open.reduce((a, b) => (a.items.length + a.clues.length <= b.items.length + b.clues.length ? a : b)));
      else throw new Error('escape: nowhere to hide things');
    }
    built.unshift({ id: `r${r}`, ...rooms[r], objects, door });
  }

  return { envId: env.id, title: env.name, intro: env.intro, finale: env.finale, palette: env.palette, rooms: built, items, clues, recipes };
}

/* ---------- Rules of play (pure, shared by the UI, the hints and the solver) ---------- */

export const initialState = (): EscapeState => ({ room: 0, viewing: 0, searched: [], opened: [], inventory: [], clues: [], escaped: false });

export const isOpen = (s: EscapeState, o: RoomObject) => !o.lock || s.opened.includes(o.id);

/** Search an object. Locked ones give nothing away except their lock. */
export function search(s: EscapeState, o: RoomObject): EscapeState {
  if (s.searched.includes(o.id) || !isOpen(s, o)) return s;
  return { ...s, searched: [...s.searched, o.id], inventory: [...s.inventory, ...o.items], clues: [...s.clues, ...o.clues] };
}

function unlock(g: EscapeGame, s: EscapeState, o: RoomObject): EscapeState {
  let next: EscapeState = { ...s, opened: [...s.opened, o.id] };
  if (o.prop !== 'door') return search(next, o);
  const idx = g.rooms.findIndex((r) => r.door.id === o.id);
  if (idx === g.rooms.length - 1) next = { ...next, escaped: true };
  else next = { ...next, room: Math.max(next.room, idx + 1), viewing: idx + 1 };
  return next;
}

export function useItem(g: EscapeGame, s: EscapeState, o: RoomObject, itemId: string): EscapeState | null {
  if (o.lock?.type !== 'item' || isOpen(s, o) || o.lock.itemId !== itemId || !s.inventory.includes(itemId)) return null;
  return unlock(g, { ...s, inventory: s.inventory.filter((i) => i !== itemId) }, o);
}

export function enterCode(g: EscapeGame, s: EscapeState, o: RoomObject, value: string): EscapeState | null {
  if (o.lock?.type !== 'code' || isOpen(s, o) || value.toLowerCase() !== o.lock.answer.toLowerCase()) return null;
  return unlock(g, s, o);
}

export function combine(g: EscapeGame, s: EscapeState, a: string, b: string): { state: EscapeState; recipe: Recipe } | null {
  const recipe = g.recipes.find((r) => a !== b && r.parts.includes(a) && r.parts.includes(b));
  if (!recipe || !s.inventory.includes(a) || !s.inventory.includes(b)) return null;
  const inventory = s.inventory.filter((i) => i !== a && i !== b);
  return { recipe, state: recipe.clueId ? { ...s, inventory, clues: [...s.clues, recipe.clueId] } : { ...s, inventory: [...inventory, recipe.makes] } };
}

export type Step =
  | { type: 'search'; object: RoomObject; room: number }
  | { type: 'combine'; recipe: Recipe }
  | { type: 'use'; object: RoomObject; itemId: string; room: number }
  | { type: 'code'; object: RoomObject; answer: string; room: number };

/** The next sensible move from *any* position, or null if the player is stuck. */
export function nextStep(g: EscapeGame, s: EscapeState): Step | null {
  const reachable = g.rooms.slice(0, s.room + 1).map((r, room) => ({ r, room })).reverse();
  const all = reachable.flatMap(({ r, room }) => [...r.objects, r.door].filter((o) => !s.opened.includes(o.id)).map((object) => ({ object, room })));
  const recipe = g.recipes.find((x) => x.parts.every((p) => s.inventory.includes(p)));
  if (recipe) return { type: 'combine', recipe };
  for (const { object, room } of all) if (object.lock?.type === 'item' && s.inventory.includes(object.lock.itemId)) return { type: 'use', object, itemId: object.lock.itemId, room };
  for (const { object, room } of all) if (object.lock?.type === 'code' && object.lock.clueIds.every((c) => s.clues.includes(c))) return { type: 'code', object, answer: decode(object.lock.cipher, object.lock.clueIds.map((c) => g.clues[c].view)), room };
  for (const { object, room } of all) if (!object.lock && (object.items.length || object.clues.length) && !s.searched.includes(object.id)) return { type: 'search', object, room };
  return null;
}

/** Plays the room using only what a player could have found. */
export function autoplay(g: EscapeGame): { state: EscapeState; steps: Step[] } {
  let s = initialState();
  const steps: Step[] = [];
  for (let i = 0; i < 200 && !s.escaped; i++) {
    const step = nextStep(g, s);
    if (!step) break;
    steps.push(step);
    const next: EscapeState | null =
      step.type === 'search' ? search(s, step.object)
      : step.type === 'combine' ? combine(g, s, ...step.recipe.parts)!.state
      : step.type === 'use' ? useItem(g, s, step.object, step.itemId)
      : enterCode(g, s, step.object, step.answer);
    if (!next || next === s) break;
    s = next;
  }
  return { state: s, steps };
}

function validate(g: EscapeGame): string[] {
  const out: string[] = [];
  const { state, steps } = autoplay(g);
  if (!state.escaped) out.push('not solvable');
  if (state.inventory.length) out.push(`useless items: ${state.inventory.join(', ')}`);
  // Everything found must have been needed.
  const needed = new Set(g.rooms.flatMap((r) => [...r.objects, r.door]).flatMap((o) => (o.lock?.type === 'code' ? o.lock.clueIds : [])));
  for (const id of Object.keys(g.clues)) if (!needed.has(id)) out.push(`unused clue ${id}`);
  const locks = g.rooms.flatMap((r) => [...r.objects, r.door]).filter((o) => o.lock);
  if (locks.some((o) => !state.opened.includes(o.id))) out.push('a lock is never opened');
  for (const o of locks) if (o.lock!.type === 'code' && decode(o.lock!.cipher, o.lock!.clueIds.map((c) => g.clues[c].view)) !== o.lock!.answer) out.push(`${o.id}: clues don’t give the answer`);
  for (const r of g.rooms) if (r.objects.length < 6) out.push('room too bare');
  const emblems = new Set(Object.values(g.clues).map((c) => `${c.puzzleId}${c.emblem}`));
  if (new Set([...emblems].map((e) => e.replace(/^z\d+/, ''))).size !== emblems.size) out.push('two puzzles share an emblem');
  if (steps.length < g.rooms.length * 2) out.push('too short');
  if (/undefined|NaN/.test(JSON.stringify(g))) out.push('bad text');
  return out;
}

const ciphersOf = (g: EscapeGame) => g.rooms.flatMap((r) => [...r.objects, r.door]).flatMap((o) => (o.lock?.type === 'code' ? [o.lock.cipher] : []));

export const escapeEngine: ChallengeEngine<EscapeGame> = {
  id: 'escape-room',
  generate,
  validate,
  fingerprint: (g) => JSON.stringify([g.envId, g.rooms.map((r) => [r.name, r.door.lock, r.objects.map((o) => [o.name, o.lock, o.items])])]),
  tags: (g) => [`env:${g.envId}`, `env!${g.envId}`, ...new Set(ciphersOf(g).map((c) => `cipher:${c}`))],
};
