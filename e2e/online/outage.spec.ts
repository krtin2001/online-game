import { expect, test } from '@playwright/test';
import { join, members, openRoom } from './players';

test('a dropped connection says so, then recovers', async ({ browser, request }) => {
  const a = await join(browser, 'Ada'), b = await join(browser, 'Ben');
  const { link } = await openRoom(a.page);
  await b.page.goto(link); await expect(members(a.page)).toHaveCount(2);
  await b.ctx.setOffline(true);
  await b.page.evaluate(() => 0);
  await request.get('http://localhost:54399/drop');
  await expect(b.page.getByText('Connection lost. Trying to get back.')).toBeVisible({ timeout: 15_000 });
  await b.ctx.setOffline(false);
  await expect(b.page.getByText('Connection lost. Trying to get back.')).toHaveCount(0, { timeout: 30_000 });
  await expect(members(a.page)).toHaveCount(2, { timeout: 20_000 });
  await expect(members(b.page)).toHaveCount(2);
  await a.ctx.close(); await b.ctx.close();
});
