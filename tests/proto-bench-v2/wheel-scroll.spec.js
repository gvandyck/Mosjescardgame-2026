// Bench v2: "Mouse wheel moves carousel" (Gandalf, 31 Dec 2026), in your menu: Settings, Game. Off: the wheel scrolls the
// page. On: it moves the Market's carousel. Remembered on this device; no such setting on a phone.
import { test, expect } from '@playwright/test';
import { openSettings } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const flip = (page) => page.locator('#me-menu').getByRole('switch', { name: 'Mouse wheel moves carousel' });
const middle = (page) => page.locator('.mh-it[data-d="0"]').getAttribute('data-new');
const top = (page) => page.evaluate(() => window.scrollY);

async function start(page, route) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave; S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 3000;
      p.slabs = ['ming-natural', 'gandoe-destroyer', 'binti-sharp-tongue', 'dikke-jonko'].map((cardId, i) => ({ id: 's' + i, cardId, grade: 8, finish: 'normal', holo: false, scores: window.MosjesCopies.scoresFor(8, Math.random), cert: 100 + i, at: 1 }));
      p.slabVault = { featured: 's0', open: null }; });
    window.MosjesMarketWorld.reset();
    ['s1', 's2', 's3'].forEach((id) => window.MarketService.quickSell(id));   // three on the carousel
  });
  await page.goto(URL + '#' + route);
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-route', route);
  return errors;
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test('off: the wheel scrolls the page; on: it moves the carousel, both ways, also after a reload', async ({ page }) => {
    const errors = await start(page, 'market');
    await expect(page.locator('.mh-it[data-d="0"]')).toHaveCount(1);
    const first = await middle(page);
    await page.locator('.mh-stage').hover();
    await page.mouse.wheel(0, 120);
    await expect.poll(() => top(page)).toBeGreaterThan(50);
    expect(await middle(page)).toBe(first);

    await page.evaluate(() => window.scrollTo(0, 0));
    await openSettings(page, 'Game');
    await expect(flip(page)).toHaveAttribute('aria-checked', 'false');
    await flip(page).click();
    await expect(flip(page)).toHaveAttribute('aria-checked', 'true');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/wheel-setting.png' });
    await page.reload();
    await expect(page.locator('.mh-it[data-d="0"]')).toHaveCount(1);
    const from = await middle(page), at = await top(page);
    await page.locator('.mh-stage').hover();
    await page.mouse.wheel(0, 120);
    await expect.poll(() => middle(page)).not.toBe(from);
    await page.waitForTimeout(250);
    await page.mouse.wheel(0, -120);
    await expect.poll(() => middle(page)).toBe(from);
    expect(await top(page)).toBe(at);                        // the page stood still
    await page.locator('.mh-tabs').hover();                  // beside the carousel the page scrolls as always
    await page.mouse.wheel(0, 120);
    await expect.poll(() => top(page)).toBeGreaterThan(at + 50);
    expect(errors).toEqual([]);
  });

  test('on: a trackpad’s many small moves are one step at a time', async ({ page }) => {
    await start(page, 'market');
    await page.evaluate(() => window.MosjesWheelScroll.set(true));
    await expect(page.locator('.mh-it[data-d="0"]')).toHaveCount(1);
    const n = await page.evaluate(async () => {
      const stage = document.querySelector('.mh-stage'), seen = new Set();
      for (let i = 0; i < 20; i++) {
        stage.dispatchEvent(new WheelEvent('wheel', { deltaY: 10, bubbles: true, cancelable: true }));
        seen.add(document.querySelector('.mh-it[data-d="0"]').dataset.new);
        await new Promise((r) => setTimeout(r, 8));
      }
      return seen.size;
    });
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(3);
  });
});

test('phone: no wheel, so no setting', async ({ page }) => {
  await start(page, 'market');
  await openSettings(page, 'Game');
  await expect(page.locator('#me-menu').getByRole('slider', { name: 'Volume' })).toBeVisible();
  await expect(flip(page)).toHaveCount(0);
});
