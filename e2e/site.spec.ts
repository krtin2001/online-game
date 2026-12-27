import { expect, test } from '@playwright/test';
import { dialog, noOverflow, saved, tapTargets, watchErrors } from './helpers';

const GAMES = ['The Mystery Room', 'Word Wizard', 'Pattern Breaker', 'Escape the Room', 'The Story Never Ends', 'Raft Rumble'];

test('home shows everything a first-time visitor needs', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to The Playroom!');
  await expect(page.getByText('Six games. Endless adventures.')).toBeVisible();
  for (const g of GAMES) await expect(page.getByRole('link', { name: `Play ${g}` })).toBeVisible();
  await expect(page.getByText('Level 1', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Badges' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recently played' })).toBeVisible();
  await noOverflow(page);
  await tapTargets(page);
  expect(errors).toEqual([]);
});

test('every card opens its game, and back returns home', async ({ page }) => {
  await page.goto('/');
  for (const g of GAMES) {
    await page.getByRole('link', { name: `Play ${g}` }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(g);
    await noOverflow(page);
    await tapTargets(page);
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to The Playroom!');
  }
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(GAMES[GAMES.length - 1]);
});

test('random opens a game', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play Something Random' }).click();
  await expect(page).toHaveURL(/\/(mystery-room|word-wizard|pattern-breaker|escape-room|endless-story|raft-rumble)$/);
});

test('deep links survive a refresh, and unknown addresses go home', async ({ page }) => {
  await page.goto('/trophies');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Wardrobe' })).toBeVisible();
  await noOverflow(page);
  await tapTargets(page);
  await page.goto('/no-such-room');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to The Playroom!');
});

test('settings persist; sound is off until asked for; locked cosmetics stay locked', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await dialog(page).getByRole('radio', { name: 'On', exact: true }).click();
  await dialog(page).getByRole('radio', { name: 'Reduced' }).click();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Turn sound off' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
  await page.goto('/trophies');
  await expect(page.getByRole('button', { name: /Level 10/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Clover' }).click();
  expect((await saved(page, 'settings')).avatar).toBe('bunny');
});

test('levels unlock colours, and erasing progress really erases it', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('playroom:v1:progress', JSON.stringify({ xp: 4000 })));
  await page.goto('/trophies');
  await page.getByRole('button', { name: 'Dusk' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dusk');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dusk');
  // The theme has to reach the page itself, not just the attribute.
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(34, 22, 51)');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.getByRole('button', { name: 'Settings' }).click();
  await dialog(page).getByRole('button', { name: 'Erase my progress' }).click();
  await dialog(page).getByRole('button', { name: 'Erase everything' }).click();
  await expect(page.getByText('Level 1', { exact: true })).toBeVisible();
  expect(await saved(page, 'progress')).toBeNull();
});

test('damaged saved data doesn’t stop the site opening', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { localStorage.setItem('playroom:v1:progress', '{oops'); localStorage.setItem('playroom:v1:save:mystery', 'nonsense'); });
  await page.reload();
  await expect(page.getByText('Level 1', { exact: true })).toBeVisible();
  await page.goto('/mystery-room');
  await expect(page.getByRole('button', { name: 'Open a case' })).toBeVisible();
});

test('the daily challenge starts straight from home', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href*="seed=daily-"]').click();
  await expect(page).toHaveURL(/\/(mystery-room|word-wizard|pattern-breaker|escape-room)$/);
  await expect(page.getByText('Difficulty', { exact: true })).toHaveCount(0);
});
