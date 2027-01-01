// Real rules, bigger wins in the ObbyCasino (Gandalf, 1 Jan 2027).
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
    test('Zwarte Jaap: an ace and a picture pays 2.75 times your bet', async ({ page }) => {
      const f = await open(page, 'blackjack'), go = f.locator('#go'); await expect(go).toContainText('Deal'); const was = await coins(page);
      await cards(f, [1, 13, 10, 9]); await go.click(); await expect(f.locator('.note')).toHaveText('Zwarte Jaap!'); expect(await coins(page)).toBe(was + 35);
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-jaap-' + name + '.png' });
      expect(page.errors).toEqual([]);
    });
    test('Punto Banco: a tie gives your bet back, a win a bit more than double', async ({ page }) => {
      const f = await open(page, 'punto'), go = f.locator('#go'), more = f.locator('#more'); await expect(go).toContainText('Deal'); const was = await coins(page);
      await cards(f, [4, 4, 4, 4, 5, 2, 4, 2]); await go.click(); await expect(f.locator('.note')).toHaveText('A tie. You get your coins back', { timeout: 15000 }); expect(await coins(page)).toBe(was);
      await expect(go).toBeEnabled(); await more.click(); await more.click(); await expect(go).toContainText('100'); await go.click(); await expect(f.locator('.note')).toHaveText('Punto wins', { timeout: 15000 }); expect(await coins(page)).toBe(was + 103);
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-punto-' + name + '.png' });
      expect(page.errors).toEqual([]);
    });
  });
}
