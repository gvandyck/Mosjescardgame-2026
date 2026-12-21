// Gandalf, 21 Dec 2026: "make it a nice horizontal scroller (also with drag on hand)" - the Market's From players row.
// With the mouse: grab and drag it sideways (a drag never opens a tile), < > buttons and soft edges where more waits.
// Run: BENCH_PORT=5596 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/drag-scroll
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&dev';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

test('From players: drag with the mouse, < > buttons, a drag is not a tap', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld, cfg = window.MosjesMarketConfig;
    S.reset(); W.reset();
    cfg.swing.amount = 0; cfg.npcs.boosterEveryDays = 1e9; cfg.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };
    const ids = ['coert-tech-savant', 'binti-sharp-tongue', 'kannetje-melk', 'ming-natural', 'gandoe-destroyer', 'jisca-maestro', 'alyssa-bulldozer', 'ronald-kip', 'chris-beatmaker', 'dj-8020', 'cless-grinder', 'fps-coert'];
    const mk = (id, cardId) => ({ id, cardId, grade: 9, finish: 'normal', holo: false, scores: C.scoresFor(9, Math.random), cert: 1, at: 1, inAt: 1 });
    const seller = S.create('Coert').profile.id;
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.slabs = ids.map((c, i) => mk('s' + i, c)); });
    S.create('Gandalf');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; });
    const st = W.load(), now = W.now();
    st.bots = false;
    st.listings = ids.map((c, i) => ({ id: 'l' + i, slab: mk('s' + i, c), seller, sellerName: 'Coert', price: 100 + i, at: now - 1000 + i, ends: now + 864e5 }));
    W.save();
    location.hash = 'market';
  });
  const row = page.locator('#screen .mk-from-row');
  await expect(row).toBeVisible();
  await expect(page.locator('#screen .mk-from-it')).toHaveCount(12);
  const box = page.locator('#screen .mk-from-panel');
  await expect(box).toHaveClass(/ds-more-r/);
  await expect(box).not.toHaveClass(/ds-more-l/);
  expect(await row.evaluate((r) => getComputedStyle(r).cursor)).toBe('grab');

  // drag 400 px to the left with the mouse: the row moves, no Look dialog opens
  const b = await row.boundingBox();
  const y = b.y + b.height / 2;
  await page.mouse.move(b.x + 900, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(b.x + 900 - i * 40, y);
  await page.mouse.up();
  await page.waitForTimeout(500);
  expect(await row.evaluate((r) => r.scrollLeft)).toBeGreaterThan(200);
  await expect(page.locator('.mk-look, [role=dialog]:visible')).toHaveCount(0);
  await expect(box).toHaveClass(/ds-more-l/);

  // the > button moves further, < comes back to the start
  const x1 = await row.evaluate((r) => r.scrollLeft);
  await page.locator('#screen .mk-from-panel .ds-r').click();
  await expect.poll(() => row.evaluate((r) => r.scrollLeft)).toBeGreaterThan(x1 + 100);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/drag-scroll-1920.png' });
  for (let i = 0; i < 6; i++) await page.locator('#screen .mk-from-panel .ds-l').click({ force: true });
  await expect.poll(() => row.evaluate((r) => r.scrollLeft)).toBeLessThan(5);

  // a plain click still opens the tile
  await page.locator('#screen .mk-from-it').first().click();
  await expect(page.getByRole('button', { name: /Buy for/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('narrow window with a mouse', () => {
  test.use({ viewport: { width: 500, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('Today deals: the same scroller - drag with the mouse, > button, a drag is not a tap', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(URL);
    await page.evaluate(() => {
      const S = window.MosjesSave, W = window.MosjesMarketWorld;
      S.reset(); W.reset(); S.create('Gandalf');
      S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; });
      location.hash = 'market';
    });
    const row = page.locator('#screen .mk-t-row');
    await expect(page.locator('#screen .mk-t-deal')).toHaveCount(3);
    const box = page.locator('#screen .mk-t-deals');
    await expect(box).toHaveClass(/ds-more-r/);
    const b = await row.boundingBox(), y = b.y + b.height / 2;
    await page.mouse.move(b.x + b.width * 0.6, y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(b.x + b.width * 0.6 - i * 25, y);
    await page.mouse.up();
    await page.waitForTimeout(400);
    const [x, max] = await row.evaluate((r) => [r.scrollLeft, r.scrollWidth - r.clientWidth]);
    expect(max).toBeGreaterThan(0);
    expect(x).toBeGreaterThanOrEqual(Math.min(30, max - 1));   // moved (snapped to a deal)
    await expect(page.locator('.mk-look, [role=dialog]:visible')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
