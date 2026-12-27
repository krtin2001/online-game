import { expect, test, type Page } from '@playwright/test';
import { dialog, noOverflow, played, saved, tapTargets, watchErrors } from './helpers';

const close = async (page: Page) => { await dialog(page).getByRole('button', { name: 'Close' }).click(); await expect(dialog(page)).toHaveCount(0); };
const tab = async (page: Page, name: RegExp) => { const t = page.getByRole('tab', { name }); if (await t.isVisible()) await t.click(); };

async function investigate(page: Page, seed: string) {
  await page.goto(`/mystery-room?seed=${seed}&d=5`);
  await page.getByRole('button', { name: 'Start investigating' }).click();
  const { gen } = await saved(page, 'save:mystery');
  const m = gen.challenge;
  for (const s of m.suspects) {
    await tab(page, /Suspects/);
    await page.getByRole('button', { name: `Question ${s.name}` }).click();
    for (const q of [/Where were you/, /Did you notice/, /How do you know/, /Who do you suspect/]) await dialog(page).getByRole('button', { name: q }).click();
    await close(page);
  }
  await tab(page, /Places/);
  const places: string[] = await page.getByRole('region', { name: 'Places' }).getByRole('button').allTextContents();
  for (let i = 0; i < places.length; i++) {
    await page.getByRole('region', { name: 'Places' }).getByRole('button').nth(i).click();
    for (;;) { const b = dialog(page).getByRole('button', { name: 'Look closer' }); if (!(await b.count())) break; const n = await b.count(); await b.first().click(); await expect(b).toHaveCount(n - 1); }
    await close(page);
  }
  const game = await saved(page, 'save:mystery');
  expect(game.found.length, 'all evidence can be found by playing').toBe(m.clues.length);
  return m;
}
const key = (m: any) => m.clues.filter((c: any) => c.kind === 'trait' || (['refute', 'motive'].includes(c.kind) && c.about === m.culpritId)).slice(0, 3);
async function accuse(page: Page, m: any, first: string) {
  await page.getByRole('button', { name: 'Accuse someone' }).click();
  await dialog(page).getByRole('button', { name: first, exact: true }).click();
  for (const c of key(m)) { const b = dialog(page).getByRole('button', { name: c.title, exact: true }); if ((await b.getAttribute('aria-pressed')) === 'false') await b.click(); }
  await dialog(page).getByRole('button', { name: `Accuse ${first}` }).click();
}

