import { type Browser, type BrowserContext, expect, type Page } from '@playwright/test';
import { watchErrors } from '../helpers';

/** What each browser believes about the race, read from the running game. */
export const race = (p: Page) => p.evaluate(() => {
  const s = (window as any).__raft; if (!s) return null;
  return { t: s.view.t as number, phase: s.view.phase as string, me: s.me as number, host: s.hosting as boolean, x: s.view.raft.x as number, z: s.view.raft.z as number, s: s.view.raft.s as number, players: s.view.players.map((q: any) => ({ x: q.x - s.view.raft.x, z: q.z - s.view.raft.z, mode: q.mode, farts: q.farts })), lag: s.lag as number };
});
export const members = (p: Page) => p.getByTestId('member');

export interface Player { page: Page; ctx: BrowserContext; errors: string[] }
/** A separate person: own browser context, own storage, own connection. */
export async function join(browser: Browser, name: string, opts: Parameters<Browser['newContext']>[0] = {}): Promise<Player> {
  const ctx = await browser.newContext({ baseURL: 'http://localhost:54399', viewport: { width: 640, height: 480 }, ...opts });
  const page = await ctx.newPage();
  await page.addInitScript((n) => { if (!localStorage.getItem('playroom:v1:raft:profile')) localStorage.setItem('playroom:v1:raft:profile', JSON.stringify({ name: n, char: n.length % 8, colour: 0, hat: 0 })); }, name);
  return { page, ctx, errors: watchErrors(page) };
}
export async function openRoom(p: Page) {
  await p.goto('/raft-rumble');
  await p.getByRole('button', { name: /Play with friends/ }).click();
  await p.getByRole('button', { name: 'Create a room' }).click();
  const code = await p.getByTestId('room-code').textContent();
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  await expect(p).toHaveURL(new RegExp(`/raft-rumble\\?room=${code}$`));
  return { code: code!, link: p.url() };
}
export const running = (p: Page) => expect.poll(async () => (await race(p))?.phase, { timeout: 30_000 }).toBe('run');
