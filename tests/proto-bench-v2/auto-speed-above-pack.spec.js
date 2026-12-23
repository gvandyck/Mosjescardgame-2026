// Bench v2: the Auto speed panel opens ABOVE the booster pack (Coert's report, 23 Dec 2026). On the pack screen (#packs) the
// speed picker (Now, 1.25x, 1.5x…) used to open behind the pack, so the pack hid the speed buttons. This spec opens the panel and
// asserts that the element at the panel's centre is the panel itself (or one of its buttons), at desktop and phone sizes,
// and that a tap outside closes it again.
// Run: BENCH_PORT=5690 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs auto-speed-above-pack
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR || '';

async function start(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Coert');
    S.changeMe((p) => { p.packs = { 'obby-crew': 3 }; p.coins = 5000; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  await expect(page.locator('#screen')).toHaveAttribute('data-step', 'sealed');
  return errors;
}

/* What a finger would hit at the panel's centre, at the middle of the bottom padding strip, and at the centre of every speed
   chip. Each must be the panel or inside it. The bottom strip is where the pack's top rim covered the panel before the fix. */
const hitsOnPanel = (page) => page.evaluate(() => {
  const panel = document.querySelector('#screen .auto-speed');
  const r = panel.getBoundingClientRect();
  const points = [['centre', r.left + r.width / 2, r.top + r.height / 2], ['bottom strip', r.left + r.width / 2, r.bottom - 6]];
  panel.querySelectorAll('[data-speed]').forEach((b) => {
    const c = b.getBoundingClientRect();
    points.push(['chip ' + b.getAttribute('data-speed'), c.left + c.width / 2, c.top + c.height / 2]);
  });
  return points.map(([name, x, y]) => {
    const el = document.elementFromPoint(x, y);
    return { name, ok: !!el && panel.contains(el), hit: el ? String(el.className || el.tagName) : 'none' };
  });
});

const sizes = [['desktop 1920x1080', { width: 1920, height: 1080 }, false], ['phone 412x915', { width: 412, height: 915 }, true]];

for (const [name, viewport, mobile] of sizes) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the open speed panel is topmost over the pack, and a tap outside closes it', async ({ page }) => {
      const errors = await start(page);
      await page.locator('#screen [data-speed-toggle]').click();
      await expect(page.locator('#screen .auto-speed')).toHaveClass(/\bon\b/);
      await page.waitForTimeout(400);   // the open transition ends

      const hits = await hitsOnPanel(page);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/auto-speed-' + (mobile ? 'phone' : 'desktop') + '.png' });
      for (const h of hits) expect(h.ok, 'element at ' + h.name + ' is ' + h.hit + ', not the panel').toBe(true);

      // A tap outside closes the panel: empty background at the left edge, middle height (no button, no booster there).
      const vh = page.viewportSize().height;
      await page.mouse.click(20, Math.round(vh * 0.5));
      await expect(page.locator('#screen .auto-speed')).not.toHaveClass(/\bon\b/);
      expect(errors).toEqual([]);
    });
  });
}
