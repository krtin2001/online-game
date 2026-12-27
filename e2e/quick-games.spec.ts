import { expect, test, type Page } from '@playwright/test';
import { dialog, noOverflow, saved, tapTargets, watchErrors } from './helpers';

/* ---------- Pattern Breaker ---------- */

async function answer(page: Page, right: boolean) {
  const run = await saved(page, 'save:pattern');
  const p = run.gen.challenge;
  if (p.options) await page.locator(`[data-option="${(right ? p.options.find((o: any) => o.id === p.answer) : p.options.find((o: any) => o.id !== p.answer)).id.replace(/"/g, '\\"')}"]`).click();
  else { await page.getByLabel('Your answer').fill(right ? p.answer : String(Number(p.answer) + 1)); await page.getByRole('button', { name: 'Check' }).click(); }
  await expect(page.getByText(right ? 'That’s it!' : /Not this time/)).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: /That’s it|Not this time/ })).toContainText(p.explanation.replace(/[★●▲♥◆☾]/g, '$&\uFE0E'));
  return p;
}
const onward = (page: Page) => page.getByRole('button', { name: /Next puzzle|See results/ }).click();

test('patterns: a calm run of ten, with right and wrong answers and a refresh', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/pattern-breaker');
  await page.getByRole('button', { name: /^Calm/ }).click();
  for (let i = 0; i < 10; i++) {
    await answer(page, i !== 2);
    await noOverflow(page);
    await tapTargets(page);
    if (i === 4) { await page.reload(); expect((await saved(page, 'save:pattern')).n).toBe(5); }
    await onward(page);
  }
  await expect(page.getByText('9/10')).toBeVisible();
  await expect(page.getByText('90%')).toBeVisible();
  const p = await saved(page, 'progress');
  expect(p.stats['pattern-breaker']).toMatchObject({ played: 1, won: 1, correct: 9, attempted: 10 });
  expect(p.counters['best-run']).toBe(7);
  expect(p.skill['pattern-breaker']).toBeGreaterThan(2);
  expect(errors).toEqual([]);
});

test('patterns: every kind of puzzle can be drawn and answered', async ({ page }) => {
  test.setTimeout(90_000);
  for (const kind of ['Number sequences', 'Missing numbers', 'Shape patterns', 'Transformations', 'Odd one out', 'Deduction', 'Number reasoning', 'Visual grids']) {
    await page.goto('/pattern-breaker');
    await page.getByRole('radio', { name: 'Hard' }).click();
    await page.getByRole('button', { name: kind }).click();
    await page.getByRole('button', { name: /^Calm/ }).click();
    for (let i = 0; i < 3; i++) { await answer(page, true); await noOverflow(page); await onward(page); }
    await page.getByRole('button', { name: 'End run' }).click();
    await page.getByRole('button', { name: 'Change mode' }).click();
  }
});

test('patterns: survival ends after three mistakes', async ({ page }) => {
  await page.goto('/pattern-breaker');
  await page.getByRole('button', { name: /^Survival/ }).click();
  await answer(page, true);
  await onward(page);
  for (let i = 0; i < 3; i++) { await answer(page, false); await onward(page); }
  await expect(page.getByText('1/4')).toBeVisible();
  expect((await saved(page, 'progress')).stats['pattern-breaker']).toMatchObject({ played: 1, won: 0, correct: 1, attempted: 4 });
});

test('patterns: rush counts down, rewards time, and ends at zero', async ({ page }) => {
  await page.clock.install();
  await page.goto('/pattern-breaker');
  await page.getByRole('button', { name: /^Rush/ }).click();
  await expect(page.getByText('1:30')).toBeVisible();
  await page.clock.runFor(10_000);
  await expect(page.getByText('1:20')).toBeVisible();
  await answer(page, true);
  await page.clock.runFor(5_000);
  await expect(page.getByText('1:25')).toBeVisible();
  await onward(page);
  await page.clock.runFor(500);
  await page.clock.runFor(90_000);
  await expect(page.getByText('1/1')).toBeVisible();
});

test('patterns: number keys choose answers', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard only');
  await page.goto('/pattern-breaker');
  await page.getByRole('button', { name: 'Odd one out' }).click();
  await page.getByRole('button', { name: /^Calm/ }).click();
  const p = (await saved(page, 'save:pattern')).gen.challenge;
  await page.keyboard.press(String(p.options.findIndex((o: any) => o.id === p.answer) + 1));
  await expect(page.getByText('That’s it!')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Puzzle 2 of 10')).toBeVisible();
});

