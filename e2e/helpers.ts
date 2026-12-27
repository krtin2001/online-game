import { expect, type Page } from '@playwright/test';

/** Reads what the app itself has saved, exactly as a refresh would. */
export const saved = <T = any>(page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(`playroom:v1:${k}`) ?? 'null'), key) as Promise<T>;

export async function noOverflow(page: Page) {
  // The page clips sideways overflow, so look for content that has been pushed out of view instead.
  const find = () => page.evaluate(() => {
    const scrolls = (e: Element | null): boolean => !!e && (/auto|scroll/.test(getComputedStyle(e).overflowX) || scrolls(e.parentElement));
    return [...document.querySelectorAll('#root *, [role=dialog] *')].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && !e.closest('svg:not(:root) *') && (r.right > innerWidth + 1 || r.left < -1) && !scrolls(e.parentElement);
    }).map((e) => `${e.tagName}.${String(e.getAttribute('class')).slice(0, 60)}`);
  });
  await expect.poll(find, { message: 'content pushed off the side', timeout: 3000 }).toEqual([]);
}
/** Visible, enabled controls should be comfortable to tap. */
export async function tapTargets(page: Page) {
  const small = await page.evaluate(() => [...document.querySelectorAll('button,a[href]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && (r.height < 40 || r.width < 28); }).map((e) => `${e.textContent?.slice(0, 30)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`));
  expect(small).toEqual([]);
}
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}
export const dialog = (page: Page) => page.getByRole('dialog');
export const played = async (page: Page, game: string) => (await saved(page, 'progress'))?.stats[game].played ?? 0;
