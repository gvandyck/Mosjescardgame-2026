// Bench v2: the holo inspect effect (js/holo.js, handoff 29 Nov 2026). Collection viewer, hand + sheet tilt, foil only on Holo Rares.
// How a card opens and closes (no spin since 7 Dec 2026): inspect-zoom.spec.js.
// Run: BENCH_PORT=5543 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs holo.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;

async function collection(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#collection');
  await expect(page.locator('.coll-grid')).toBeVisible();
  return errors;
}
const transformOf = (loc) => loc.evaluate((el) => el.style.transform);
const idle = (page) => expect.poll(() => page.evaluate(() => window.MosjesHolo._items.size), { timeout: 20000 }).toBe(0);

test.describe('desktop 1920×1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false });

  test('Collection: tilt + glare on hover, foil only on Holo Rares, the card opens big, Escape puts it back', async ({ page }) => {
    const errors = await collection(page);
    // Foil: exactly the cards you own a holo copy of (Gandalf 30 Nov: Holo is a shiny version of ANY card, an Energy too).
    const holoIds = ['energy-physical', 'alyssa-bulldozer'];
    await page.evaluate((ids) => { window.MosjesSave.changeMe((p) => { window.MosjesCopies.sync(p); ids.forEach((id) => { p.copies[id][0].finish = 'holo'; }); }); }, holoIds);
    await page.reload(); await page.waitForTimeout(300);
    const foil = await page.locator('.coll-grid .mc.fin-holo').evaluateAll((els) => els.map((e) => e.closest('[data-card]').dataset.card));
    expect(foil.sort()).toEqual(holoIds.sort());
    await expect(page.locator('.coll-grid .mc .hl-glare')).toHaveCount(await page.locator('.coll-grid .mc').count());

    // Hover a corner: the card tilts and the light comes up.
    const btn = page.locator('[data-card=alyssa-bulldozer]');
    await btn.scrollIntoViewIfNeeded();   // #024 since the sets plan (9 Dec): no longer on the first screen
    await page.waitForTimeout(300);
    const b = await btn.boundingBox();
    await page.mouse.move(b.x + b.width * 0.85, b.y + b.height * 0.15);
    await page.waitForTimeout(600);
    const t = await transformOf(btn.locator('.holo-3d'));
    expect(t).toMatch(/rotateY\(-\d/);   // the right side lifts toward you
    expect(+(await btn.locator('.holo-3d').evaluate((el) => el.style.getPropertyValue('--o')))).toBeGreaterThan(0.3);
    await page.mouse.move(5, 5);
    await idle(page);   // the loop stops when everything is still

    // Open: the card is in the viewer, its grid slot is empty. No card back any more: nothing turns.
    await btn.click();
    await expect(page.locator('.coll-view.hl-pop')).toBeVisible();
    await expect(btn).toHaveClass(/hl-away/);
    await expect(page.locator('.coll-view .hback')).toHaveCount(0);
    // Pointer tilt still works once it is open.
    const o = await page.locator('.coll-view .holo-host').boundingBox();
    await page.mouse.move(o.x + o.width * 0.8, o.y + o.height * 0.5);
    await expect.poll(() => transformOf(page.locator('.coll-view .holo-3d'))).toMatch(/rotateY\(-\d/);
    await page.mouse.move(5, 5);
    await idle(page);
    const v = await page.locator('.coll-view .holo-3d > .mc').boundingBox();
    expect(v.height).toBeLessThanOrEqual(1080);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/holo-open-desktop.png' });

    await page.keyboard.press('Escape');
    await expect(page.locator('.coll-view')).toHaveCount(0, { timeout: 20000 });
    await expect(btn).not.toHaveClass(/hl-away/);

    // Click the open card itself: back it goes too.
    await btn.click();
    await idle(page);
    await page.locator('.coll-view .holo-host').click();
    await expect(page.locator('.coll-view')).toHaveCount(0, { timeout: 20000 });
    expect(errors).toEqual([]);
  });

  test('Reduced motion: the card is there at once, flat', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await collection(page);
    await page.locator('[data-card=gandoe-destroyer]').click();
    await expect(page.locator('.coll-view .holo-3d > .mc')).toBeVisible();
    expect(await page.locator('.coll-view .holo-3d').evaluate((el) => getComputedStyle(el).transform)).toBe('none');
    await page.keyboard.press('Escape');
    await expect(page.locator('.coll-view')).toHaveCount(0);
  });

  test('Game: hand cards and the card sheet tilt; board tiles never do', async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => {
      const b = window.__bench, E = b.E;
      b.start('holo-1', 'hot');
      const s = b.st.g;
      s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
      s.players[0].active = E.toPlay({ uid: 'x1', id: 'jeffrey-strongman' });
      s.players[1].active = E.toPlay({ uid: 'x2', id: 'gandoe-cloude-wizard' });
      window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
    });
    const hb = page.locator('#app .handbtn[data-holo]').first();
    await expect(hb).toBeVisible();
    await hb.hover();                       // desktop fan (18 Dec): the card lifts out first; then tilt it from its corner
    await page.waitForTimeout(200);
    const b = await hb.boundingBox();
    await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.8);
    await page.waitForTimeout(500);
    expect(await transformOf(hb.locator('.holo-3d'))).toMatch(/rotateY\(\d/);
    await expect(page.locator('#app .tile[data-holo], #app .tile [data-holo]')).toHaveCount(0);
    await hb.click();
    const host = page.locator('#layer .panel .cardwrap .holo-host');
    await expect(host).toBeVisible();
    const h = await host.boundingBox();
    await page.mouse.move(h.x + h.width * 0.8, h.y + h.height * 0.5);
    await page.waitForTimeout(500);
    expect(await transformOf(host.locator('.holo-3d'))).toMatch(/rotateY\(-\d/);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/holo-sheet-desktop.png' });
  });
});

