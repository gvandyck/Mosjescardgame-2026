// Bench v2 (Gandalf, 8 Dec 2026: "in collection view the mouse following doesnt work"): the card in the Collection
// pop-up AND in its full-screen Zoom tilts toward the mouse and its light moves along, in every finish.
// Run: BENCH_PORT=5619 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-zoom-tilt
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const ID = 'michelle-iron-tuk';

async function openZoom(page, finish) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(({ ID, finish }) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, collection: { [ID]: 1 } });
      window.MosjesCopies.sync(p);
      p.copies[ID][0].finish = finish;
    });
  }, { ID, finish });
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + ID + '"]').first().click();
  await expect(page.locator('.coll-view .holo-host')).toBeVisible();
  return errors;
}

/* Put the mouse near a corner of the card and read what the card does with it. */
async function pointAt(page, sel, fx, fy) {
  const box = await page.locator(sel + ' .mc').boundingBox();
  await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy, { steps: 4 });
}
const state = (page, sel) => page.evaluate((sel) => {
  const el = document.querySelector(sel + ' .holo-3d');
  return el ? { live: el.classList.contains('live'), mx: parseFloat(el.style.getPropertyValue('--mx')), transform: el.style.transform } : null;
}, sel);

async function follows(page, sel) {
  await pointAt(page, sel, 0.15, 0.2);
  await expect.poll(() => state(page, sel).then((s) => s && s.mx), { timeout: 5000 }).toBeLessThan(25);
  expect((await state(page, sel)).live).toBe(true);
  await pointAt(page, sel, 0.85, 0.8);
  await expect.poll(() => state(page, sel).then((s) => s && s.mx), { timeout: 5000 }).toBeGreaterThan(75);
  expect((await state(page, sel)).transform).toMatch(/rotateY\(-/);
}

// A desktop with a mouse (the config's default is a phone).
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false });

for (const finish of ['normal', 'holo', 'confetti', 'wavey', 'dubbel']) {
  test('Collection ' + finish + ': the pop-up card and the Zoom card follow the mouse', async ({ page }) => {
    const errors = await openZoom(page, finish);
    await page.waitForTimeout(500);   // the card has landed
    await follows(page, '.coll-view-card');
    await page.locator('.coll-view [data-zoom-card]').click();
    await expect(page.locator('.czoom .mc')).toHaveClass(new RegExp(finish === 'normal' ? '\\bmc\\b' : 'fin-' + finish));
    await follows(page, '.czoom');
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/zoom-tilt-' + finish + '.png' });
    // Magnified: it still follows.
    await page.locator('.czoom-stage').click();
    await expect(page.locator('.czoom-stage')).toHaveClass(/\bin\b/);
    await page.mouse.move(700, 400, { steps: 4 });
    const a = (await state(page, '.czoom')).mx;
    await page.mouse.move(1220, 700, { steps: 4 });
    await expect.poll(() => state(page, '.czoom').then((s) => s.mx), { timeout: 5000 }).not.toBe(a);
    expect(errors).toEqual([]);
  });
}
