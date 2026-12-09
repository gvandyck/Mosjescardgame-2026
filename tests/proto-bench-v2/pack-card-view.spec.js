// Gandalf, 9 Dec 2026: "I wanna click and open / view a card I pull from a booster to see if it's a potential 10."
// On the pack reveal a tap on a face-up card opens the "Look closer" close-up (card only, no guess, no meters);
// a face-down card still just flips. Closing it leaves the reveal as it was.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs pack-card-view
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const step = (page) => page.locator('#screen').getAttribute('data-step');

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 1 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  // Five plain cards: no build-up or celebration in the way.
  await page.evaluate(() => { window.MosjesStore.roll = () => ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh', 'energy-physical'].map((id) => ({ id, finish: 'normal' })); });
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => step(page)).toBe('reveal');
  return errors;
}

async function scenario(page, tag) {
  const errors = await open(page);
  const cards = page.locator('#screen .rcard');
  // face down: a tap flips, it does not open the close-up
  await cards.nth(0).click();
  await expect(page.locator('#screen .rcard.up')).toHaveCount(1);
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  // face up: a tap opens the close-up, card only
  await cards.nth(0).click();
  const view = page.locator('.cond-zoom');
  await expect(view).toHaveCount(1);
  await expect(view.locator('.cz-card .mc')).toHaveCount(1);
  await expect(view.locator('.cz-info, .meter, .cond-range, [data-zcopy]')).toHaveCount(0);   // no guess, no meters, no copy buttons
  const w = (await view.locator('.cz-card .mc').boundingBox()).width;
  expect(w).toBeGreaterThan(250);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/pack-view-' + tag + '.png' });
  // the flip state did not change while it was open; arrows do not switch copies
  await page.keyboard.press('ArrowRight');
  await expect(view.locator('.cz-head h2')).toBeVisible();
  // close with the × and carry on with the reveal
  await view.locator('[data-zclose]').click();
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  await expect(page.locator('#screen .rcard.up')).toHaveCount(1);
  // a tap on the dark backdrop closes it too
  await cards.nth(0).click();
  await expect(page.locator('.cond-zoom')).toHaveCount(1);
  await page.mouse.click(2, 2);
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  // Esc closes it
  await cards.nth(0).click();
  await expect(page.locator('.cond-zoom')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  // the reveal goes on: flip the rest, the haul buttons come, 'To collection' still works
  for (let i = 1; i < 5; i++) await cards.nth(i).click();
  await expect.poll(() => step(page)).toBe('summary');
  await expect(page.locator('#screen .haul-act [data-do=collection]')).toBeVisible();
  // after the haul the close-up still works
  await cards.nth(3).click();
  await expect(page.locator('.cond-zoom')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.cond-zoom')).toHaveCount(0);
  await page.locator('#screen .haul-act [data-do=collection]').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('collection');
  expect(errors).toEqual([]);
}

test('phone 390: tap a face-up pulled card, see it big, close it, keep revealing', async ({ page }) => {
  await scenario(page, '390');
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, hasTouch: false, isMobile: false });
  test('1920x1080: same flow, the card is big', async ({ page }) => {
    await scenario(page, '1920');
  });
});

test('the Collection close-up keeps its guess and meters', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.MosjesCondZoom.open('energy-physical', 0); });
  const view = page.locator('.cond-zoom');
  await expect(view.locator('.cond-range')).toHaveCount(1);
  await expect(view.locator('.meter')).toHaveCount(4);
});
