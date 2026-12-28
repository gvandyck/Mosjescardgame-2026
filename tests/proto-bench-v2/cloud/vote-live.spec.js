// Nice or Ice online (28 Dec 2026): real accounts on the Firebase emulator, the real rules. Your votes become one document, another
// device picks them up, and last week's votes of everyone make the results. Run: npm run test:bench-cloud
import { test, expect } from '@playwright/test';
import { URL, DOCS, OWNER, wipe, join, plant } from './emu.js';

const open = [];
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });
test.beforeEach(({ request }) => wipe(request));

test('votes go online, come back on another device, and last week has a winner', async ({ browser, request }) => {
  const a = await join(browser, open, 'gandoe@test.nl', 'Gandoe');
  await a.addLocatorHandler(a.locator('.gift-pop'), () => a.keyboard.press('Escape'), { noWaitAfter: true });
  const [round, uid] = await a.evaluate(() => [MosjesVoteRules.round(MarketService.now()), MosjesSave.cloud.uid()]);
  const doc = async () => { const r = await request.get(DOCS + '/cardVotes/' + round + '/by/' + uid, { headers: OWNER }); return r.ok() ? (await r.json()).fields : null; };
  const count = (f, k) => ((f && f[k].arrayValue.values) || []).length;

  await a.locator('#screen [data-vote-open]').click();
  await a.locator('[data-vote=nice]').click();
  await a.locator('[data-vote=nice]').click();
  await a.locator('[data-vote=ice]').click();
  expect(await doc()).toBe(null);   // many swipes, one write
  await a.keyboard.press('Escape');
  await expect.poll(async () => { const f = await doc(); return [count(f, 'nice'), count(f, 'ice')]; }).toEqual([2, 1]);

  /* Another device: nothing stored here yet. And two friends voted last week. */
  for (const [who, ice] of [['coert', []], ['michelle', ['gandoe-destroyer']]]) await plant(request, 'cardVotes/' + (round - 1) + '/by/' + who, { nice: ['ming-natural'], ice: ['kannetje-melk', ...ice], at: 1 });
  await a.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mosjes.bench.votes.')).forEach((k) => localStorage.removeItem(k)));
  await a.goto(URL);
  await a.reload();
  await a.locator('#screen [data-vote-open]', { hasText: 'results' }).click({ timeout: 30000 });
  await expect(a.locator('.vote-win[data-side=nice] [data-place="1"]')).toHaveAttribute('data-id', 'ming-natural');
  await expect(a.locator('.vote-win[data-side=ice] [data-place="1"]')).toHaveAttribute('data-id', 'kannetje-melk');
  await a.locator('[data-vote-view=vote]').click();
  await expect(a.locator('.vote-n')).toHaveText(/^3 \//);
  expect(a.errors).toEqual([]);
});
