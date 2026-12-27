import type { Scene } from '@/games/endless-story/types';

/** Short scenes that can wander into any genre. They react to who you've been so far. */
export const INTERLUDES: Scene[] = [
  { id: 'i-bench', text: (c) => `For the first time in hours, nothing is happening. You find somewhere to sit. ${c.A.first} sits down next to you with ${c.A.quirk}, and for a while neither of you says a thing.\n\n“Can I ask you something?” ${c.A.first} says at last. “When this is over, what do you think you’ll wish you’d done?”`,
    choices: [
      ['“Been braver.”', (c) => `${c.A.first} nods slowly. “There’s still time,” ${c.A.sub} ${c.A.v('says', 'say')}. It’s an odd thing to find comforting, but you do.`, { nerve: 1, A: 1 }],
      ['“Asked better questions.”', (c) => `“Then ask one,” says ${c.A.first}. You do, and the answer is more honest than you expected.`, { wit: 1, A: 1 }],
      ['“Been kinder.”', (c) => `${c.A.first} looks at you for a long moment. “I don’t think you need to worry about that one,” ${c.A.sub} ${c.A.v('says', 'say')}.`, { heart: 1, A: 1 }],
    ] },
  { id: 'i-coin', text: () => `An old woman is selling things from a folding table: one glove, a jar of buttons, a clock with no hands. She looks at you as though you’re late.\n\n“One thing,” she says. “Free. But only one, and only because you’ll need it.”`,
    choices: [
      ['Take the jar of buttons', '“For holding things together,” she says. The jar is heavier than it looks, and every time you move it sounds like quiet applause.', { heart: 1, set: ['buttons'] }],
      ['Take the clock with no hands', '“It’s right whenever you are,” she says. You put it in your pocket. It starts to tick.', { wit: 1, set: ['clock'] }],
      ['Politely refuse', 'She laughs until she has to hold the table. “Well!” she says. “That’s the first sensible answer in thirty years.”', { nerve: 1 }],
    ] },
  { id: 'i-photo', text: (c) => `Something slips from between the pages of a book you’ve only just picked up. It’s a photograph. ${c.B.first} is in it, much younger, laughing, with one arm around somebody whose face has been carefully cut away.`,
    choices: [
      ['Keep it', 'You slide it into your pocket. You’re not sure if it’s evidence or a kindness, but it’s yours now.', { wit: 1, set: ['photo'] }],
      ['Put it back where you found it', 'Some doors aren’t yours to open. You close the book gently, and it feels like the right kind of quiet.', { heart: 1, B: 1 }],
      [(c) => `Leave it where ${c.B.first} will find it`, (c) => `Later, you see ${c.B.first} standing very still with the photograph held in both hands. Your eyes meet. Nothing is said. Something changes.`, { B: 2, nerve: 1 }],
    ] },
];
