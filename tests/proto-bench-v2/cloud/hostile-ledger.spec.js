// The "Coins dev" panel reads every player's coin totals, and every player writes their own (security fixes, 8 Dec 2026).
// A planted total must show as nothing, never as page content in the owner's game. Emulator only.
import { test, expect } from '@playwright/test';
import { wipe, plant, join, go, pwned } from './emu.js';

const open = [];
test.beforeEach(async ({ request }) => { await wipe(request); });
test.afterEach(async () => { await Promise.all(open.splice(0).map((c) => c.close())); });

/* Page content that would run a script even with the page's "no onclick/onerror" rule. */
const FRAME = '<iframe srcdoc="<script>(parent.__pwned=parent.__pwned||[]).push(1)</script>"></iframe>';

/* Written from the player's own browser, so the database rules accept it. */
async function writeTotals(page, name, entry, reason) {
  await page.evaluate(async ([n, e, r]) => {
    const a = MosjesSave.cloud.api(), day = MosjesLedger.day(Date.now());
    await a.fs.setDoc(a.fs.doc(a.db, 'ledgerTotals', MosjesSave.cloud.uid()),
      { name: n, updatedAt: Date.now(), days: { [day]: e && { in: e, out: e, by: { [r]: e } } } });
  }, [name, entry, reason]);
}

async function ownerOpensEveryone(browser, request) {
  await plant(request, 'allowlist/boss@test.com', { admin: false });
  const boss = await join(browser, open, 'boss@test.com', 'Boss');
  await boss.evaluate(() => localStorage.setItem('mosjes.market.dev', '1'));
  await go(boss, 'store');
  await boss.locator('[data-coin=open]').click();
  await boss.locator('[data-coin=all]').click();
  return boss;
}
async function player(browser, email, name, entry) {
  const page = await join(browser, open, email, name);
  await writeTotals(page, name, entry, 'win');
  await open.pop().close();
}

test('a player cannot put page content in the owner’s Coins dev panel', async ({ browser, request }) => {
  await player(browser, 'mal@test.com', 'Mal', FRAME);
  const boss = await ownerOpensEveryone(browser, request);
  const panel = boss.locator('#coin-dev');
  await expect(panel).toContainText('Mal');
  await boss.waitForTimeout(500);
  expect(await pwned(boss)).toEqual([]);
  await expect(panel.locator('iframe, img')).toHaveCount(0);
  await expect(panel).toContainText('Mal +0 · −0');
});

test('one broken day does not hide everyone’s totals', async ({ browser, request }) => {
  await player(browser, 'nul@test.com', 'Nul', null);
  await player(browser, 'pia@test.com', 'Pia', 40);
  const boss = await ownerOpensEveryone(browser, request);
  const panel = boss.locator('#coin-dev');
  await expect(panel).toContainText('Pia +40 · −40');
  await expect(panel).toContainText('Nul +0 · −0');
});
