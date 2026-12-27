import type { PropKind } from './environments';

export interface ItemTemplate { id: string; name: string; icon: string; text: string }
/** An obstacle on an object, and the item that beats it. */
export interface Gate {
  id: string;
  tool: ItemTemplate;
  /** The tool can be built from two parts. */
  parts?: [ItemTemplate, ItemTemplate];
  joined?: string;
  obstacle: string;
  action: string;
  props: PropKind[];
}

const box: PropKind[] = ['chest', 'desk', 'cabinet', 'safe', 'locker', 'piano'];
const keyGate = (id: string, metal: string, detail: string): Gate => ({
  id, tool: { id, name: `${metal} key`, icon: 'key', text: detail }, obstacle: `Locked. The keyhole is rimmed with ${metal.toLowerCase()}.`, action: `The ${metal.toLowerCase()} key turns with a satisfying clunk.`, props: box,
});

export const GATES: Gate[] = [
  keyGate('brass', 'Brass', 'Small, warm and worn smooth.'),
  keyGate('silver', 'Silver', 'It’s polished so brightly that you can see your own eye.'),
  keyGate('ebony', 'Ebony', 'Black wood, and surprisingly heavy.'),
  { id: 'crowbar', tool: { id: 'crowbar', name: 'Crowbar', icon: 'crowbar', text: 'It has very few problems it can’t solve.' }, obstacle: 'The lid is nailed down tight. You’d need some leverage.', action: 'You lean on the crowbar. The nails shriek, and the lid pops free.', props: ['crate', 'barrel', 'chest'] },
  { id: 'scissors', tool: { id: 'scissors', name: 'Heavy scissors', icon: 'scissors', text: 'Sharp enough for rope.' }, obstacle: 'It’s bound up with thick knotted rope. There’s no way to untie it.', action: 'Snip, snip, snip. The rope falls away.', props: ['chest', 'crate', 'barrel', 'cabinet', 'bed', 'rug', 'bell'] },
  { id: 'magnetline', tool: { id: 'magnetline', name: 'Magnet on a string', icon: 'magnet', text: 'A fishing rod for metal things.' }, parts: [{ id: 'magnet', name: 'Magnet', icon: 'magnet', text: 'A strong one. It tugs at your buttons.' }, { id: 'string', name: 'Ball of string', icon: 'string', text: 'Long, thin and strong.' }], joined: 'You tie the string round the magnet. Now it can reach places you can’t.', obstacle: 'Something metal glints deep in a crack, far beyond your fingers.', action: 'You lower the magnet. Clink! Up it comes.', props: ['fireplace', 'piano', 'statue', 'tank', 'plant', 'window', 'rug', 'bookshelf'] },
  { id: 'lantern', tool: { id: 'lantern', name: 'Lit lantern', icon: 'lamp', text: 'It pushes the dark back a good few feet.' }, parts: [{ id: 'coldlantern', name: 'Unlit lantern', icon: 'lamp', text: 'Full of oil, but there’s no flame.' }, { id: 'matches', name: 'Box of matches', icon: 'flame', text: 'Three left.' }], joined: 'You strike a match and the lantern blooms into light.', obstacle: 'It’s pitch dark in there. You can’t see a thing, and you’re not putting your hand in blind.', action: 'The lantern light spills in, and there it is.', props: ['fireplace', 'bookshelf', 'cabinet', 'tank', 'bed', 'locker', 'barrel'] },
  { id: 'screwdriver', tool: { id: 'screwdriver', name: 'Screwdriver', icon: 'screwdriver', text: 'Flat-headed. The handle has been chewed.' }, obstacle: 'There’s a panel held on by four screws. They’re far too tight for a fingernail.', action: 'Four screws later, the panel comes away in your hands.', props: ['console', 'clock', 'mirror', 'painting', 'statue', 'lamp', 'piano', 'globe'] },
  { id: 'oil', tool: { id: 'oil', name: 'Can of oil', icon: 'droplet', text: 'It glugs in a reassuring way.' }, obstacle: 'The hinges have rusted solid. It won’t budge.', action: 'A few drops of oil, a firm pull, and the hinges give in.', props: ['locker', 'chest', 'cabinet', 'window', 'safe', 'globe'] },
  { id: 'cog', tool: { id: 'cog', name: 'Brass cog', icon: 'cog', text: 'Twelve teeth, one slightly bent.' }, obstacle: 'You can see the mechanism. There’s a gap where a cog should be.', action: 'You press the cog into place. Everything whirrs, and a hidden drawer slides out.', props: ['clock', 'console', 'statue', 'globe', 'piano', 'bell'] },
  { id: 'fuse', tool: { id: 'fuse', name: 'Glass fuse', icon: 'zap', text: 'It’s not blown. That makes one of them.' }, obstacle: 'It’s dead. Behind a flap there’s an empty slot, about the size of a fuse.', action: 'You push the fuse home. It hums, lights up and unlatches.', props: ['console', 'lamp', 'tank', 'clock', 'locker'] },
  { id: 'crank', tool: { id: 'crank', name: 'Crank handle', icon: 'crank', text: 'It’s in one piece now, and it turns nicely.' }, parts: [{ id: 'rod', name: 'Square metal rod', icon: 'rod', text: 'One end is square, as if it fits into something.' }, { id: 'handle', name: 'Wooden handle', icon: 'handle', text: 'There’s a square hole in the side.' }], joined: 'The rod slots into the handle. You’ve made a crank.', obstacle: 'There’s a square socket in the side, but nothing to turn it with.', action: 'You fit the crank and wind. Something inside goes click, click, clunk.', props: ['safe', 'clock', 'globe', 'bed', 'statue', 'painting', 'map'] },
  { id: 'cleaner', tool: { id: 'cleaner', name: 'Soaked cloth', icon: 'cloth', text: 'It would clean anything. Don’t sniff it.' }, parts: [{ id: 'cloth', name: 'Clean cloth', icon: 'cloth', text: 'Soft and dry.' }, { id: 'solvent', name: 'Bottle of cleaner', icon: 'bottle', text: '“One drop is plenty.”' }], joined: 'You soak the cloth. It fizzes, faintly.', obstacle: 'It’s covered in a thick black grime. There’s something underneath.', action: 'The grime wipes off in one long stroke.', props: ['mirror', 'painting', 'window', 'map', 'statue', 'globe'] },
  { id: 'hookpole', tool: { id: 'hookpole', name: 'Hook on a pole', icon: 'hook', text: 'Your arm, but three metres long.' }, parts: [{ id: 'hook', name: 'Iron hook', icon: 'hook', text: 'It has a screw thread at one end.' }, { id: 'pole', name: 'Long pole', icon: 'rod', text: 'There’s a threaded hole in the tip.' }], joined: 'The hook screws on to the pole. Now nothing is out of reach.', obstacle: 'There’s something on the very top, well out of reach.', action: 'You stretch, hook it and catch it as it falls.', props: ['bookshelf', 'statue', 'cabinet', 'window', 'lamp', 'bell', 'painting'] },
  { id: 'coin', tool: { id: 'coin', name: 'Old coin', icon: 'coin', text: 'The face on it is winking.' }, obstacle: 'There’s a narrow slot with a tiny engraving: “One coin, please.”', action: 'The coin rattles down, a spring twangs, and a compartment opens.', props: ['statue', 'console', 'globe', 'clock', 'piano', 'painting', 'mirror'] },
  { id: 'water', tool: { id: 'water', name: 'Jug of water', icon: 'jug', text: 'Full to the brim. Careful.' }, obstacle: 'It’s glowing hot, far too hot to touch.', action: 'You tip in the water. There’s a great hiss of steam, and then it’s cool enough to reach.', props: ['fireplace', 'lamp', 'tank', 'console'] },
];

