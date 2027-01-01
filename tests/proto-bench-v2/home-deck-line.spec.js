// Home banner, the deck: one line "deck name · 30 cards [edit]" (Gandalf, 1 Jan 2027: "2 edit buttons, make this a one liner,
// [deck name - amount of cards - edit button] ... remove the textual 'edit deck' link").
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function home(page) {
  await page.addInitScript(() => { window.__HOME_ART_HOLD = 1e9; });
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.evaluate(() => localStorage.setItem('mosjes.bench.obbyMet.' + MosjesSave.current().id, '1'));
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect(page.locator('#screen .hm-hero')).toBeVisible();
}

for (const [name, opt] of [['desktop', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }],
  ['phone', { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  test.describe(name, () => {
    test.use(opt);
    test('deck name, card count and one edit button stand on one line, with no "Change deck" link', async ({ page }) => {
      await home(page);
      const deck = page.locator('#screen .hm-hero .hm-deck');
      await expect(deck).not.toContainText('Change deck');
      await expect(deck.locator('.hm-count')).toContainText('30 cards');
      await expect(deck.locator('.hm-pencil')).toHaveCount(1);
      const mid = await page.evaluate(() => ['.hm-name', '.hm-count', '.hm-pencil'].map((q) => { const r = document.querySelector('#screen .hm-deck ' + q).getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
      expect(Math.max(...mid) - Math.min(...mid)).toBeLessThanOrEqual(3);           // one line
      if (SHOTS) await page.locator('#screen .hm-hero').screenshot({ path: SHOTS + '/deck-line-' + name + '.png' });
      // the name still renames the deck, the one button opens the deck
      await deck.locator('.hm-name').click();
      await expect(deck.locator('[data-rename-form]')).toBeVisible();
      await page.keyboard.press('Escape');
      await page.reload(); await expect(page.locator('#screen .hm-hero')).toBeVisible();
      await page.locator('#screen .hm-deck .hm-pencil').click();
      await expect(page).toHaveURL(/#deck/);
    });
  });
}