/* ---------- Word Wizard ---------- */

const word = async (page: Page, mode: string, d = 2, seed = `e2e-${mode}`) => { await page.goto(`/word-wizard?seed=${seed}&d=${d}&mode=${mode}`); await expect(page.getByRole('button', { name: 'Give up' })).toBeVisible(); };
/** Give up to learn the answer, then play the same seed properly. */
async function peek(page: Page, pattern: RegExp) {
  await page.getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('heading', { name: 'Next time' })).toBeVisible();
  const text = await page.locator('main').innerText();
  return pattern.exec(text)![1];
}
const type = async (page: Page, w: string, enter = 'Enter') => { for (const c of w) await page.getByRole('group', { name: 'Keyboard' }).getByRole('button', { name: new RegExp(`^${c}(,|$)`) }).click(); await page.getByRole('button', { name: enter, exact: true }).click(); };
const wonOnce = async (page: Page, mode: string) => { const p = await saved(page, 'progress'); expect(p.stats['word-wizard']).toMatchObject({ played: 2, won: 1 }); expect(p.seen).toContain(`word:${mode}`); await noOverflow(page); };

test('words: links', async ({ page }) => {
  const errors = watchErrors(page);
  await word(page, 'association');
  await noOverflow(page);
  await tapTargets(page);
  const route = (await peek(page, /gone: (.+)\./)).split(' → ');
  await word(page, 'association');
  // A decoy costs a move and explains itself; the offered good links always reach the target.
  for (let i = 0; i < 6; i++) {
    const before = await page.getByRole('list', { name: 'Your links' }).getByRole('listitem').allTextContents();
    const target = route[route.length - 1];
    const tiles = page.locator('main .grid .option:not([disabled])');
    const names = await tiles.allTextContents();
    const want = names.find((n) => n === target) ?? names.find((n) => route.includes(n) && !before.includes(n)) ?? names[0];
    await tiles.filter({ hasText: new RegExp(`^${want}$`) }).first().click();
    if (await page.getByRole('heading', { name: /Linked!|Shortest way|Out of moves/ }).isVisible().catch(() => false)) break;
  }
  await expect(page.getByRole('heading', { name: /Linked!|Shortest way|Out of moves/ })).toBeVisible();
  expect((await saved(page, 'progress')).stats['word-wizard'].played).toBe(2);
  expect(errors).toEqual([]);
});

test('words: ladder, rejecting bad steps and climbing with hints', async ({ page }) => {
  await word(page, 'ladder');
  const path = (await peek(page, /One way: (.+)\./)).split(' → ');
  await word(page, 'ladder');
  await tapTargets(page);
  await type(page, path[path.length - 1]);
  await expect(page.getByText(/Change exactly one letter|isn’t in the dictionary/)).toBeVisible();
  for (let i = 0; i < path[0].length; i++) await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: /^Hint/ }).click();
  await expect(page.getByText(/Try “[A-Z]+” next/)).toBeVisible();
  for (const w of path.slice(1)) await type(page, w);
  await expect(page.getByRole('heading', { name: 'Straight to the top!' })).toBeVisible();
  await wonOnce(page, 'ladder');
  expect((await saved(page, 'progress')).achievements['on-par']).toBeTruthy();
});

test('words: guess, with a wrong guess earning a clue', async ({ page }) => {
  await word(page, 'guess');
  const w = await peek(page, /word was “(.+)”/);
  await word(page, 'guess');
  await page.getByLabel('Your guess').fill('zebra crossing');
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await expect(page.getByRole('list', { name: 'Clues' }).getByRole('listitem')).toHaveCount(2);
  await page.getByLabel('Your guess').fill(w);
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Got it!' })).toBeVisible();
  await wonOnce(page, 'guess');
});

test('words: category', async ({ page }) => {
  await word(page, 'category', 1);
  const list = (await peek(page, /also have said: (.+)\./)).split(', ');
  await word(page, 'category', 1);
  await page.getByLabel('Your answer').fill('qqqq');
  await page.getByLabel('Your answer').press('Enter');
  await expect(page.getByText('isn’t on our list')).toBeVisible();
  for (const w of [...list, list[0]]) { await page.getByLabel('Your answer').fill(w); await page.getByLabel('Your answer').press('Enter'); }
  await expect(page.getByText(/already said/)).toBeVisible();
  await noOverflow(page);
  await page.getByRole('button', { name: 'Finish here' }).click();
  await expect(page.getByRole('heading', { name: 'What a list!' })).toBeVisible();
  await wonOnce(page, 'category');
});

