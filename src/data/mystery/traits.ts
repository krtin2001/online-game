import type { TraitDim } from '@/games/mystery-room/types';

interface TraitValue {
  value: string;
  /** Shown on the suspect's card. */
  profile: string;
  /** Physical evidence left at {scene}. */
  clue: { title: string; text: string }[];
  /** The same fact, reported by a witness at {t}. */
  seen?: string;
}

export const TRAITS: Record<TraitDim, { label: string; values: TraitValue[] }> = {
  hand: { label: 'Hand', values: [
    { value: 'left', profile: 'Left-handed', clue: [
      { title: 'A slanted cut', text: 'The cord in {scene} was sliced with one clean stroke. The angle of the cut is unmistakable: the blade was in a left hand.' },
      { title: 'Smudged chalk', text: 'A chalk mark beside the lock in {scene} is smeared the way only a left-handed writer smears it.' } ] },
    { value: 'right', profile: 'Right-handed', clue: [
      { title: 'A slanted cut', text: 'The cord in {scene} was sliced with one clean stroke. The angle of the cut is unmistakable: the blade was in a right hand.' },
      { title: 'A single glove', text: 'A torn right glove was left in {scene}, its fingertips worn from fine work. Whoever did this leads with the right hand.' } ] },
  ] },
  shoe: { label: 'Shoes', values: [
    { value: 'small', profile: 'Small feet, size 36', clue: [
      { title: 'Narrow footprints', text: 'Dusty prints cross {scene} and lead out again. They’re small and narrow: a size 36, no more.' },
      { title: 'Print in the wax', text: 'Someone stepped in a patch of floor wax in {scene}. The sole is tiny, a size 36.' } ] },
    { value: 'large', profile: 'Large feet, size 46', clue: [
      { title: 'Heavy footprints', text: 'Dusty prints cross {scene} and lead out again. They’re enormous: a size 46 at least.' },
      { title: 'Print in the wax', text: 'Someone stepped in a patch of floor wax in {scene}. The sole is vast, a size 46.' } ] },
  ] },
  height: { label: 'Height', values: [
    { value: 'tall', profile: 'Very tall', clue: [
      { title: 'The high latch', text: 'The latch in {scene} sits well over two metres up. It was opened without a chair or a ladder, so whoever did it is very tall.' } ],
      seen: 'Just after {t}, on my way back, I saw someone slip out of {scene}. I couldn’t make out the face, but they had to duck under the door frame. Very tall.' },
    { value: 'short', profile: 'Quite short', clue: [
      { title: 'The service hatch', text: 'The way in was a service hatch in {scene}, barely a metre high. The cobwebs along its top edge are undisturbed, so whoever used it is quite short.' } ],
      seen: 'Just after {t}, on my way back, I saw someone slip out of {scene}. I couldn’t make out the face, but the door handle came up to their chest. Quite short.' },
  ] },
  scent: { label: 'Scent', values: [
    { value: 'violets', profile: 'Smells of violets', clue: [{ title: 'Perfume in the air', text: 'The curtains in {scene} hold a trace of violet perfume. It’s fresh: tonight’s, not yesterday’s.' }],
      seen: 'Just after {t}, on my way back, someone brushed past me in the dark, coming from {scene}. I never saw who. But I smelled violets.' },
    { value: 'peppermint', profile: 'Always eating peppermints', clue: [{ title: 'Twist of paper', text: 'A sweet wrapper lies in {scene}, still sticky and smelling sharply of peppermint. The room had been swept just before.' }],
      seen: 'Just after {t}, on my way back, someone brushed past me in the dark, coming from {scene}. I never saw who. But I smelled peppermint.' },
    { value: 'turpentine', profile: 'Smells of turpentine', clue: [{ title: 'Painter’s fumes', text: 'The handle in {scene} is slick with turpentine, still wet enough to sting the nose.' }],
      seen: 'Just after {t}, on my way back, someone brushed past me in the dark, coming from {scene}. I never saw who. But there was a sharp reek of turpentine.' },
  ] },
  cloth: { label: 'Wearing', values: [
    { value: 'tweed', profile: 'Wearing green tweed', clue: [{ title: 'A snagged thread', text: 'A splinter in the doorway of {scene} caught a tuft of green tweed as someone left in a hurry.' }],
      seen: 'Just after {t}, on my way back, I saw a sleeve vanish round the door of {scene}. Just a sleeve. Green tweed, I’d swear to it.' },
    { value: 'velvet', profile: 'Wearing plum velvet', clue: [{ title: 'A snagged thread', text: 'A splinter in the doorway of {scene} caught a scrap of plum velvet as someone left in a hurry.' }],
      seen: 'Just after {t}, on my way back, I saw a sleeve vanish round the door of {scene}. Just a sleeve. Plum velvet, I’d swear to it.' },
    { value: 'linen', profile: 'Wearing cream linen', clue: [{ title: 'A snagged thread', text: 'A splinter in the doorway of {scene} caught a strand of cream linen as someone left in a hurry.' }],
      seen: 'Just after {t}, on my way back, I saw a sleeve vanish round the door of {scene}. Just a sleeve. Cream linen, I’d swear to it.' },
  ] },
  ink: { label: 'Pen', values: [
    { value: 'violet', profile: 'Writes in violet ink', clue: [{ title: 'Blotted plan', text: 'A crumpled floor plan of {scene}, with the guards’ rounds marked on it. Every note is in violet ink.' }] },
    { value: 'sepia', profile: 'Writes in sepia ink', clue: [{ title: 'Blotted plan', text: 'A crumpled floor plan of {scene}, with the guards’ rounds marked on it. Every note is in sepia ink.' }] },
    { value: 'green', profile: 'Writes in green ink', clue: [{ title: 'Blotted plan', text: 'A crumpled floor plan of {scene}, with the guards’ rounds marked on it. Every note is in green ink.' }] },
  ] },
  knack: { label: 'Knack', values: [
    { value: 'locks', profile: 'Picks locks as a hobby', clue: [{ title: 'Scratched lock', text: 'The lock in {scene} was picked, not forced. It’s neat, patient work by someone who has practised for years.' }] },
    { value: 'electrics', profile: 'Repairs radios for fun', clue: [{ title: 'Bridged wires', text: 'The alarm in {scene} was bypassed with a neat loop of copper wire. Whoever did it understands electrics very well.' }] },
    { value: 'climbing', profile: 'Keen climber', clue: [{ title: 'Rope fibres', text: 'The window above {scene} was reached from outside, up a sheer wall. There’s a climber’s knot still tied to the drainpipe.' }] },
  ] },
};

export const DIMS = Object.keys(TRAITS) as TraitDim[];
