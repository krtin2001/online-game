import { expect, type Page, test } from '@playwright/test';
import { dialog, noOverflow, played, saved, tapTargets, watchErrors } from './helpers';

const view = (p: Page) => p.evaluate(() => { const s = (window as any).__raft; if (!s) return null; const v = s.view, q = v.players[s.me]; return { t: v.t as number, phase: v.phase as string, s: v.raft.s as number, x: q.x - v.raft.x, y: q.y - v.raft.y, mode: q.mode as string, farts: q.farts as number, falls: q.falls as number, cp: v.cp as number }; });
/** Reach into the running race. Only for getting somewhere quickly; the game does the rest. */
const poke = (p: Page, code: string) => p.evaluate((c) => { const s = (window as any).__raft; new Function('sim', 'st', c)(s.sim, s.sim.state); }, code);
async function launch(page: Page, kind?: string) {
  await page.goto('/raft-rumble');
  await page.getByRole('button', { name: /Solo adventure/ }).click();
  if (kind) await page.getByRole('radio', { name: new RegExp(kind) }).click();
  await page.getByRole('radio', { name: 'None' }).click();
  await page.getByRole('button', { name: 'Launch the raft' }).click();
  await expect.poll(async () => (await view(page))?.phase, { timeout: 30_000 }).toBe('run');
}
/** Drop the raft just short of somewhere. */
const skipTo = (p: Page, where: string) => poke(p, `const s = ${where}, c = sim.course.at(s), r = st.raft, q = st.players[0], ox = q.x - r.x, oz = q.z - r.z; r.x = c.x; r.z = c.z; r.y = c.y; r.s = s; q.x = r.x + ox; q.z = r.z + oz; q.y = r.y + 0.5; st.piece = sim.course.pieces.findIndex((x) => x.to > s);`);

test('raft: the menu, character picker and set-up fit every screen', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/raft-rumble');
  await page.getByRole('textbox', { name: 'Your name' }).fill('Tester');
  await page.getByRole('radio', { name: 'Hopkins' }).click();
  await page.getByRole('radio', { name: 'Red' }).click();
  await page.getByRole('button', { name: 'Next accessory' }).click();
  await noOverflow(page); await tapTargets(page);
  expect(await saved(page, 'raft:profile')).toEqual({ name: 'Tester', char: 2, colour: 6, hat: 1 });
  // Without a Supabase project the online modes say so, and point somewhere useful.
  for (const mode of [/Play with friends/, /Quick play/]) {
    await page.getByRole('button', { name: mode }).click();
    await expect(page.getByTestId('not-connected')).toBeVisible();
    await noOverflow(page); await tapTargets(page);
    await page.getByRole('button', { name: 'Back' }).click();
  }
  await page.getByRole('button', { name: /Solo adventure/ }).click();
  await noOverflow(page); await tapTargets(page);
  expect(errors).toEqual([]);
});

