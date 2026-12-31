// Home banner: the background takes turns between today's picture and four teasers (Gandalf, 31 Dec 2026:
// "let's alternate the BG with these teaser images"; picks "Now, 6, 7, 46, 51").
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function home(page) {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.evaluate(() => localStorage.setItem('mosjes.bench.obbyMet.' + MosjesSave.current().id, '1'));
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect(page.locator('#screen .hm-hero')).toBeVisible();
}
const shown = (page) => page.evaluate(() => [...document.querySelectorAll('#screen .hm-hero .hm-art')].map((i) => i.classList.contains('on')));

for (const [name, opt] of [['desktop', { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }],
  ['phone', { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  test.describe(name, () => {
    test.use(opt);
    test('the Home banner has five pictures and shows them one by one', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.addInitScript(() => { window.__HOME_ART_HOLD = 1e9; });   // this test turns the pictures itself
      await home(page);
      const arts = page.locator('#screen .hm-hero .hm-art');
      await expect(arts).toHaveCount(5);
      // It starts with the picture Home always had, and only that one shows.
      expect(await arts.first().getAttribute('src')).toContain('lobby-hero-destroyer');
      expect(await shown(page)).toEqual([true, false, false, false, false]);
      // Every picture loads (the teasers load after the page is drawn).
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('#screen .hm-hero .hm-art')].every((i) => i.complete && i.naturalWidth > 0)), { timeout: 15000 }).toBe(true);
      // Each turn shows the next one, and after the last it starts again.
      for (let n = 1; n <= 5; n++) {
        await page.evaluate(() => window.MosjesHomeArt.next(document.querySelector('#screen .hm-hero')));
        expect(await shown(page)).toEqual([0, 1, 2, 3, 4].map((i) => i === n % 5));
        if (SHOTS) { await page.waitForTimeout(1600); await page.locator('#screen .hm-hero').screenshot({ path: SHOTS + '/home-teaser-' + name + '-' + (n % 5) + '.png' }); }
      }
      // The words and buttons stay above the pictures.
      await expect(page.locator('#screen .hm-hero .hm-play')).toBeVisible();
      const top = await page.evaluate(() => { const b = document.querySelector('#screen .hm-hero .hm-play').getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2).className; });
      expect(top).toContain('hm-play');
      expect(errors).toEqual([]);
    });
  });
}

test.describe('turns by itself', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('after the hold time the next picture comes, without a click', async ({ page }) => {
    await page.addInitScript(() => { window.__HOME_ART_HOLD = 400; });
    await home(page);
    await expect.poll(() => shown(page), { timeout: 8000 }).toEqual([false, true, false, false, false]);
  });
  test('with Animations off the pictures swap without a fade', async ({ page }) => {
    await home(page);
    await page.evaluate(() => { document.documentElement.dataset.anim = 'off'; });
    const d = await page.evaluate(() => getComputedStyle(document.querySelector('#screen .hm-hero .hm-art')).transitionDuration);
    expect(parseFloat(d)).toBeLessThan(0.05);
  });
});
