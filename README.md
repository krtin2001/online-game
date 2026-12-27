# The Playroom

Five endless browser games in one house. No account, no backend, no paid services: everything runs in the browser and progress is kept in `localStorage`.

| Room | What you do |
| --- | --- |
| **The Mystery Room** | Question suspects, search places, confront liars, name the culprit |
| **Word Wizard** | Word Links, Word Ladder, Guess the Word, Category Rush, Hidden Word |
| **Pattern Breaker** | Eight kinds of puzzle, in Calm, Rush or Survival |
| **Escape the Room** | Search, combine items and decode your way through one to four rooms |
| **The Story Never Ends** | Eight genres of branching story, with chapters that carry a friend forward |

## Run it locally

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173. To try it on your phone, run `npm run dev -- --host` and open the "Network" address while on the same Wi-Fi.

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks, then builds the site into `dist/` |
| `npm run preview` | Serves the built site at http://localhost:4173 |
| `npm test` | Checks the generators: solvable, unique, varied, consistent |
| `npm run test:e2e` | Plays the built site in real browser engines. Run `npm run build` first, and `npx playwright install` the first time |

## Put it on GitHub

1. Create an empty repository at https://github.com/new. Don't add a README, licence or `.gitignore`.
2. In this folder, run these with your own address:

```bash
git add -A
git commit -m "The Playroom"
git remote add origin https://github.com/YOUR-NAME/the-playroom.git
git push -u origin main
```

If git says there is nothing to commit, carry on with the next line.

## Put it online with Vercel

1. Sign in at https://vercel.com with your GitHub account.
2. Choose **Add New… → Project**, then **Import** next to the repository.
3. Leave the settings alone. `vercel.json` already sets the framework, build command, output folder and page routing. There are no environment variables.
4. Press **Deploy**. When it finishes you get a public address like `https://the-playroom-xyz.vercel.app`.

To update the site, push again. Vercel rebuilds on every push to `main`:

```bash
git add -A
git commit -m "What changed"
git push
```

## How it's put together

```
src/
  engines/      seeded random numbers, the generator contract, history and anti-repeat
  games/        one folder per game: engine (pure logic) and screen (React)
  data/         words, story scenes, places, characters, puzzles' raw material
  progress/     XP, levels, streaks, achievements, cosmetics, daily challenge
  storage/      the only code that touches localStorage
  components/   shared interface, illustrations, layout
tests/          generator and progression tests
e2e/            browser tests that play every game
```

**Generation.** Every challenge comes from a seed, so a link can rebuild it exactly. An engine builds the solution first and derives the puzzle from it. A separate check then solves the puzzle from what the player can see, and a draft with no answer or more than one is thrown away. Each new round drafts several candidates and picks the one least like your recent history.

**Difficulty.** Each game, and each word mode, tracks its own level from 1 to 10. It climbs when you win and eases off when you don't, unless you fix it yourself.

**Adding cloud saves later.** Implement the interface in `src/storage/adapter.ts` against a service such as Supabase. Nothing else reads or writes storage directly.

## Credits

Fonts: Bagel Fat One and Figtree (SIL Open Font Licence). Icons: Lucide (ISC). Word lists: built from `wordlist-english` (SCOWL) by `npm run words`. Illustrations and sounds are drawn and synthesised in code.