test('words: hidden word', async ({ page }) => {
  await word(page, 'hidden', 5);
  const w = await peek(page, /word was “(.+)”/);
  await word(page, 'hidden', 5);
  await noOverflow(page);
  await tapTargets(page);
  await type(page, 'zzzzz');
  await expect(page.getByText('isn’t in the dictionary')).toBeVisible();
  for (let i = 0; i < 5; i++) await page.getByRole('button', { name: 'Delete' }).click();
  await type(page, w === 'crane' ? 'slate' : 'crane');
  await type(page, w);
  await expect(page.getByRole('heading', { name: 'Two tries!' })).toBeVisible();
  await wonOnce(page, 'hidden');
});

test('words: all five modes start from the menu, and time can run out', async ({ page }) => {
  await page.clock.install();
  await page.goto('/word-wizard');
  await page.getByRole('radio', { name: 'Blitz' }).click();
  for (const name of ['Word Links', 'Word Ladder', 'Guess the Word', 'Category Rush', 'Hidden Word']) {
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await page.clock.runFor(130_000);
    await expect(page.getByRole('heading', { name: /Out of time|Nearly there/ })).toBeVisible();
    await page.getByRole('button', { name: 'Change game' }).click();
  }
  expect((await saved(page, 'progress')).stats['word-wizard']).toMatchObject({ played: 5, won: 0 });
});

/* ---------- The Story Never Ends ---------- */

async function readToTheEnd(page: Page, pick = 0) {
  for (let i = 0; i < 10; i++) {
    const s = await saved(page, 'save:story');
    if (s.ending) break;
    const options = page.locator('article .option');
    await expect(options.first()).toBeVisible();
    const n = await options.count();
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(4);
    await options.nth(Math.min(pick, n - 1)).click();
    await expect.poll(async () => (await saved(page, 'save:story')).beats[s.beats.length - 1].choice).toBeTruthy();
    if ((await saved(page, 'save:story')).ending) break;
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect.poll(async () => (await saved(page, 'save:story')).beats.length).toBe(s.beats.length + 1);
    await expect(page.locator('article')).toHaveCount(1);
    await noOverflow(page);
  }
}

for (const [i, genre] of ['Mystery', 'Romance', 'Fantasy', 'Adventure', 'Comedy', 'Thriller', 'Science fiction', 'Psychological suspense'].entries())
  test(`story: ${genre} reaches an ending`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/endless-story');
    await page.getByRole('button', { name: new RegExp(`^${genre}`) }).click();
    await readToTheEnd(page, i % 3);
    const s = await saved(page, 'save:story');
    await expect(page.locator('main section').getByRole('heading', { name: s.ending.title, exact: true })).toBeVisible();
    expect((await saved(page, 'progress')).achievements['story-explorer']).toBeTruthy();
    expect(errors).toEqual([]);
  });

test('story: saves mid-way, resumes after leaving, and continues into chapter two', async ({ page }) => {
  await page.goto('/endless-story');
  await page.getByRole('button', { name: /^Fantasy/ }).click();
  await page.locator('article .option').first().click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect.poll(async () => (await saved(page, 'save:story')).beats.length).toBe(2);
  const before = await saved(page, 'save:story');
  await page.goto('/');
  await page.goto('/endless-story');
  await expect(page.getByRole('heading', { name: before.title })).toBeVisible();
  expect(await saved(page, 'save:story')).toEqual(before);
  await page.getByRole('button', { name: 'The story so far' }).click();
  await expect(dialog(page).getByText(before.beats[0].choice.replace(/\*/g, '').slice(0, 24))).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Other stories' }).click();
  await page.getByRole('button', { name: /^Comedy/ }).click();
  await expect(dialog(page).getByText('isn’t finished')).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Keep reading' }).click();
  await readToTheEnd(page);
  await page.getByRole('button', { name: 'Begin chapter 2' }).click();
  await page.getByRole('button', { name: /^Comedy/ }).click();
  await expect(page.getByText('Comedy, chapter 2')).toBeVisible();
  expect((await saved(page, 'save:story')).cast.A.first).toBe(before.cast.A.first);
});
