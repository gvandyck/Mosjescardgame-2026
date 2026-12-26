// The menu's Vault shows a yellow count of slabs back from grading, like Market's (Gandalf, 25 Dec 2026: "this way i can see
// when its back"). It appears by itself when the time is up and drops when you reveal a grade.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const HOUR = 3600000;
const SIZES = [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]];
const DOT = '.dnav a[href="#slabs"] .mk-dot';

/* Cards at the grader, each back in backIn[i] ms (below 0 = back already). */
async function open(page, route, backIn) {
  await page.goto(URL);
  await page.evaluate(([backIn, HOUR]) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => {
      p.slabVault = { grading: backIn.map((ms, i) => ({ id: 'g' + i, slab: { id: 'g' + i + 's', cardId: 'gym', grade: 8, finish: 'normal' },
        sent: Date.now() - HOUR, back: Date.now() + ms })) };
    });
  }, [backIn, HOUR]);
  await page.goto(URL + '#' + route); await page.reload();
  await expect(page.locator('.dnav a[href="#slabs"]')).toBeVisible();
}

for (const [name, vp] of SIZES) {
  test.describe(name, () => {
    test.beforeEach(({ page }) => page.setViewportSize(vp));

    for (const route of ['dashboard', 'collection']) {
      test(`${route}: counts only the slabs that are back`, async ({ page }) => {
        await open(page, route, [-1000, -1000, 12 * HOUR]);
        await expect(page.locator(DOT)).toHaveText('2');
        await page.evaluate(() => { window.MosjesTradesBadge = 3; window.MosjesNavPaint(); });
        const look = (sel) => page.locator(sel).evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.color, c.height, c.font].join('|'); });
        expect(await look(DOT)).toBe(await look('.dnav a[href="#market"] .mk-dot'));
        const top = async (sel) => (await page.locator(sel).boundingBox()).y;
        expect(await top(DOT), 'same height as the Market count').toBe(await top('.dnav a[href="#market"] .mk-dot'));
        if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${route}.png` });
      });
    }

    test('no count while everything is still at the grader', async ({ page }) => {
      await open(page, 'collection', [12 * HOUR]);
      await page.waitForTimeout(400);
      await expect(page.locator(DOT)).toHaveCount(0);
    });

    test('appears by itself when the grading is done', async ({ page }) => {
      await open(page, 'collection', [8000, 12 * HOUR]);
      await expect(page.locator(DOT)).toHaveCount(0);
      await expect(page.locator(DOT)).toHaveText('1', { timeout: 12000 });
    });

    test('drops when a grade is revealed', async ({ page }) => {
      await open(page, 'collection', [-1000, -1000]);
      await expect(page.locator(DOT)).toHaveText('2');
      await page.evaluate(() => window.MosjesSlabs.collect('g0'));
      await page.goto(URL + '#slabs');
      await expect(page.locator(DOT)).toHaveText('1');
    });
  });
}
