// The Underground ObbyCasino in the game: Daggoe on Home, the way down, your real coins, and back.
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
async function start(page) {
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.goto(URL); await page.evaluate(() => { MosjesSave.reset(); localStorage.clear(); MosjesSave.create('Speler'); MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#dashboard'); await page.reload();
}
/* The opening (27 Dec 2026, 21:15): these tests play after it, except the one about the countdown. */
test.beforeEach(async ({ page }) => { await page.clock.install({ time: new Date('2026-12-27T21:20:00+01:00') }); });
const inside = (page) => page.frameLocator('#casino');
for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport });
    test('Daggoe offers it once, then his ears are the way in', async ({ page }) => {
      await start(page);
      await expect(page.locator('.obby-talk p')).toHaveText('Wanna earn some quick cash?!');
      await page.locator('.obby-no').click(); await expect(page.locator('.obby')).toHaveAttribute('data-pose', 'ears');
      await page.reload(); await expect(page.locator('.obby')).toHaveAttribute('data-pose', 'ears');
      const dog = await page.locator('.obby-hole').boundingBox(); await page.mouse.click(dog.x + dog.width / 2, dog.y + dog.height - 20);
      await expect(page).toHaveURL(/#casino$/); await expect(inside(page).locator('.tile')).toHaveCount(9); await expect(page.locator('.obby')).toHaveCount(0);
      await inside(page).locator('#home').click(); await expect(page).toHaveURL(/#dashboard$/); await expect(page.locator('#casino')).toBeHidden(); expect(page.errors).toEqual([]);
    });
    test('you play with your own coins, and the save has them', async ({ page }) => {
      await start(page); await page.evaluate(() => Shell.go('casino/roulette'));
      const f = inside(page), was = await page.evaluate(() => MosjesSave.me().coins); await expect(f.locator('#coins')).toHaveText(String(was));
      for (const t of ['physical', 'digital', 'creative']) await f.locator('.kind.' + t).click();                 // 60 down: 60 back, or Te Hard Gaan
      await f.locator('#go').click(); await expect(f.locator('#coins')).toHaveText(String(was - 60));
      await expect(f.locator('#go')).toContainText('Spin 60', { timeout: 20000 });
      await f.locator('#home').click(); await expect(page).toHaveURL(/#casino$/); await f.locator('#home').click(); await expect(page.locator('#casino')).toBeHidden();
      const now = await page.evaluate(() => [MosjesSave.me().coins, MosjesLedger.sum(MosjesSave.me().ledger, 1).by.casino || 0]);
      expect(now[0] - was).toBe(now[1]); expect([0, -60]).toContain(now[1]); expect(page.errors).toEqual([]);
    });
    test('Caribbean Stud: fold or raise, and it says why you win', async ({ page }) => {
      await start(page); await page.evaluate(() => Shell.go('casino/stud')); const f = inside(page), coins = () => page.evaluate(() => MosjesCasino.wallet.coins()), go = f.locator('#go');
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-stud0-' + name + '.png' });
      const was = await coins(); await go.click(); await expect(go).toContainText('Raise 40', { timeout: 15000 }); expect(await coins()).toBe(was - 20);
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-stud1-' + name + '.png' });
      await f.locator('#home').click(); await f.locator('.tile', { hasText: 'Caribbean Stud' }).click(); await expect(go).toContainText('Raise 40');   // your hand waited
      await f.locator('#side button').click(); await expect(f.locator('.note')).toHaveText('You folded'); await expect(go).toContainText('Deal 20', { timeout: 15000 }); expect(await coins()).toBe(was - 20);
      await go.click(); await expect(go).toContainText('Raise 40', { timeout: 15000 }); await go.click();
      await expect(f.locator('.note')).toHaveText(/^(You win, |Jeffrey wins, |The same|Jeffrey has no ace and king)/, { timeout: 15000 }); await expect(go).toContainText('Deal 20', { timeout: 15000 });
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-stud2-' + name + '.png' });
      const back = await coins() - (was - 80), say = await f.locator('.note').textContent();
      expect(/^Jeffrey wins/.test(say) ? back === 0 : /^The same/.test(say) ? back === 60 : /^Jeffrey has/.test(say) ? back === 80 : back >= 120).toBe(true); expect(page.errors).toEqual([]);
    });
    test('a pot you could take is yours when the page closes', async ({ page }) => {
      await start(page); await page.evaluate(() => Shell.go('casino/hoger')); const f = inside(page), was = await page.evaluate(() => MosjesSave.me().coins);
      await f.locator('#go').click(); await expect(f.locator('.guess:not(:disabled)').first()).toBeVisible(); await page.reload();
      await page.waitForFunction(() => window.MosjesSave && MosjesSave.me()); expect(await page.evaluate(() => MosjesSave.me().coins)).toBe(was);
    });
  });
}
for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use({ viewport });
    test('before it opens Daggoe counts down, and then he lets you in', async ({ page }) => {
      await page.clock.setSystemTime(new Date('2026-12-27T21:14:40+01:00')); await start(page);
      await expect(page.locator('.obby-talk p b')).toHaveText(/^0:[01]\d$/); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-' + name + '.png' });
      await page.evaluate(() => { location.hash = 'casino'; }); await expect(page).toHaveURL(/#dashboard$/); await expect(page.locator('#casino')).toHaveCount(0);
      await page.clock.fastForward(20000); await expect(page.locator('.obby-talk p')).toHaveText('Wanna earn some quick cash?!', { timeout: 15000 });
      await page.locator('.obby-yes').click(); await expect(page).toHaveURL(/#casino$/); expect(page.errors).toEqual([]);
    });
  });
}
test('without a login the shared table says so and you play on alone', async ({ page }) => {
  await start(page); await page.evaluate(() => Shell.go('casino/roulette')); await inside(page).locator('.btn.mode').click();
  await expect(inside(page).locator('.amount')).toHaveText('Sign in to play together'); await expect(inside(page).locator('.chair')).toHaveCount(0);
});
