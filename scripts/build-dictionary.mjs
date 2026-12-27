// Regenerates src/data/words/*.txt from the SCOWL-based `wordlist-english` package.
//   common.txt  – everyday words, used to *generate* challenges
//   valid.txt   – every accepted word, used to *validate* player answers
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const w = createRequire(import.meta.url)('wordlist-english');
const ok = (s) => /^[a-z]{3,10}$/.test(s);
const tier = (...n) => n.flatMap((t) => [
  ...w[`english/${t}`],
  ...['american', 'british', 'australian', 'canadian'].flatMap((d) => w[`english/${d}/${t}`]),
]);
const uniq = (a) => [...new Set(a.filter(ok))].sort();
writeFileSync('src/data/words/common.txt', uniq(tier(10, 20)).join(' '));
writeFileSync('src/data/words/valid.txt', uniq(tier(10, 20, 35, 40, 50, 55, 60, 70)).join(' '));
