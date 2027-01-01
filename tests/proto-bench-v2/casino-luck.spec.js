// More luck in the ObbyCasino (Gandalf, 1 Jan 2027): five cards win in Zwarte Jaap, and a tie in Punto Banco pays a little.
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
async function open(page, game) {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.clock.install({ time: new Date('2027-01-01T18:00:00+01:00') });
  await page.goto(URL); await page.evaluate(() => { MosjesSave.reset(); localStorage.clear(); MosjesSave.create('Speler'); MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#dashboard'); await page.reload(); await page.evaluate((g) => Shell.go('casino/' + g), game);
  return page.frameLocator('#casino');
}
/* The next cards, in this order. */
const cards = (f, list) => f.locator('#stage').evaluate((_, next) => { Math.random = ((old) => () => (next.length && /ranks\.js|draw/.test(new Error().stack) ? (next.shift() - 0.5) / 13 : old()))(Math.random); }, list);
const coins = (page) => page.evaluate(() => MosjesCasino.wallet.coins());
for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport });
    test('Zwarte Jaap: five cards, not over 21, win at once', async ({ page }) => {
      const f = await open(page, 'blackjack'), go = f.locator('#go'); await expect(go).toContainText('Deal'); const was = await coins(page);
      await cards(f, [2, 3, 10, 10, 4, 5, 2]);                                    // you 2 3, Jeffrey 20
      await go.click(); await expect(go).toContainText('Hit'); for (const n of [9, 14]) { await go.click(); await expect(f.locator('.yours .count')).toHaveText(String(n)); await expect(go).toBeEnabled(); }
      await go.click(); await expect(f.locator('.note')).toHaveText('Five cards, you win'); await expect(f.locator('.yours .pc')).toHaveCount(5); expect(await coins(page)).toBe(was + 20);
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-five-' + name + '.png' });
      expect(page.errors).toEqual([]);
    });
    test('Punto Banco: a tie gives your bet back with 10% extra', async ({ page }) => {
      const f = await open(page, 'punto'), go = f.locator('#go'); await expect(go).toContainText('Deal'); const was = await coins(page);
      await cards(f, [4, 4, 4, 4]); await go.click(); await expect(f.locator('.note')).toHaveText('A tie. Your bet back, and 10% extra', { timeout: 15000 }); expect(await coins(page)).toBe(was + 2);
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-tie-' + name + '.png' });
      expect(page.errors).toEqual([]);
    });
  });
}
