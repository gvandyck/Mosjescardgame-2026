// Bench v2: the grade result is a pop-up over the Slab Vault (Gandalf, 26 Dec 2026: "make this a pop-up instead of a new page,
// so people can easily get back to their Vault after either selling/slabbing another/putting in vault"). Side by side on desktop,
// glossy glass, no glow behind the slab, no outlines. "Sell for N" (19 Dec) is the Slab Vault's own instant sale.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs reveal-sell
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const TEN = { centering: 10, corners: 10, surface: 10, print: 10 };
const pop = (page, s = '') => page.locator('#gr-pop ' + s);
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const route = (page) => page.evaluate(() => window.Shell.current());

/* One slab in the Vault, Jeffrey's Plates back from the grader, a few loose cards. */
async function toResult(page, { scores = TEN, theme } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(async ({ scores, theme }) => {
    const S = window.MosjesSave;
    if (theme) window.localStorage.setItem('mosjes.bench.theme', theme);
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, copies: {},
        collection: { 'binti-sharp-tongue': 1, 'jeffreys-plates': 1, 'gandoe-cloude-wizard': 2, mouse: 1, tony: 1, minimap: 1, koksmes: 1 } });
      p.copies['jeffreys-plates'] = [{ finish: 'wavey', scores }];
      window.MosjesCopies.sync(p);
    });
    await window.MosjesSlabs.seal('binti-sharp-tongue');
    await window.MosjesSlabs.send('jeffreys-plates', 0);
    window.MosjesSlabs.rush();
  }, { scores, theme });
  await page.goto(URL + '#slabs');
  await page.reload();
  await page.locator('#screen [data-reveal]').click();
  await expect(pop(page, '[data-do=view]')).toBeVisible({ timeout: 15000 });
  return errors;
}
const plates = async (page) => (await me(page)).slabs.find((s) => s.cardId === 'jeffreys-plates');

for (const [name, width, height, isMobile] of [['desktop', 1920, 1080, false], ['laptop', 1280, 720, false], ['phone', 412, 820, true], ['small phone', 360, 640, true]]) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch: isMobile });

    test('The grade shows over the Vault; Sell asks in the same pop-up and lands on the Vault', async ({ page }) => {
      const errors = await toResult(page);
      expect(await route(page)).toBe('slabs');
      await expect(page.locator('#screen .slab-shelf')).toBeVisible();   // the Vault is behind it
      await expect(pop(page, 'h2')).toHaveText('GEM MINT 10!');
      const box = await pop(page, '.gr-panel').boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      expect(await pop(page, '.gr-panel').evaluate((e) => [e.scrollWidth <= e.clientWidth, getComputedStyle(e).backdropFilter.includes('blur')])).toEqual([true, true]);
      expect(await pop(page, '.gr-panel').evaluate((e) => e.scrollHeight <= e.clientHeight + 1)).toBe(true);
      const slabBox = await pop(page, '.mslab').boundingBox(), text = await pop(page, 'h2').boundingBox();
      if (width >= 900) expect(text.x).toBeGreaterThan(slabBox.x + slabBox.width); else expect(text.y).toBeGreaterThan(slabBox.y + slabBox.height);
      await expect(pop(page, '.burst')).toHaveCount(0);
      expect(await pop(page, '.gbar').first().evaluate((e) => getComputedStyle(e, '::after').content)).toBe('none');   // no outline

      const s = await plates(page), q = await page.evaluate((id) => window.MarketService.quote(id), s.id);
      const price = await page.evaluate((n) => window.MosjesMarketUI.num(n), q.sell);
      await expect(pop(page, '[data-do=sell]')).toHaveText('Sell for ' + price);
      await expect(pop(page, '[data-do=view]')).toHaveClass(/primary/);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/result-' + name + '.png' });

      const before = (await me(page)).coins;
      await pop(page, '[data-do=sell]').click();
      await expect(pop(page, 'h2')).toHaveText('Sell for ' + price + '?');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/sell-' + name + '.png' });
      await pop(page, '[data-do=back]').click();
      await expect(pop(page, 'h2')).toHaveText('GEM MINT 10!');
      expect(await plates(page)).toBeTruthy();
      await pop(page, '[data-do=sell]').click();
      await pop(page, '[data-do=yes]').click();
      await expect(page.locator('#gr-pop')).toHaveCount(0);
      expect(await route(page)).toBe('slabs');
      await expect(page.locator('#toast')).toHaveText('Sold for ' + price + ' coins.');
      expect((await me(page)).coins).toBe(before + q.sell);
      expect(await plates(page)).toBeUndefined();
      await expect(page.locator('#screen .slab-tile')).toHaveCount(1);
      expect(errors).toEqual([]);
    });

    test('Slab another: pick a card in the pop-up, send it, back on the Vault', async ({ page }) => {
      const errors = await toResult(page);
      await pop(page, '[data-do=again]').click();
      await expect(pop(page, '[data-pick]')).toHaveCount(5);
      await expect(pop(page, '[data-do=seal]')).toBeDisabled();
      await pop(page, '[data-pick="gandoe-cloude-wizard"]').click();
      await expect(pop(page, 'h2')).toHaveText('Gandoe · The Cloude Wizard');
      await expect(pop(page, '.cond-copies .chip')).toHaveCount(2);
      await pop(page, '[data-copy="1"]').click();
      await expect(pop(page, '[data-copy="1"]')).toHaveAttribute('aria-pressed', 'true');
      const panel = await pop(page, '.gr-panel').boundingBox();
      expect(panel.y + panel.height).toBeLessThanOrEqual(height);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/another-' + name + '.png' });
      const uid = await page.evaluate(() => window.MosjesCopies.list(window.MosjesSave.me(), 'gandoe-cloude-wizard')[1].uid);
      await pop(page, '[data-do=seal]').click();
      await expect(page.locator('#gr-pop')).toHaveCount(0);
      expect(await route(page)).toBe('slabs');
      await expect(page.locator('#screen .gr-item')).toHaveCount(1);
      await expect(page.locator('#toast')).toContainText('Sent to grading.');
      expect(await page.evaluate((u) => window.MosjesCopies.list(window.MosjesSave.me(), 'gandoe-cloude-wizard').some((c) => c.uid === u), uid)).toBe(false);
      expect(await plates(page)).toBeTruthy();
      await expect(page.locator('#screen .slab-tile')).toHaveCount(2);
      expect(errors).toEqual([]);
    });
  });
}

