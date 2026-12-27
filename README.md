# The Playroom

Six endless browser games in one house. No account and no paid services: everything runs in the browser and progress is kept in `localStorage`. Playing Raft Rumble with friends uses a free [Supabase](https://supabase.com) project to pass messages between browsers. Everything else works without one.

| Room | What you do |
| --- | --- |
| **The Mystery Room** | Question suspects, search places, confront liars, name the culprit |
| **Word Wizard** | Word Links, Word Ladder, Guess the Word, Category Rush, Hidden Word |
| **Pattern Breaker** | Eight kinds of puzzle, in Calm, Rush or Survival |
| **Escape the Room** | Search, combine items and decode your way through one to four rooms |
| **The Story Never Ends** | Eight genres of branching story, with chapters that carry a friend forward |
| **Raft Rumble** | Steer a raft down a wild river with your weight, alone or with up to three friends |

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
| `npm run test:online` | Plays Raft Rumble's multiplayer between separate browsers |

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
3. Leave the settings alone. `vercel.json` already sets the framework, build command, output folder and page routing. Add the two Raft Rumble variables below if you want online play.
4. Press **Deploy**. When it finishes you get a public address like `https://the-playroom-xyz.vercel.app`.

To update the site, push again. Vercel rebuilds on every push to `main`:

```bash
git add -A
git commit -m "What changed"
git push
```

## Raft Rumble online

Solo works with no setup. For **Play with friends** and **Quick play**, connect a free Supabase project:

1. Create a project at https://supabase.com/dashboard. Any name and region will do; pick a region near your players.
2. Open **Connect** (or **Project settings → API keys**) and copy the project URL and the **publishable** key, which starts with `sb_publishable_`. An older `anon` key works too. Never use the secret or `service_role` key: the game refuses to run with one, because anything in a website can be read by its visitors.
3. In **Realtime → Settings**, check that **Allow public access to channels** is on. It is by default.
4. Give the site those two values:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://your-project.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` |

On your computer, copy `.env.example` to `.env.local` and fill it in. On Vercel, add both under **Settings → Environment Variables**, then **redeploy**, since they're read when the site is built.

There are no tables, SQL or database writes. Rooms exist only while people are in them.

**Free plan limits.** Supabase allows 100 Realtime messages a second across the whole project, and counts each message once per person who receives it. One full raft of four uses most of that, so two busy rooms at once can hit the limit and reconnect. Set `VITE_RAFT_SNAPSHOT_HZ=10` to use less, or move to a paid plan for more.

### Trying multiplayer without Supabase

| | |
| --- | --- |
| `/raft-rumble?test=2` | Test mode: two players side by side in one window (`test=4` for four). Click a frame to control it |
| `npm run realtime` and `npm run dev:online` | In two terminals: a local stand-in for Supabase, for separate browsers on one computer. `LATENCY=80 JITTER=40 npm run realtime` imitates a slow connection |

### How the multiplayer works

One player's browser is the host and runs the race. It sends about fifteen snapshots a second, each under a kilobyte. Everyone else sends only what they're pressing, plays the snapshots back smoothly, and predicts their own footwork so it feels immediate. Rivers are built from a seed, so no map is ever sent.

If the host leaves, loses signal or switches to another app, the next person in the list picks the race up from the last snapshot. Anyone who drops out is steered by the computer until they return.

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

Raft Rumble keeps its parts separate, in `src/games/raft-rumble/`:

```
sim/      rivers, physics, bots and scoring. No rendering or networking
net/      connections, rooms, matchmaking and the snapshot format. No physics
play/     one race on one device: hosting, or following and predicting
scene/    everything you see, in Three.js through React Three Fiber
ui/       menus, lobby, heads-up display, touch controls, results
```

**Generation.** Every challenge comes from a seed, so a link can rebuild it exactly. An engine builds the solution first and derives the puzzle from it. A separate check then solves the puzzle from what the player can see, and a draft with no answer or more than one is thrown away. Each new round drafts several candidates and picks the one least like your recent history.

**Difficulty.** Each game, and each word mode, tracks its own level from 1 to 10. It climbs when you win and eases off when you don't, unless you fix it yourself.

**Adding cloud saves later.** Implement the interface in `src/storage/adapter.ts` against a service such as Supabase. Nothing else reads or writes storage directly.

## Credits

Fonts: Bagel Fat One and Figtree (SIL Open Font Licence). Icons: Lucide (ISC). Word lists: built from `wordlist-english` (SCOWL) by `npm run words`. 3D: Three.js and React Three Fiber (MIT). Illustrations, characters, 3D models and sounds are all made in code.
