/** Sizes are in metres, times in seconds. The raft, the river and the people all share these. */
export const STEP = 1 / 60;
export const RAFT_R = 2.7;
export const PLAYER_R = 0.42;
/** Height of the deck above the raft's waterline. */
export const DECK = 0.5;
/** Arms that sweep the deck sit between these heights above it. */
export const ARM_TOP = 0.62;
export const GRAVITY = 18;
export const COUNTDOWN = 3.5;
export const FART_COOLDOWN = 5;
export const BREATH = 9;
export const BUBBLE_TIME = 3.5;
export const RAFTS = 3;
export const MAX_PLAYERS = 4;

export type Rules = 'adventure' | 'timetrial' | 'survival';
export const RULES: Record<Rules, { name: string; text: string }> = {
  adventure: { name: 'Adventure', text: 'Reach the finish. Each river you clear makes the next one wilder.' },
  timetrial: { name: 'Time trial', text: 'The clock is running out. Every checkpoint buys you more.' },
  survival: { name: 'Survival', text: 'A river with no end and only one raft. How far can you get?' },
};
