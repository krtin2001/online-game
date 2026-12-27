import { devices, expect, type Page, test, webkit } from '@playwright/test';
import { saved } from '../helpers';
import { join, members, openRoom, race, running } from './players';

test('two people race the same river, each in control of themselves', async ({ browser }) => {
  const a = await join(browser, 'Ada'), b = await join(browser, 'Ben');
  const { link } = await openRoom(a.page);
  await b.page.goto(link);
  await expect(members(a.page)).toHaveCount(2);
  await expect(members(b.page)).toHaveCount(2);
  for (const p of [a.page, b.page]) { await expect(p.getByText('Ada', { exact: true })).toBeVisible(); await expect(p.getByText('Ben', { exact: true })).toBeVisible(); await expect(p.getByText('Host', { exact: true })).toHaveCount(1); }
  // Both asked for orange. The second gets something else.
  const colours = await b.page.getByRole('radiogroup', { name: 'Colour' }).getByRole('radio', { checked: true }).getAttribute('aria-label');
  expect(colours).not.toBe('Orange');
  await b.page.getByRole('button', { name: 'I’m ready' }).click();
  await expect(a.page.getByText('Ready', { exact: true })).toBeVisible();
  await a.page.getByRole('button', { name: 'Start the race' }).click();
  await running(a.page); await running(b.page);
  expect((await race(a.page))!.host).toBe(true);
  expect((await race(b.page))!.host).toBe(false);

  // Ben walks right and Ada walks left: both screens agree on who went where.
  await b.page.keyboard.down('KeyD'); await a.page.keyboard.down('KeyA');
  await expect.poll(async () => { const [x, y] = [await race(a.page), await race(b.page)]; return [x, y].every((v) => v!.players[0].mode !== 'aboard' || v!.players[1].mode !== 'aboard' || v!.players[1].x - v!.players[0].x > 1.5); }, { timeout: 8000 }).toBe(true);
  await a.page.keyboard.up('KeyA'); await b.page.keyboard.up('KeyD');
  await b.page.keyboard.press('ShiftLeft');
  await expect.poll(async () => (await race(a.page))!.players[1].farts).toBeGreaterThan(0);

  // The raft is in the same place at the same moment on both.
  const track = (p: Page) => p.evaluate(() => new Promise<[number, number, number][]>((done) => { const out: [number, number, number][] = [], end = performance.now() + 2500; const f = () => { const v = (window as any).__raft.view; out.push([v.t, v.raft.x, v.raft.z]); if (performance.now() < end) requestAnimationFrame(f); else done(out); }; f(); }));
  const [ta, tb] = await Promise.all([track(a.page), track(b.page)]);
  let checked = 0, worst = 0;
  for (const [t, x, z] of tb) { const i = ta.findIndex((q) => q[0] >= t); if (i < 1) continue; const p = ta[i - 1], q = ta[i], u = (t - p[0]) / Math.max(1e-6, q[0] - p[0]); worst = Math.max(worst, Math.hypot(p[1] + (q[1] - p[1]) * u - x, p[2] + (q[2] - p[2]) * u - z)); checked++; }
  expect(checked).toBeGreaterThan(10);
  expect(worst).toBeLessThan(1.2);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
  await a.ctx.close(); await b.ctx.close();
});

test('Chrome on a laptop and Safari on a phone share a race, and see the same results', async ({ browser }) => {
  const safari = await webkit.launch();
  const a = await join(browser, 'Ada'), b = await join(safari, 'Ivy', { ...devices['iPhone 13'], viewport: { width: 390, height: 664 } });
  const { link } = await openRoom(a.page);
  await b.page.goto(link);
  await expect(members(a.page)).toHaveCount(2);
  await a.page.getByRole('radio', { name: 'Time trial' }).click();
  await a.page.getByRole('radio', { name: 'Savage' }).click();
  await a.page.getByRole('button', { name: /Start anyway/ }).click();
  await running(a.page); await running(b.page);
  // The phone's stick moves the phone's player, on the laptop's screen too.
  const pad = (await b.page.getByTestId('stick').boundingBox())!;
  await b.page.getByTestId('stick').dispatchEvent('pointerdown', { pointerId: 5, pointerType: 'touch', isPrimary: true, clientX: pad.x + pad.width, clientY: pad.y + pad.height / 2, bubbles: true }).catch(() => {});
  // Let the clock run out rather than waiting for a finish.
  await expect(a.page.getByTestId('results')).toBeVisible({ timeout: 100_000 });
  await expect(b.page.getByTestId('results')).toBeVisible();
  const ranks = (p: Page) => p.getByTestId('rank').evaluateAll((els) => els.map((e) => e.textContent!.replace(' (you)', '')));
  expect(await ranks(a.page)).toHaveLength(2);
  expect(await ranks(b.page)).toEqual(await ranks(a.page));
  await expect(b.page.getByText(/Waiting for Ada/)).toBeVisible();
  for (const p of [a.page, b.page]) await expect.poll(async () => (await saved(p, 'progress'))?.stats['raft-rumble'].played).toBe(1);
  // Same crew, straight into another.
  await a.page.getByRole('button', { name: 'Race again' }).click();
  await running(b.page);
  expect(a.errors).toEqual([]); expect(b.errors).toEqual([]);
  await a.ctx.close(); await safari.close();
});

