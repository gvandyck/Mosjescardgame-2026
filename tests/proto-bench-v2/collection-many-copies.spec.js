// Bench v2 Collection card viewer with many copies. 19 Dec: 192 Creative Energy copies made the pop-up a wall of
// "Copy 1 … Copy 192". 20 Dec (Gandalf picked mock-up B): no copy numbers. A "Which foil" row (Plain 168, Holo 19 …),
// then one sideways strip with that foil's copies, best looking first, the deck copies at the end ("In deck").
// Picking a foil picks its best looking copy; the big card follows; Grade / Express / Sell use exactly that copy.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-many-copies
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const N = 192;
const DECK = [2, 3, 4, 6, 7, 8, 9, 15, 89];   // 15 is a Holo; the rest are Plain

/* 192 copies of one card: 1 Wavey, 4 Confetti, 19 Holo spread through the list, 9 copies in the deck (like his). */
async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const id = await page.evaluate(([N, DECK]) => {
    const S = window.MosjesSave, d = window.MOSJES_DECK.cards.find((c) => !c.foilOnly);
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      for (let i = 0; i < N; i++) {
        const fin = i === 150 ? 'wavey' : [30, 60, 90, 120].includes(i) ? 'confetti' : i % 10 === 5 ? 'holo' : 'normal';
        window.MosjesCopies.add(p, d.id, fin);
      }
      p.deck = DECK.map((n) => p.copies[d.id][n].uid);
    });
    return d.id;
  }, [N, DECK]);
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + id + '"]').first().click();
  await expect(page.locator('#screen .coll-cond .cond')).toBeVisible();
  await page.waitForTimeout(400);
  return { id, errors };
}
const guess = (page, n) => page.evaluate((n) => {
  const p = window.MosjesSave.me(), id = Object.keys(p.copies)[0];
  return window.MosjesSlabs.guessRange(p.copies[id][n].scores);
}, n);

const SIZES = [['desktop', 1920, 1080, false], ['phone', 412, 820, true]];
for (const [name, width, height, isMobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
    test('Which foil + one strip of copies, best looking first, no copy numbers', async ({ page }) => {
      const { errors } = await open(page);
      const cond = page.locator('#screen .coll-cond');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/foil-picker-' + name + '.png' });

      // The foil row: every finish once, with how many you have, deck copies counted in.
      const foils = cond.locator('[data-foil]');
      await expect(foils).toHaveText(['Wavey 1', 'Confetti 4', 'Holo 19', 'Plain 168']);
      await expect(cond.locator('[data-foil="wavey"]')).toHaveAttribute('aria-pressed', 'true');   // the viewer opens your best copy
      await cond.locator('[data-foil="normal"]').click();
      await expect(cond.locator('[data-foil="normal"]')).toHaveAttribute('aria-pressed', 'true');
      expect(await cond.innerText()).not.toMatch(/Copy \d/);

      // The strip: Plain copies only, loose ones first and best looking first, the 8 Plain deck copies at the end.
      const strip = cond.locator('.cc-strip');
      const tiles = strip.locator('[data-copy]');
      await expect(tiles).toHaveCount(168);
      const order = await tiles.evaluateAll((bs) => bs.map((b) => +b.dataset.copy));
      expect(order.slice(-8).sort((a, b) => a - b)).toEqual(DECK.filter((n) => n !== 15));
      await expect(strip.locator('[data-copy="89"]')).toContainText('In deck');
      const g = [];
      for (const n of order.slice(0, 6)) g.push(await guess(page, n));
      for (let k = 1; k < g.length; k++) expect(g[k - 1][0] * 10 + g[k - 1][1]).toBeGreaterThanOrEqual(g[k][0] * 10 + g[k][1]);
      await expect(tiles.first()).toContainText(g[0][0] + '–' + g[0][1]);
      const m = await strip.evaluate((e) => ({ w: e.clientWidth, sw: e.scrollWidth, ox: getComputedStyle(e).overflowX }));
      expect(m.sw).toBeGreaterThan(m.w + 100);
      expect(m.ox).toMatch(/auto|scroll/);
      expect((await tiles.first().boundingBox()).height).toBeGreaterThanOrEqual(44);

      if (!isMobile) {
        // Desktop: the whole pop-up fits; card, Grade and Sell on screen. A mouse drag scrolls the strip and picks nothing.
        const pop = await page.locator('#screen .coll-view-in').boundingBox();
        expect(pop.height).toBeLessThanOrEqual(height);
        for (const s of ['.coll-view-card .mc', '.coll-cond [data-speed=regular]', '.coll-cond [data-sell]']) await expect(page.locator('#screen ' + s).first()).toBeInViewport({ ratio: 1 });
        const picked = await strip.locator('[aria-pressed=true]').getAttribute('data-copy');
        const b = await strip.boundingBox();
        await page.mouse.move(b.x + b.width - 40, b.y + b.height / 2);
        await page.mouse.down();
        await page.mouse.move(b.x + 40, b.y + b.height / 2, { steps: 8 });
        await page.mouse.up();
        expect(await strip.evaluate((e) => e.scrollLeft)).toBeGreaterThan(100);
        await expect(strip.locator('[aria-pressed=true]')).toHaveAttribute('data-copy', picked);
      } else {
        const total = await page.locator('#screen .coll-view').evaluate((e) => e.scrollHeight);
        expect(total).toBeLessThanOrEqual(height * 2.2);
      }

      // Pick Holo: its best looking loose copy is picked, the strip shows the 19 Holos, the deck Holo (15) last.
      await cond.locator('[data-foil="holo"]').click();
      await expect(cond.locator('[data-foil="holo"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(tiles).toHaveCount(19);
      await expect(tiles.first()).toHaveAttribute('aria-pressed', 'true');
      await expect(tiles.last()).toHaveAttribute('data-copy', '15');
      await expect(page.locator('#screen .coll-view-card .mc').first()).toHaveClass(/fin-holo/);

      // Pick another copy in the strip: it is the one Grade uses.
      const second = await tiles.nth(1).getAttribute('data-copy');
      await tiles.nth(1).click();
      await expect(cond.locator('[data-speed=regular]')).toHaveAttribute('data-send', second);
      await expect(cond.locator('[data-foil="holo"]')).toHaveAttribute('aria-pressed', 'true');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/foil-picker-' + name + '-holo.png' });

      // Swap it into the deck: one button, no numbers. A Plain deck copy goes back; this Holo is now "In deck".
      const swap = cond.locator('[data-swap]');
      await expect(swap).toHaveCount(1);
      await expect(swap).toHaveText('Swap it into my deck');
      await swap.click();
      await expect(strip.locator('[data-copy="' + second + '"]')).toContainText('In deck');
      await expect(strip.locator('[data-copy="' + second + '"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(cond.locator('[data-foil]').filter({ hasText: 'Plain' })).toHaveText('Plain 168');
      expect(errors).toEqual([]);
    });
  });
}
