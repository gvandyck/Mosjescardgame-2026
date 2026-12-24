// Home in light mode (Gandalf, 24 Dec 2026): the hero and the showcase are dark tiles in both looks, so in light they must
// use the dark colours. Without that their text turned dark on dark and could not be read.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]];

async function home(page, theme) {
  await page.goto(URL);
  await page.evaluate((theme) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => {
      p.slabs = [{ id: 's2', cardId: 'gandoe-cloude-wizard', grade: 10, at: 2, finish: 'wavey', holo: true }];
      p.slabVault = { featured: 's2', grading: [{ id: 'g0', slab: { id: 'g0s', cardId: 'gym', grade: 9, finish: 'normal' }, sent: Date.now() - 3600000, back: Date.now() - 1000 }] };
    });
    localStorage.setItem('mosjes.bench.theme', theme);
  }, theme);
  await page.goto(URL + '#dashboard'); await page.reload();
  await expect(page.locator('#screen .hm-show [data-peek]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe(theme);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
}

/* The text and fill colours of everything on the two dark tiles (not the slab: it has its own rule and its own specs). */
const colours = (page) => page.evaluate(() => [...document.querySelectorAll('#screen .hm-hero, #screen .hm-hero *, #screen .hm-show, #screen .hm-show *')]
  .filter((e) => !e.closest('.hm-slab') && e.getClientRects().length)
  .map((e) => { const s = getComputedStyle(e); return (e.className.baseVal ?? e.className) + ' | text ' + s.color + ' | fill ' + s.backgroundColor; }));

for (const [name, vp] of SIZES) {
  test(`${name}: the hero and the showcase look the same in light as in dark`, async ({ page }) => {
    await page.setViewportSize(vp);
    await home(page, 'dark');
    const dark = await colours(page);
    expect(dark.length).toBeGreaterThan(20);
    await home(page, 'light');
    if (SHOTS) await page.screenshot({ path: SHOTS + `/home-light-${name}.png`, fullPage: true });
    expect(await colours(page)).toEqual(dark);
  });
}

/* Contrast of an rgb/rgba colour laid on white (the light tiles are white), as WCAG counts it. */
function onWhite(css) {
  const [r, g, b, a = 1] = css.match(/[\d.]+/g).map(Number);
  const lin = (v) => { const s = (v * a + 255 * (1 - a)) / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; };
  return 1.05 / (.2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b) + .05);
}

test('light tiles: the small print and the empty win steps can be seen', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await home(page, 'light');
  const css = (sel, prop) => page.locator('#screen .hm-chal ' + sel).first().evaluate((e, prop) => getComputedStyle(e)[prop], prop);
  expect(onWhite(await css('.hm-support', 'color'))).toBeGreaterThan(4.5);
  expect(onWhite(await css('.hm-steps i:not(.on)', 'backgroundColor'))).toBeGreaterThan(1.2);
});
