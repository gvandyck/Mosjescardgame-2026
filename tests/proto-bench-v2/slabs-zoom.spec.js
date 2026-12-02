// Bench v2 Seal & grade: "Look closer" (js/app/cond-zoom.js). Tap the small card in the Condition block → one copy, big;
// switch copies inside it; the panel behind follows. Phone (Pixel 8 Pro, 412x915) and desktop 1920x1080.
// Run: BENCH_PORT=5525 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs slabs-zoom
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const ID = 'gandoe-cloude-wizard';
const report = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p, v: 2 });   // condition v2: every flaw costs 1 point

async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(({ ID, copies }) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000, collection: { [ID]: 2 } });
      p.copies = { [ID]: copies.map((scores) => ({ finish: 'normal', scores })) };
      window.MosjesCopies.sync(p);
    });
  }, { ID, copies: [report(4, 5, 4, 5), report(10, 10, 10, 10)] });   // copy 1 rough, copy 2 perfect
  await page.goto(URL + '#slabs-grade');
  await page.locator('#screen [data-pick="' + ID + '"]').click();
  return errors;
}
const zoomCard = (page) => page.locator('.cond-zoom .cz-card .mc');
const cx = (page) => zoomCard(page).evaluate((el) => el.style.getPropertyValue('--cx').trim());

async function lookCloser(page, minCardW, shot) {
  const errors = await seeded(page);
  const thumb = page.locator('#screen .cond-look');
  await expect(thumb).toHaveAttribute('aria-label', 'Look closer at copy 1');
  const small = (await thumb.boundingBox()).width;
  await thumb.click();
  await expect(page.locator('.cond-zoom [role=dialog]')).toBeVisible();
  await expect(page.locator('.cond-zoom h2')).toHaveText('Gandoe · The Cloude Wizard');
  // Big: several times the thumbnail, and the whole card fits on the screen.
  const vp = page.viewportSize(), box = await zoomCard(page).boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(minCardW);
  expect(box.width).toBeGreaterThan(small * 3);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
  // Copy 1 is off-centre; copy 2 is perfect. Switching shows it, and the panel behind follows.
  await expect(page.locator('.cond-zoom [data-zcopy="0"]')).toHaveAttribute('aria-pressed', 'true');
  expect(parseFloat(await cx(page))).not.toBe(0);
  await expect(page.locator('.cond-zoom .cond-parts li').first().locator('.meter')).not.toHaveClass(/b0/);
  await page.locator('.cond-zoom [data-zcopy="1"]').click();
  await expect(page.locator('.cond-zoom [data-zcopy="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.cond-zoom .cond-parts li').first().locator('.meter')).toHaveClass(/b0/);
  expect(parseFloat(await cx(page)) || 0).toBe(0);
  await expect(page.locator('#screen .cond-copies [data-copy="1"]')).toHaveAttribute('aria-pressed', 'true');
  // Arrow keys switch too (wraps around).
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.cond-zoom [data-zcopy="0"]')).toHaveAttribute('aria-pressed', 'true');
  if (shot && SHOTS) await page.screenshot({ path: SHOTS + '/' + shot });
  // Close: Esc, then × , then the backdrop.
  await page.keyboard.press('Escape');
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  await expect(page.locator('#screen .cond-copies [data-copy="0"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#screen .cond-look').click();
  await page.locator('.cond-zoom [data-zclose]').click();
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  await page.locator('#screen .cond-look').click();
  await page.locator('.cond-zoom').click({ position: { x: 5, y: 5 } });
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  expect(errors).toEqual([]);
}

test.describe('Phone 412', () => {
  test.use({ viewport: { width: 412, height: 915 } });
  test('Look closer: a big copy that fits the phone, copies switch inside, closes', async ({ page }) => {
    await lookCloser(page, 340, 'slabs-zoom-phone.png');
  });
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('Look closer: a big copy that fits 1080, copies switch inside, closes', async ({ page }) => {
    await lookCloser(page, 560, 'slabs-zoom-desktop.png');
  });
});