test.describe('ways out', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  const OUT = {
    'Put in vault': (page) => pop(page, '[data-do=view]').click(),
    'the ×': (page) => pop(page, '.gr-x').click(),
    Escape: (page) => page.keyboard.press('Escape'),
    'a click outside': (page) => page.mouse.click(30, 900),
    'the Back button': (page) => page.evaluate(() => { history.back(); })
  };
  for (const [name, leave] of Object.entries(OUT)) {
    test(name + ' keeps the slab and shows the Vault', async ({ page }) => {
      const errors = await toResult(page);
      await leave(page);
      await expect(page.locator('#gr-pop')).toHaveCount(0);
      await page.waitForTimeout(200);
      expect(await route(page)).toBe('slabs');
      expect(await page.evaluate(() => location.hash)).toBe('#slabs');
      await expect(page.locator('#screen .slab-tile')).toHaveCount(2);
      expect(errors).toEqual([]);
    });
  }

  test('The Vault behind keeps the grade a secret while the card is being sealed', async ({ page }) => {
    await toResult(page);
    await pop(page, '[data-do=view]').click();
    await page.evaluate(async () => {
      window.__bench.anim('normal'); window.MomentFx.hold(true);
      await window.MosjesSlabs.send('mouse', 0); window.MosjesSlabs.rush(); window.Shell.showNow('slabs');
    });
    await page.locator('#screen [data-reveal]').click();
    await expect(pop(page, 'h2')).toHaveText('Grading…');
    await page.evaluate(() => window.MosjesSlabs.refresh());
    await expect(page.locator('#screen .slab-tile')).toHaveCount(2);
    if (SHOTS) { await page.evaluate(() => { for (let i = 0; i < 5; i++) window.MomentFx.step(); }); await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/sealing.png' }); }
    await page.evaluate(() => { window.MomentFx.hold(false); window.MomentFx.skip(); });
    await expect(pop(page, '[data-do=view]')).toBeVisible();
  });

  test('Light look: the pop-up is the same dark glass', async ({ page }) => {
    await toResult(page, { theme: 'light', scores: { centering: 9, corners: 9.5, surface: 10, print: 10 } });
    expect(await pop(page, 'h2').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(246, 244, 251)');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/light.png' });
  });
});
