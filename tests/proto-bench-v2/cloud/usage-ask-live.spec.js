// "Pay as you go?" online (31 Dec 2026: the brake closed the game and Gandalf did not see the question): the admin's own game on
// the emulator with the real rules. His admin switch was off, and then nothing asked him. A player may not read or answer it.
import { test, expect } from '@playwright/test';
import { wipe, plant, join, DOCS, OWNER } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { while (open.length) await open.pop().close(); });

for (const admin of [true, false]) test('the owner gets the question while the game is closed, and Yes is saved (admin switch ' + (admin ? 'on' : 'off') + ')', async ({ browser, request }) => {
  await plant(request, 'allowlist/gandalf@test.nl', { admin });
  const page = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  await plant(request, 'site/status', { closed: true, brake: true });
  await plant(request, 'site/usage', { at: Date.now(), day: '2026-12-30', alert: true, title: 'Writes passed the free amount for today', lines: [], ask: { day: '2026-12-30', level: 1, opens: Date.now() + 3600000 } });
  await page.reload();
  const box = page.locator('.mk-confirm[data-uw]');
  await expect(box.locator('h3')).toHaveText('Pay as you go?', { timeout: 30000 });
  await box.locator('[data-c=yes]').click();
  await expect.poll(async () => (await request.get(DOCS + '/site/brake', { headers: OWNER })).status()).toBe(200);
  const f = (await (await request.get(DOCS + '/site/brake', { headers: OWNER })).json()).fields;
  expect([f.day.stringValue, f.allow.booleanValue, +f.level.integerValue]).toEqual(['2026-12-30', true, 1]);
  expect(page.errors).toEqual([]);
});

test('a player gets no question and may not answer it', async ({ browser, request }) => {
  const page = await join(browser, open, 'coert@test.nl', 'Coert');
  await plant(request, 'site/usage', { at: Date.now(), day: '2026-12-30', alert: true, title: 'x', lines: [], ask: { day: '2026-12-30', level: 1, opens: Date.now() + 3600000 } });
  const tried = await page.evaluate(async () => {
    const a = MosjesSave.cloud.api(), code = (p) => p.then(() => 'ok', (e) => e.code);
    return [await code(a.fs.getDoc(a.fs.doc(a.db, 'site/usage'))), await code(a.fs.setDoc(a.fs.doc(a.db, 'site/brake'), { day: '2026-12-30', allow: true, level: 1, at: 1 }))];
  });
  expect(tried).toEqual(['permission-denied', 'permission-denied']);
  await page.waitForTimeout(3000);
  await expect(page.locator('.mk-confirm[data-uw], #usage-watch')).toHaveCount(0);
});

/* The counter at the bottom of the owner's menu (js/app/me-admin.js, 31 Dec 2026): the same document, the same rule. */
test('the owner sees the Firebase counts in the menu, also with the admin switch off, and new counts come in by themselves', async ({ browser, request }) => {
  await plant(request, 'allowlist/gandalf@test.nl', { admin: false });
  const usage = (reads) => plant(request, 'site/usage', { at: Date.now(), day: '2026-12-30', alert: false, title: '', lines: [], ask: null,
    today: { reads, writes: 1200, deletes: 0 }, free: { reads: 50000, writes: 20000, deletes: 20000 } });
  await usage(29104);
  const page = await join(browser, open, 'gandalf@test.nl', 'Gandalf');
  await page.locator('[data-me-menu]:visible').first().click();
  await expect(page.locator('#me-usage')).toContainText('29.104 of 50.000 free', { timeout: 30000 });
  await usage(30500);
  await expect(page.locator('#me-usage')).toContainText('30.500 of 50.000 free');
  expect(page.errors).toEqual([]);
});