test('Phone: tap a card → it opens in the viewer; tap it again → back into the grid', async ({ page }) => {
  const errors = await collection(page);
  const btn = page.locator('[data-card=michelle-iron-tuk]');
  await btn.tap();
  await expect(page.locator('.coll-view.hl-pop')).toBeVisible();
  await idle(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/holo-open-phone.png' });
  await page.locator('.coll-view .holo-host').tap();
  await expect(page.locator('.coll-view')).toHaveCount(0, { timeout: 20000 });
  await expect(btn).not.toHaveClass(/hl-away/);
  expect(errors).toEqual([]);
});

test.describe('slabs at 1920×1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false });
  const report = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p, v: 2 });   // condition v2: every flaw costs 1 point

  test('The whole slab tilts as one object (result, detail, Collection showcase); glare on the case, foil only on holo copies', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(URL);
    await page.evaluate((r) => {
      const S = window.MosjesSave;
      S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => Object.assign(p, { coins: 2000, collection: { 'binti-sharp-tongue': 1 },
        copies: { 'binti-sharp-tongue': [{ finish: 'normal', scores: r }] } }));
    }, report(9, 9, 10, 9));
    // Graded result: seal Binti (a Rare: no foil).
    await page.goto(URL + '#slabs-grade');
    await page.locator('#screen [data-card="binti-sharp-tongue"], #screen [data-pick="binti-sharp-tongue"]').first().click().catch(() => {});
    await page.locator('#screen [data-do=seal]').click(); await page.evaluate(() => window.MosjesSlabs.rush()); await page.locator('#screen [data-reveal]').first().click();   // grading takes a day: bring it back, reveal
    await expect(page.locator('#screen [data-do=view]')).toBeVisible({ timeout: 8000 });
    const host = page.locator('#screen .reveal-stage .holo-host');
    await expect(host).toHaveCount(1);
    await expect(host.locator('.mslab > .hl-glare.hl-case')).toHaveCount(1);
    await expect(host.locator('.mc .hl-glare')).toHaveCount(0);   // the glare is on the case, not the card
    await expect(host.locator('.mc.fin-holo, .mc.fin-confetti')).toHaveCount(0);     // a Normal copy
    const b = await host.boundingBox();
    await page.mouse.move(b.x + b.width * 0.85, b.y + b.height * 0.2);
    await page.waitForTimeout(600);
    expect(await transformOf(host.locator('.holo-3d'))).toMatch(/rotateY\(-\d/);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/holo-slab-graded.png' });

    // Detail of a slab made from a holo copy: foil on the card.
    await page.evaluate(() => {
      window.MosjesSave.changeMe((p) => { p.slabs.push({ id: 'hx', cardId: 'alyssa-bulldozer', grade: 10, at: Date.now() + 1, cert: 99, finish: 'holo' }); });
      window.MosjesSlabs.open('hx');
    });
    const dh = page.locator('#screen .detail-stage .holo-host');
    await expect(dh).toHaveCount(1);
    await expect(dh.locator('.mc.fin-holo .art .prism')).toHaveCount(1);
    const d = await dh.boundingBox();
    await page.mouse.move(d.x + d.width * 0.15, d.y + d.height * 0.8);
    await page.waitForTimeout(600);
    expect(await transformOf(dh.locator('.holo-3d'))).toMatch(/rotateY\(\d/);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/holo-slab-detail.png' });

    // Collection: only the showcase slab tilts.
    await page.goto(URL + '#collection');
    await expect(page.locator('.vault .featured .holo-host .slab.big .hl-case')).toHaveCount(1);
    await expect(page.locator('.vault .slab.small')).not.toHaveCount(0);
    await expect(page.locator('.vault .slab-row .holo-host')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
