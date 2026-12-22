// Bench v2 Collection card pop-up (Gandalf, 19 Dec: "easier; Send to grading [FAST/REGULAR] options direct there as buttons").
// The pop-up shows one button per grading speed; one tap sends that copy at that speed and opens "Sent to grading".
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-grade-speeds
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function open(page, coins) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const id = await page.evaluate((coins) => {
    const S = window.MosjesSave, d = window.MOSJES_DECK.cards.find((c) => !c.foilOnly);
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins, collection: {}, copies: {} });
      window.MosjesCopies.add(p, d.id, 'normal'); window.MosjesCopies.add(p, d.id, 'holo');
    });
    return d.id;
  }, coins);
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + id + '"]').first().click();
  await expect(page.locator('#screen .coll-cond .cond')).toBeVisible();
  const price = await page.evaluate((id) => { const o = window.MosjesSlabs.offer(window.MosjesSave.me(), id, 1); return { cost: o.cost, fast: o.fast }; }, id);
  return { id, errors, price };
}
const btn = (page, speed) => page.locator('#screen .coll-cond [data-send][data-speed="' + speed + '"]');

const SIZES = [['desktop', 1920, 1080, false], ['phone', 412, 820, true]];
for (const [name, width, height, isMobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
    for (const speed of ['regular', 'express']) {
      test('one tap on ' + speed + ' sends the picked copy at that speed', async ({ page }) => {
        const { errors, price } = await open(page, 5000);
        const want = speed === 'express' ? price.fast : price.cost;
        await expect(btn(page, 'regular')).toHaveText(new RegExp('Grade · 12 hours · ' + price.cost + ' coins'));
        await expect(btn(page, 'express')).toHaveText(new RegExp('Express · 30 minutes · ' + price.fast + ' coins'));
        await expect(btn(page, 'regular')).toHaveClass(/primary/);
        await expect(btn(page, 'express')).not.toHaveClass(/primary/);
        if (isMobile) await btn(page, 'express').scrollIntoViewIfNeeded();
        if (speed === 'regular' && SHOTS) await page.screenshot({ path: SHOTS + '/grade-speeds-' + name + '.png' });
        // Desktop: each label on one line. Phone: both full width, one under the other.
        const r = await btn(page, 'regular').boundingBox(), x = await btn(page, 'express').boundingBox();
        if (!isMobile) for (const b of [r, x]) expect(b.height).toBeLessThan(64);
        else { expect(Math.abs(r.width - x.width)).toBeLessThan(2); expect(x.y).toBeGreaterThan(r.y + r.height - 1); }

        await btn(page, speed).click();
        // Gandalf, 22 Dec: the pop-up closes and you stay on Collection; a short note says when it is back.
        await expect(page.locator('#screen .coll-view')).toHaveCount(0);
        expect(await page.evaluate(() => location.hash)).toBe('#collection');
        await expect(page.locator('#toast')).toContainText('Sent to grading. It comes back');
        const after = await page.evaluate(() => ({ coins: window.MosjesSave.me().coins, g: window.MosjesSlabs.grading() }));
        expect(after.coins).toBe(5000 - want);
        expect(after.g.length).toBe(1);
        expect(!!after.g[0].express).toBe(speed === 'express');
        expect(after.g[0].fee).toBe(want);
        expect(after.g[0].slab.finish).toBe('holo');   // the picked copy (the viewer opens on the best one)
        expect(errors).toEqual([]);
      });
    }
  });
}

test.describe('not enough coins', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('Express is off with a short reason; Regular still sends', async ({ page }) => {
    await page.goto(URL);
    const { price } = await open(page, 5000);
    await page.evaluate((c) => window.MosjesSave.changeMe((p) => { p.coins = c; }), price.cost);
    await page.keyboard.press('Escape');
    const id = await page.evaluate(() => Object.keys(window.MosjesSave.me().collection)[0]);
    await page.locator('#screen [data-card="' + id + '"]').first().click();
    await expect(btn(page, 'express')).toBeDisabled();
    await expect(btn(page, 'regular')).toBeEnabled();
    await expect(page.locator('#screen .coll-cond')).toContainText('Express needs ' + price.fast + ' coins.');
  });
});
