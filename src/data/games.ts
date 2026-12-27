import type { GameId } from '@/types';

export interface GameInfo {
  id: GameId;
  name: string;
  blurb: string;
  level: 'Gentle' | 'Tricky' | 'Brainy';
  dots: 1 | 2 | 3;
  time: string;
  /** Room colours for art and accents. */
  from: string;
  to: string;
  bestLabel: string;
  help: string[];
}

export const GAMES: GameInfo[] = [
  { id: 'mystery-room', name: 'The Mystery Room', blurb: 'Question the suspects, catch the lie, name the culprit.', level: 'Brainy', dots: 3, time: '5–10 min', from: '#8d78d8', to: '#4c3a87', bestLabel: 'Best case',
    help: ['Investigate places to find evidence, and question everyone about where they were.', 'The culprit always lies about where they were. An innocent person may lie too, but only to hide something embarrassing.', 'Show evidence to a suspect to see how they react.', 'Compare physical evidence with the suspect cards. Only one person fits everything.', 'When you’re sure, make your accusation and choose the evidence that points to them. You get two tries.'] },
  { id: 'word-wizard', name: 'Word Wizard', blurb: 'Five word games, from ladders to hidden words.', level: 'Gentle', dots: 1, time: '1–4 min', from: '#ffb3c9', to: '#e8709b', bestLabel: 'Best round',
    help: ['Word Links: hop between related words until you reach the target.', 'Word Ladder: change one letter at a time to turn one word into another.', 'Guess the Word: the fewer clues you need, the more you score.', 'Category Rush: name as many as you can before time runs out.', 'Hidden Word: green letters are in place, yellow ones belong somewhere else.'] },
  { id: 'pattern-breaker', name: 'Pattern Breaker', blurb: 'Spot the rule. Break the pattern. Repeat.', level: 'Tricky', dots: 2, time: '2–5 min', from: '#ffe2ae', to: '#f3a95f', bestLabel: 'Best run',
    help: ['Work out the rule, then choose or type the answer.', 'Calm: ten puzzles, no clock. Rush: ninety seconds, and each right answer adds five. Survival: three hearts.', 'Puzzles get harder when you’re on a roll and ease off when you’re not.', 'On a keyboard, press 1–6 to choose.'] },
  { id: 'escape-room', name: 'Escape the Room', blurb: 'Search, collect, combine and decode your way out.', level: 'Brainy', dots: 3, time: '5–15 min', from: '#e7a4d6', to: '#9b5bb5', bestLabel: 'Best escape',
    help: ['Tap anything in the room to search it. Some things give up items or clues.', 'Tap an item in your bag, then tap another item to combine them, or use it on something in the room.', 'Every dial has a small symbol stamped beside it. Clues for that dial carry the same symbol.', 'You can go back to earlier rooms at any time.', 'Nothing is a dead end. If you’re stuck, ask for a hint.'] },
  { id: 'endless-story', name: 'The Story Never Ends', blurb: 'You’re the hero. Every choice comes back to you.', level: 'Gentle', dots: 1, time: '5–8 min', from: '#ffd2c2', to: '#ee8fa6', bestLabel: 'Longest saga',
    help: ['Read, choose, and live with it. Earlier decisions change later scenes.', 'Some choices only appear because of what you did before.', 'Your place is saved after every choice. Come back whenever you like.', 'When a story ends, you can begin the next chapter with a friend you made along the way.'] },
  { id: 'raft-rumble', name: 'Raft Rumble', blurb: 'Grab your crew, jump on the raft and try not to get thrown into the water!', level: 'Tricky', dots: 2, time: '1–3 min', from: '#5fe3d6', to: '#12a5bd', bestLabel: 'Best race',
    help: ['The river does the driving. You steer with your weight: walk to one side and the raft slides that way.', 'Move with WASD or the arrow keys, jump with Space and let rip with Shift. On a phone, use the stick and the two big buttons.', 'A fart shoves the raft the way you’re facing, and anyone standing behind you the other way.', 'Jump over the sweeping pink arms. Being in the air also helps you ride out a crash.', 'In the water? Swim back to the raft and you’ll climb aboard. Too slow, and a bubble picks you up.', 'Bumps let the air out. Run out of air and you’re back at the last checkpoint with one raft fewer.', 'With friends, one player opens a room and shares the link. Up to four can ride.'] },
];

export const gameById = (id: GameId) => GAMES.find((g) => g.id === id)!;