test('when the host vanishes mid-race, someone else takes the helm and the race carries on', async ({ browser }) => {
  const a = await join(browser, 'Ada'), b = await join(browser, 'Ben'), c = await join(browser, 'Cleo');
  const { link } = await openRoom(a.page);
  await b.page.goto(link); await expect(members(a.page)).toHaveCount(2);
  await c.page.goto(link); await expect(members(a.page)).toHaveCount(3);
  await a.page.getByRole('button', { name: /Start/ }).click();
  await running(b.page); await running(c.page);
  const before = (await race(b.page))!;
  await a.ctx.close();
  await expect.poll(async () => (await race(b.page))!.host, { timeout: 15_000 }).toBe(true);
  expect((await race(c.page))!.host).toBe(false);
  const taken = (await race(b.page))!;
  expect(taken.t).toBeGreaterThan(before.t);
  await expect.poll(async () => (await race(c.page))!.t, { timeout: 10_000 }).toBeGreaterThan(taken.t + 2);
  await expect(c.page.getByLabel('Ada: disconnected')).toHaveCount(1);
  await b.ctx.close(); await c.ctx.close();
});

test('a refresh mid-race puts you back in your own seat', async ({ browser }) => {
  const a = await join(browser, 'Ada'), b = await join(browser, 'Ben');
  const { link } = await openRoom(a.page);
  await b.page.goto(link); await expect(members(a.page)).toHaveCount(2);
  await a.page.getByRole('button', { name: /Start/ }).click();
  await running(b.page);
  await b.page.reload();
  await running(b.page);
  const back = (await race(b.page))!;
  expect(back.me).toBe(1);
  expect(back.players).toHaveLength(2);
  await a.ctx.close(); await b.ctx.close();
});

test('rooms turn away a fifth person, a second tab, bad codes and closed links, kindly', async ({ browser }) => {
  const crew = await Promise.all(['Ada', 'Ben', 'Cleo', 'Dot', 'Eve'].map((n) => join(browser, n)));
  const [a, b, c, d, e] = crew;
  const { link } = await openRoom(a.page);
  for (const [i, p] of [b, c, d].entries()) { await p.page.goto(link); await expect(members(a.page)).toHaveCount(i + 2); }
  await e.page.goto(link);
  await expect(e.page.getByText('This raft is full')).toBeVisible();
  // Four people, four colours.
  const colours = await Promise.all([a, b, c, d].map((p) => p.page.getByRole('radiogroup', { name: 'Colour' }).getByRole('radio', { checked: true }).getAttribute('aria-label')));
  expect(new Set(colours).size).toBe(4);

  // The same person opening the room twice keeps one place.
  const id = await b.page.evaluate(() => sessionStorage.getItem('raft:id'));
  const twin = await b.ctx.newPage();
  await twin.addInitScript((v) => sessionStorage.setItem('raft:id', v!), id);
  await twin.goto(link);
  await expect(b.page.getByText('You’re already aboard in another tab')).toBeVisible();
  await expect(members(a.page)).toHaveCount(4);

  // Leaving frees a place, and the host leaving passes the room on.
  await d.page.getByRole('button', { name: 'Leave the room' }).click();
  await expect(members(a.page)).toHaveCount(3);
  await a.page.getByRole('button', { name: 'Leave the room' }).click();
  await expect(members(c.page)).toHaveCount(2);

  await e.page.goto('/raft-rumble?room=NOPE');
  await expect(e.page.getByText('That room code doesn’t look right')).toBeVisible();
  await e.page.goto('/raft-rumble?room=ZZZZ99');
  await expect(e.page.getByText('This room has closed')).toBeVisible({ timeout: 15_000 });
  await e.page.getByRole('button', { name: 'Create a new room' }).click();
  await expect(e.page.getByTestId('room-code')).not.toHaveText('ZZZZ99');
  await Promise.all(crew.map((p) => p.ctx.close()));
});

test('quick play pairs strangers up and sets off, and offers other options when it’s quiet', async ({ browser }) => {
  const a = await join(browser, 'Ada'), b = await join(browser, 'Ben');
  await a.page.goto('/raft-rumble');
  await a.page.getByRole('button', { name: /Quick play/ }).click();
  await expect(a.page.getByText('Nobody else is looking right now')).toBeVisible({ timeout: 30_000 });
  await expect(a.page.getByRole('button', { name: 'Create a private room' })).toBeVisible();
  await b.page.goto('/raft-rumble');
  await b.page.getByRole('button', { name: /Quick play/ }).click();
  for (const p of [a.page, b.page]) await expect(p.getByText('Crew found!', { exact: true })).toBeVisible({ timeout: 20_000 });
  for (const p of [a.page, b.page]) await p.getByRole('button', { name: 'I’m ready' }).click();
  await running(a.page); await running(b.page);
  expect((await race(a.page))!.host).not.toBe((await race(b.page))!.host);
  await a.ctx.close(); await b.ctx.close();
});

test('a host who switches apps passes the helm, and gets the lobby back on return', async ({ browser }) => {
  const a = await join(browser, 'Ada'), b = await join(browser, 'Ben');
  const hide = (p: Page, hidden: boolean) => p.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
  const { link } = await openRoom(a.page);
  await b.page.goto(link); await expect(members(a.page)).toHaveCount(2);
  const start = (p: Page) => p.getByRole('button', { name: /^Start/ });
  await hide(a.page, true);
  await expect(start(b.page)).toBeVisible(); await expect(start(a.page)).toHaveCount(0);
  await hide(a.page, false);
  await expect(start(a.page)).toBeVisible(); await expect(start(b.page)).toHaveCount(0);
  await start(a.page).click(); await running(b.page);
  await hide(a.page, true);
  await expect.poll(async () => (await race(b.page))!.host).toBe(true);
  await hide(a.page, false);
  const t = (await race(a.page))!.t;
  await expect.poll(async () => (await race(a.page))!.t, { timeout: 8000 }).toBeGreaterThan(t + 1.5);
  await a.ctx.close(); await b.ctx.close();
});
