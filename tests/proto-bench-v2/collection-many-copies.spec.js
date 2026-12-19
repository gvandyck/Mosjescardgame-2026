// Bench v2 Collection card viewer with many copies (Gandalf, 19 Dec: 192 Creative Energy copies made the pop-up a wall of
// "Copy 1 … Copy 192" buttons, far taller than the screen). The copies now scroll in their own box, the useful ones first.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-many-copies
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const N = 192;
const DECK = [2, 3, 4, 6, 7, 8, 9, 15, 89];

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
  await page.waitForTimeout(500);
  return { id, errors };
}

const SIZES = [['desktop', 1920, 1080, false], ['phone', 412, 820, true]];
for (const [name, width, height, isMobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });
    test('192 copies: the list scrolls in its own box, the pop-up stays short', async ({ page }) => {
      const { errors } = await open(page);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/many-copies-' + name + '.png' });
      const box = page.locator('#screen .coll-cond .cond-copies');
      const m = await box.evaluate((e) => ({ h: e.clientHeight, sh: e.scrollHeight, oy: getComputedStyle(e).overflowY }));
      expect(m.sh, 'the list is longer than its box').toBeGreaterThan(m.h + 40);
      expect(m.oy).toMatch(/auto|scroll/);
      expect(m.h, 'the box is a sensible height').toBeLessThanOrEqual(height * 0.45);

      if (!isMobile) {
        // Desktop: the whole pop-up fits the window; card, Send and Sell are all on screen.
        const pop = await page.locator('#screen .coll-view-in').boundingBox();
        expect(pop.height).toBeLessThanOrEqual(height);
        for (const s of ['.coll-view-card .mc', '.coll-cond [data-send][data-speed=regular]', '.coll-cond [data-sell]']) await expect(page.locator('#screen ' + s).first()).toBeInViewport({ ratio: 1 });
      } else {
        // Phone: the viewer is the whole screen and scrolls; it is about as long as with a few copies (card + one box).
        const total = await page.locator('#screen .coll-view').evaluate((e) => e.scrollHeight);
        expect(total).toBeLessThanOrEqual(height * 2);
      }

      // The useful copies come first: deck copies, then the special finishes, then the plain ones.
      const order = await box.locator('[data-copy]').evaluateAll((bs) => bs.map((b) => +b.dataset.copy));
      expect(order.length).toBe(N);
      expect(order.slice(0, 9).sort((a, b) => a - b)).toEqual(DECK);
      expect(order[9], 'the Wavey right after the deck').toBe(150);
      expect(order.slice(10, 14).sort((a, b) => a - b)).toEqual([30, 60, 90, 120]);

      // Deck copies: a fill, no outline; every copy button is a whole 44 px tap.
      const deckChip = box.locator('[data-copy="89"]');
      expect(await deckChip.evaluate((e) => getComputedStyle(e).boxShadow)).toBe('none');
      await expect(deckChip).toHaveAttribute('aria-label', /in your deck/);
      for (const n of [0, 150, 191]) expect((await box.locator('[data-copy="' + n + '"]').boundingBox()).height).toBeGreaterThanOrEqual(44);

      // Pick a plain copy far down: the box keeps its scroll position, the big card follows.
      await box.evaluate((e) => { e.scrollTop = e.scrollHeight; });
      const far = box.locator('[data-copy="191"]');
      await far.click();
      await expect(box.locator('[data-copy="191"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(box.locator('[data-copy="191"]')).toBeInViewport({ ratio: 0.9 });
      expect(await box.evaluate((e) => e.scrollTop)).toBeGreaterThan(100);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/many-copies-' + name + '-picked.png' });

      // Nine deck copies: one line of small swap tiles, not nine big buttons. A tap still swaps the picked copy in.
      const swaps = page.locator('#screen .coll-cond [data-swap]');
      await expect(swaps).toHaveCount(DECK.length);
      await expect(swaps.first()).toHaveAttribute('aria-label', /^Swap it in for Copy \d+$/);
      await swaps.last().click();
      await expect(box.locator('[data-copy="191"]')).toHaveAttribute('aria-label', /in your deck/);
      await expect(box.locator('[data-copy="191"]')).toHaveAttribute('aria-pressed', 'true');
      expect(errors).toEqual([]);
    });
  });
}
