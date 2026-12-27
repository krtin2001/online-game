import commonRaw from './common.txt?raw';
import validRaw from './valid.txt?raw';

/** Words a player should never be handed as a puzzle. They're still accepted as answers. */
const UNSUITABLE = new Set(
  'ass arse bitch bastard bloody bomb boob boobs breast bullet bum cancer cock coffin corpse crap cunt damn dead death devil dick die died dies drug drugs dumb dyke fag fart fat fuck gay ghetto gun guns gut guts hang hell hooker horny kill kills lust murder nazi negro nude orgy penis piss porn prick pub puke pussy queer rape raped rapes rear retard sex sexy shit slave slaves slag slut spit suck sucks suicide tit tits turd urine vomit whore wog wop knob sod prat git anal anus semen sperm willy bang bloke damned hells arses bums hanged killed killer negroes drunk'.split(' '),
);

export const VALID = new Set(validRaw.split(' '));
export const COMMON = commonRaw.split(' ').filter((w) => !UNSUITABLE.has(w));
const COMMON_SET = new Set(COMMON);
export const isValidWord = (w: string) => VALID.has(w);
export const isCommonWord = (w: string) => COMMON_SET.has(w);

const byLength = new Map<string, string[]>();
export function wordsOfLength(n: number, source: 'common' | 'valid' = 'common'): string[] {
  const key = `${source}${n}`;
  if (!byLength.has(key)) byLength.set(key, (source === 'common' ? COMMON : [...VALID]).filter((w) => w.length === n));
  return byLength.get(key)!;
}