test('raft: controls, falling in, checkpoints, the finish and the results', async ({ page, isMobile, browserName }) => {
  const errors = watchErrors(page);
  await launch(page);
  const start = (await view(page))!;
  if (isMobile) {
    const pad = (await page.getByTestId('stick').boundingBox())!, jump = (await page.getByRole('button', { name: 'Jump' }).boundingBox())!, fart = (await page.getByRole('button', { name: 'Fart boost' }).boundingBox())!, size = page.viewportSize()!;
    // Everything on screen, nothing on top of anything else.
    for (const b of [pad, jump, fart]) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(size.width); expect(b.y + b.height).toBeLessThanOrEqual(size.height); }
    expect(pad.x + pad.width).toBeLessThan(fart.x); expect(fart.x + fart.width).toBeLessThan(jump.x);
    const at = { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: pad.x + pad.width - 6, clientY: pad.y + pad.height / 2 };
    await page.getByTestId('stick').dispatchEvent('pointerdown', at);
    await expect.poll(async () => (await view(page))!.x).toBeGreaterThan(start.x + 1);
    await page.getByTestId('stick').dispatchEvent('pointerup', at);
    await page.getByRole('button', { name: 'Fart boost' }).tap();
  } else {
    await page.keyboard.down('ArrowRight');
    await expect.poll(async () => (await view(page))!.x).toBeGreaterThan(start.x + 1);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('ShiftLeft');
  }
  await expect.poll(async () => (await view(page))!.farts).toBe(1);
  // Watch every frame, because a jump is over in under a second.
  await page.evaluate(() => { const w = window as any; w.__top = 0; const f = () => { const v = w.__raft?.view; if (!v) return; w.__top = Math.max(w.__top, v.players[0].y - v.raft.y); requestAnimationFrame(f); }; f(); });
  if (isMobile) await page.getByRole('button', { name: 'Jump' }).tap(); else await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => (window as any).__top)).toBeGreaterThan(1.1);
  expect((await view(page))!.s).toBeGreaterThan(start.s);

  await poke(page, 'const q = st.players[0]; q.vx = 11; q.vy = 3; q.stun = 1; q.mode = "aboard";');
  await expect.poll(async () => (await view(page))!.falls, { timeout: 8000 }).toBeGreaterThan(0);
  await skipTo(page, 'sim.course.checkpoints[1] - 4');
  await expect.poll(async () => (await view(page))!.cp, { timeout: 15_000 }).toBe(1);
  await skipTo(page, 'sim.course.finish - 5');
  await expect(page.getByTestId('results')).toBeVisible({ timeout: 25_000 });
  await expect(page.getByRole('heading', { name: 'You made it!' })).toBeVisible();
  await noOverflow(page); await tapTargets(page);
  expect(await played(page, 'raft-rumble')).toBe(1);
  const p = await saved(page, 'progress');
  expect(p.achievements['first-splash']).toBeTruthy(); expect(p.xp).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.getByTestId('race')).toBeVisible();
  expect(errors, browserName).toEqual([]);
});

test('raft: pausing really stops the race, and giving up goes back', async ({ page }) => {
  await launch(page, 'Survival');
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(dialog(page)).toBeVisible();
  const a = (await view(page))!.t; await page.waitForTimeout(700); expect((await view(page))!.t).toBeCloseTo(a, 1);
  await dialog(page).getByRole('button', { name: 'Resume' }).click();
  await expect.poll(async () => (await view(page))!.t).toBeGreaterThan(a + 0.5);
  await page.getByRole('button', { name: 'Pause' }).click();
  await dialog(page).getByRole('button', { name: 'Give up' }).click();
  await expect(page.getByRole('button', { name: 'Launch the raft' })).toBeVisible();
  await expect(page.getByTestId('race')).toHaveCount(0);
});

test('raft: test mode puts two players in one window', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a developer tool for wide screens');
  await page.goto('/raft-rumble?test=2');
  const one = page.frameLocator('iframe[title="Player 1"]'), two = page.frameLocator('iframe[title="Player 2"]');
  await expect(one.getByTestId('member')).toHaveCount(2, { timeout: 20_000 });
  await expect(two.getByTestId('member')).toHaveCount(2);
  await one.getByRole('button', { name: /Start/ }).click();
  await expect(one.getByTestId('race')).toHaveAttribute('data-phase', 'run', { timeout: 30_000 });
  await expect(two.getByTestId('race')).toHaveAttribute('data-phase', 'run', { timeout: 30_000 });
});

test('raft: players who saved before this game existed still have a home page', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { const s = { played: 2, won: 1, correct: 1, attempted: 2, best: 90 }; localStorage.setItem('playroom:v1:progress', JSON.stringify({ xp: 300, stats: { 'mystery-room': s, 'word-wizard': s, 'pattern-breaker': s, 'escape-room': s, 'endless-story': s } })); });
  await page.reload();
  await expect(page.getByRole('link', { name: 'Play Raft Rumble' })).toBeVisible();
  await page.goto('/trophies');
  await expect(page.getByRole('row', { name: /Raft Rumble/ })).toBeVisible();
});
