// Bench v2 Collection viewer: ‹ Previous / Next › card (Gandalf, 6 Dec: "its annoying having to zoom out/in per card").
// Steps through the cards you own in the grid's order and filter, wraps around, ← → keys on desktop. Phone and desktop.
// Run: BENCH_PORT=5547 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-nav
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function setup(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Nav'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#collection');
  await page.reload();
  // The owned cards in grid order (by number), and the Mosjes among them.
  const order = await page.evaluate(() => {
    const p = window.MosjesSave.me();
    const own = window.MOSJES_DECK.cards.slice().sort((a, b) => (a.number || 0) - (b.number || 0)).filter((c) => p.collection[c.id] > 0);
    return { all: own.map((c) => c.id), mosjes: own.filter((c) => c.kind === 'mosje').map((c) => c.id) };
  });
  return { errors, order };
}
const shown = (page) => page.locator('#screen .coll-view').getAttribute('aria-label');
const nameOf = (page, id) => page.evaluate((id) => { const c = window.MOSJES_DECK.cards.find((x) => x.id === id); return c.epithet ? c.name + ' · ' + c.epithet : c.name; }, id);

for (const vp of [{ name: 'Phone 412', size: { width: 412, height: 915 } }, { name: 'Desktop 1920x1080', size: { width: 1920, height: 1080 } }]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.size });

    test('next and previous step through your cards, wrapping at the ends', async ({ page }) => {
      const { errors, order } = await setup(page);
      const { all } = order;
      await page.locator('#screen [data-card="' + all[0] + '"]').first().click();
      await expect(page.locator('#screen .coll-view')).toHaveAttribute('aria-label', await nameOf(page, all[0]));
      await page.locator('#screen .coll-view [data-step="1"]').click();
      await expect(page.locator('#screen .coll-view')).toHaveAttribute('aria-label', await nameOf(page, all[1]));
      await expect(page.locator('#screen .coll-view')).toHaveCount(1);
      if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/coll-nav-' + vp.size.width + '.png' }); }
      await page.locator('#screen .coll-view [data-step="-1"]').click();
      await page.locator('#screen .coll-view [data-step="-1"]').click();   // before the first: the last one
      await expect(page.locator('#screen .coll-view')).toHaveAttribute('aria-label', await nameOf(page, all[all.length - 1]));
      // The Condition block follows the card.
      await expect(page.locator('#screen .coll-view .coll-cond .cond')).toBeVisible();
      await page.locator('#screen .coll-view .btn.primary[data-do=close]').click();
      await expect(page.locator('#screen .coll-view')).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('with a filter on, it only steps through that kind', async ({ page }) => {
      const { errors, order } = await setup(page);
      const { mosjes } = order;
      await page.locator('#screen [data-filter=mosje]').click();
      await page.locator('#screen [data-card="' + mosjes[mosjes.length - 1] + '"]').first().click();
      await page.locator('#screen .coll-view [data-step="1"]').click();   // after the last Mosje: the first Mosje
      await expect(page.locator('#screen .coll-view')).toHaveAttribute('aria-label', await nameOf(page, mosjes[0]));
      expect(errors).toEqual([]);
    });
  });
}

test.describe('keys', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });
  test('← → step on desktop, Esc closes', async ({ page }) => {
    const { errors, order } = await setup(page);
    await page.locator('#screen [data-card="' + order.all[2] + '"]').first().click();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#screen .coll-view')).toHaveAttribute('aria-label', await nameOf(page, order.all[3]));
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#screen .coll-view')).toHaveAttribute('aria-label', await nameOf(page, order.all[1]));
    await page.keyboard.press('Escape');
    await expect(page.locator('#screen .coll-view')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

/* Phone swipe: real touch events on the viewer (a finger from (x0, y) to (x1, y) in `ms`). */
async function swipe(page, sel, x0, x1, ms) {
  await page.evaluate(async ({ sel, x0, x1, ms }) => {
    const el = document.querySelector(sel), r = el.getBoundingClientRect(), y = r.top + r.height / 2;
    const t = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(x0)], changedTouches: [t(x0)] }));
    await new Promise((ok) => setTimeout(ok, ms));
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(x1)] }));
  }, { sel, x0, x1, ms });
}

test.describe('swipe on the phone', () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });
  test('swipe left = next, right = previous; on the card a slow drag only tilts', async ({ page }) => {
    const { errors, order } = await setup(page);
    const label = page.locator('#screen .coll-view');
    await page.locator('#screen [data-card="' + order.all[1] + '"]').first().click();
    await expect(label).toHaveAttribute('aria-label', await nameOf(page, order.all[1]));
    await swipe(page, '#screen .coll-view .coll-view-card p', 300, 120, 150);   // beside the card: next
    await expect(label).toHaveAttribute('aria-label', await nameOf(page, order.all[2]));
    await swipe(page, '#screen .coll-view .coll-view-card p', 100, 300, 150);   // previous
    await expect(label).toHaveAttribute('aria-label', await nameOf(page, order.all[1]));
    await swipe(page, '#screen .coll-view .holo-host', 320, 100, 120);          // a flick on the card: next
    await expect(label).toHaveAttribute('aria-label', await nameOf(page, order.all[2]));
    await swipe(page, '#screen .coll-view .holo-host', 320, 100, 600);          // a slow drag on the card: just tilting
    await expect(label).toHaveAttribute('aria-label', await nameOf(page, order.all[2]));
    await swipe(page, '#screen .coll-view .coll-view-card p', 200, 170, 150);   // too short: nothing
    await expect(label).toHaveAttribute('aria-label', await nameOf(page, order.all[2]));
    expect(errors).toEqual([]);
  });
});
