// Bench v2: a slab's pop-up says what it is worth (Gandalf, 18 Dec 2026: "show the card value in the pop up when you click
// on the slabs of players"). Since 20 Dec ("sorted on value. something doesn't add up") one slab's number is what the shop
// pays for it now, as "Sell for" on its page (MosjesWorth.slabNow), on a friend's showcase,
// your own showcase and a Vault slab; nothing at all when the slab has no price.
// Run: BENCH_PORT=5596 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs slab-look-worth
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 820 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

// Coert (the friend) and Gandalf (you), each with the same 6 slabs; the best one is in the middle of the showcase.
async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id));
    const player = (name) => {
      S.create(name);
      S.changeMe((p) => {
        Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000, collection: {}, copies: {} });
        p.slabs = Array.from({ length: 6 }, (_, i) => ({ id: 'sl' + i, cardId: ids[i * 7 % ids.length], grade: i % 2 ? 9 : 10,
          finish: ['confetti', 'normal', 'dubbel'][i % 3], cert: 100 + i, at: i + 1 }));
      });
    };
    S.reset();
    player('Coert');
    player('Gandalf');
  });
  await page.goto(URL + '#profile');
}
const dots = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// the best slab's worth: its Sell price now
const best = (page) => page.evaluate(() => Math.max(...window.MosjesSave.me().slabs.map(window.MosjesWorth.slabNow)));

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('a friend’s showcase slab shows its worth', async ({ page }) => {
      await seed(page);
      const v = await best(page);
      expect(v).toBeGreaterThan(999);
      await page.evaluate(() => window.Shell.go('friends'));   // friends have their own page since the Profile redesign (19 Dec)
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await page.locator('#screen .pf-slab.first').click();
      const worth = page.locator('.mk-look .mk-look-worth');
      await expect(worth).toHaveCount(1);
      await expect(worth).toContainText('Worth');
      await expect(worth).toContainText(dots(v));
      // under the grade line, above the Grade report (Gandalf's screenshot, 18 Dec)
      expect(await page.evaluate(() => { const w = document.querySelector('.mk-look .mk-look-worth'), r = document.querySelector('.mk-look .report');
        return !!(w.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING); })).toBe(true);
      await worth.scrollIntoViewIfNeeded();
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/friend-look-' + name + '.png' });
    });

    test('your own showcase and Vault pop-ups show the same', async ({ page }) => {
      await seed(page);
      const v = await best(page);
      await page.locator('#screen .pf-slab.first').click();
      await expect(page.locator('.mk-look .mk-look-worth')).toContainText(dots(v));
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/own-look-' + name + '.png' });
      await page.keyboard.press('Escape');
      await page.evaluate(() => window.MosjesSlabs.peek('sl1'));
      const v1 = await page.evaluate(() => window.MosjesWorth.slabNow(window.MosjesSave.me().slabs[1]));
      await expect(page.locator('.mk-look .mk-look-worth')).toContainText(dots(v1));
    });

    test('a slab without a price shows no worth, not 0', async ({ page }) => {
      await seed(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabs[2].ruil = true; }));
      await page.evaluate(() => window.MosjesSlabs.peek('sl2'));
      await expect(page.locator('.mk-look')).toHaveCount(1);
      await expect(page.locator('.mk-look .mk-look-worth')).toHaveCount(0);
    });
  });
}