/** First-letter lines for acrostic notes. */
export const ACROSTIC: Record<string, string[]> = {
  a: ['A cold wind knows my name.', 'All the doors were open once.'], b: ['Beneath the dust, the truth sleeps.', 'Bells ring, but nobody rings them.'], c: ['Candles burn lower than hope.', 'Count the steps, then count again.'], d: ['Doors remember every hand.', 'Darkness is only shy light.'],
  e: ['Every lock was made by someone.', 'Echoes answer before I speak.'], f: ['Follow nobody, not even me.', 'Four walls are three too many.'], g: ['Go slowly; the floor is listening.', 'Glass keeps no secrets.'], h: ['Here is where the others stopped.', 'Hope fits through any keyhole.'],
  i: ['I hid it where I’d never look.', 'Ink fades, but fear doesn’t.'], j: ['Just once, I wish I’d turned back.', 'Judge nothing by its shadow.'], k: ['Keep your voice low.', 'Keys are only patient metal.'], l: ['Look up, now and then.', 'Listen: the walls are breathing.'],
  m: ['Midnight comes twice here.', 'My lantern has gone out again.'], n: ['Nobody leaves by the way they came.', 'Never trust the third stair.'], o: ['Only the patient get out.', 'Once there were seven of us.'], p: ['Perhaps you’re reading this too late.', 'Pull nothing that pulls back.'],
  q: ['Quiet is a kind of warning.', 'Questions open more than keys.'], r: ['Rain is the only visitor.', 'Read this again, but differently.'], s: ['Something moved my chair.', 'Silence has a door in it.'], t: ['The first of each will tell you.', 'Time is thinner in this room.'],
  u: ['Under everything there’s something else.', 'Until dawn, touch nothing blue.'], v: ['Very soon the lamp will fail.', 'Voices come from the pipes.'], w: ['What you need is in plain sight.', 'Walk softly past the mirror.'], x: ['X never marks the spot.', 'Xylophones play by themselves at night.'],
  y: ['You’re closer than I ever was.', 'Yesterday I heard footsteps.'], z: ['Zero is the number of friends I have here.', 'Zigzag through the dark.'],
};

export const MORSE: Record<string, string> = { a: '·−', b: '−···', c: '−·−·', d: '−··', e: '·', f: '··−·', g: '−−·', h: '····', i: '··', j: '·−−−', k: '−·−', l: '·−··', m: '−−', n: '−·', o: '−−−', p: '·−−·', q: '−−·−', r: '·−·', s: '···', t: '−', u: '··−', v: '···−', w: '·−−', x: '−··−', y: '−·−−', z: '−−··' };
export const RUNES = ['☉', '☽', '♄', '♃', '♆', '♅', '☿', '♀', '♁', '✶', '⌘', '◬', '⊕', '⋈', '⌬', '◈'];
export const INKS = [
  { id: 'red', hex: '#e0526e' }, { id: 'blue', hex: '#4a7fd6' }, { id: 'green', hex: '#3f9b6c' }, { id: 'gold', hex: '#d79a1e' }, { id: 'purple', hex: '#8457cf' }, { id: 'black', hex: '#35204d' },
];