test('mystery: full investigation, refresh, confrontation, correct verdict', async ({ page }) => {
  const errors = watchErrors(page);
  const m = await investigate(page, 'e2e-case-1');
  await noOverflow(page);
  await tapTargets(page);
  await page.reload();
  expect((await saved(page, 'save:mystery')).found.length).toBe(m.clues.length);
  const culprit = m.suspects.find((s: any) => s.id === m.culpritId);
  await tab(page, /Suspects/);
  await page.getByRole('button', { name: `Question ${culprit.name}` }).click();
  await dialog(page).getByRole('button', { name: 'Show evidence' }).click();
  await dialog(page).getByRole('button', { name: m.clues.find((c: any) => c.kind === 'refute' && c.about === m.culpritId).title, exact: true }).click();
  await expect(dialog(page).getByText('Their story doesn’t hold')).toBeVisible();
  await noOverflow(page);
  await close(page);
  await accuse(page, m, culprit.first);
  await expect(page.getByRole('heading', { name: 'Case closed' })).toBeVisible();
  await expect(page.getByRole('img', { name: '3 out of 3 stars' })).toBeVisible();
  for (const s of m.suspects.filter((x: any) => x !== culprit)) await expect(page.getByText(`Why not ${s.first}?`)).toBeVisible();
  const p = await saved(page, 'progress');
  expect(p.stats['mystery-room']).toMatchObject({ played: 1, won: 1 });
  expect(p.xp).toBeGreaterThan(50);
  expect(p.achievements['first-case']).toBeTruthy();
  expect(p.achievements['sharp-eye']).toBeTruthy();
  await expect(page.getByText('First Detective Case')).toBeVisible();
  await noOverflow(page);
  await page.goto('/');
  await expect(page.getByText(m.title).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('mystery: two wrong accusations lose the case, hints are limited', async ({ page }) => {
  const m = await investigate(page, 'e2e-case-2');
  await page.getByRole('button', { name: /^Hint/ }).click();
  for (let i = 0; i < m.hints.length; i++) await dialog(page).getByRole('button', { name: /Show/ }).click();
  await expect(dialog(page).getByText('That’s every hint')).toBeVisible();
  await close(page);
  const innocent = m.suspects.filter((s: any) => s.id !== m.culpritId);
  await accuse(page, m, innocent[0].first);
  await expect(dialog(page).getByText('You have one accusation left')).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Back to the case' }).click();
  await page.getByRole('button', { name: 'Accuse someone' }).click();
  await expect(dialog(page).getByRole('button', { name: innocent[0].first, exact: true })).toBeDisabled();
  await close(page);
  await accuse(page, m, innocent[1].first);
  await expect(page.getByRole('heading', { name: 'The culprit got away' })).toBeVisible();
  expect((await saved(page, 'progress')).stats['mystery-room']).toMatchObject({ played: 1, won: 0 });
});

async function escape(page: Page, seed: string, d: number) {
  await page.goto(`/escape-room?seed=${seed}&d=${d}`);
  await dialog(page).getByRole('button', { name: 'Look around' }).click();
  await expect(dialog(page)).toHaveCount(0);
  const g = (await saved(page, 'save:escape')).gen.challenge;
  const state = async () => (await saved(page, 'save:escape')).state;
  const goTo = async (i: number) => { for (let v = (await state()).viewing; v !== i; v += v < i ? 1 : -1) { await page.getByRole('button', { name: v < i ? 'Next room' : 'Previous room' }).click(); await expect(page.getByRole('heading', { name: g.rooms[v < i ? v + 1 : v - 1].name })).toBeVisible(); } };
  const open = async (o: any) => { await goTo(g.rooms.findIndex((r: any) => r.door.id === o.id || r.objects.some((x: any) => x.id === o.id))); await page.locator(`[data-object="${o.id}"]`).click(); await expect(dialog(page)).toBeVisible(); };
  const triedWrong = { code: false, item: false };
  let reloaded = false;
  // Plays like a careful person: only ever uses what has actually been found.
  for (let turn = 0; turn < 120; turn++) {
    const s = await state();
    if (s.escaped) break;
    if (!reloaded && s.searched.length >= 2) { reloaded = true; await page.reload(); expect(await state()).toEqual(s); }
    const recipe = g.recipes.find((r: any) => r.parts.every((p: string) => s.inventory.includes(p)));
    if (recipe) {
      await page.getByRole('complementary', { name: 'Your bag' }).getByRole('button', { name: g.items[recipe.parts[0]].name, exact: true }).click();
      await dialog(page).getByRole('button', { name: g.items[recipe.parts[1]].name, exact: true }).click();
      await expect(dialog(page)).toHaveCount(0);
      continue;
    }
    const all = g.rooms.slice(0, s.room + 1).flatMap((r: any) => [...r.objects, r.door]).filter((o: any) => !s.opened.includes(o.id));
    const byItem = all.find((o: any) => o.lock?.type === 'item' && s.inventory.includes(o.lock.itemId));
    const byCode = all.find((o: any) => o.lock?.type === 'code' && o.lock.clueIds.every((c: string) => s.clues.includes(c)));
    const plain = all.find((o: any) => !o.lock && !s.searched.includes(o.id) && o.prop !== 'door');
    const o = byItem ?? byCode ?? plain;
    expect(o, 'there is always something to do').toBeTruthy();
    await open(o);
    if (o === byItem) {
      const other = s.inventory.find((i: string) => i !== o.lock.itemId);
      if (other && !triedWrong.item) { triedWrong.item = true; await dialog(page).getByRole('button', { name: g.items[other].name, exact: true }).click(); await expect(dialog(page).getByText('doesn’t help here')).toBeVisible(); }
      await dialog(page).getByRole('button', { name: g.items[o.lock.itemId].name, exact: true }).click();
    } else if (o === byCode) {
      const names: any = { U: 'Up', D: 'Down', L: 'Left', R: 'Right' };
      const enter = async (v: string) => {
        for (const ch of v) await dialog(page).getByRole('button', { name: names[ch] && o.lock.input === 'arrows' ? names[ch] : ch, exact: true }).click();
        await dialog(page).getByRole('button', { name: /^Try/ }).click();
      };
      if (!triedWrong.code) { triedWrong.code = true; await enter([...o.lock.answer].map((c) => (o.lock.input === 'digits' ? String((Number(c) + 1) % 10) : o.lock.input === 'arrows' ? 'U' : 'q')).join('')); await expect(dialog(page).getByText('It doesn’t budge')).toBeVisible(); await noOverflow(page); }
      await enter(o.lock.answer);
    }
    await expect.poll(async () => { const n = await state(); return n.searched.length + n.opened.length; }).toBeGreaterThan(s.searched.length + s.opened.length);
    // Opening a door closes its dialog and moves you on; anything else waits for you.
    if (o.prop !== 'door' && !(await state()).escaped) await close(page);
    await expect(dialog(page)).toHaveCount(0);
  }
  await expect(page.getByRole('heading', { name: 'You’re out!' })).toBeVisible();
  return g;
}

for (const [seed, d] of [['e2e-room-1', 3], ['e2e-room-2', 6], ['e2e-room-3', 9]] as const)
  test(`escape: solve a level ${d} room by hand`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    const g = await escape(page, seed, d);
    const p = await saved(page, 'progress');
    expect(p.stats['escape-room']).toMatchObject({ played: 1, won: 1 });
    expect(p.achievements['escape-artist']).toBeTruthy();
    expect(p.achievements.houdini).toBeTruthy();
    expect(p.seen).toContain(`env:${g.envId}`);
    await noOverflow(page);
    expect(errors).toEqual([]);
  });

test('escape: hints lead all the way to the next step', async ({ page }) => {
  await page.goto('/escape-room?seed=e2e-hint&d=4');
  await dialog(page).getByRole('button', { name: 'Look around' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await noOverflow(page);
  await tapTargets(page);
  await page.getByRole('button', { name: /^Hint/ }).last().or(page.getByRole('complementary').getByRole('button', { name: /^Hint/ })).locator('visible=true').first().click();
  for (const b of ['Give me a hint', 'A bit more', 'Just tell me']) await dialog(page).getByRole('button', { name: b }).click();
  await expect(dialog(page).getByRole('listitem')).toHaveCount(3);
  expect((await saved(page, 'save:escape')).hints).toBe(3);
  expect(await played(page, 'escape-room')).toBe(0);
});
