// Bench v2 screen 6: Pack opening (#packs). Sealed → rip → flip lowest first → Pack haul. Phone and desktop.
// Run: BENCH_PORT=5524 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs packs
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html';
const SHOTS = process.env.SHOT_DIR;

async function player(page, packs, collection) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(([pk, col]) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = pk; p.collection = col || {}; p.starterDeck = { name: 'test', at: 0 }; }); // exact cards: no starter deck on top
  }, [packs, collection]);
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const route = (page) => page.evaluate(() => window.Shell.current());
const step = (page) => page.locator('#screen').getAttribute('data-step');
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
async function rip(page) {
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => step(page)).toBe('reveal');
}

test('Phone: rip a pack, flip 5 cards lowest first, Pack haul; the cards are saved and the pack is gone', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 2 }, { 'energy-physical': 1 });
  await expect(page.locator('#screen .open-hd')).toContainText('2 left');
  await expect(page.locator('#screen .ripbtn .pack')).toBeVisible();
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-phone-sealed.png' });
  await page.evaluate(() => { window.MosjesStore.rng = () => 0; }); // first card of each rarity, rare slot = Rare
  await rip(page);
  // Opened = saved right away (a reload can't give the pack twice).
  expect((await me(page)).packs).toEqual({ 'obby-crew': 1 });
  const ranks = [];
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('#screen .open-hd .count')).toHaveText((i + 1) + ' / 5');
    await expect(page.locator('#screen .cardback')).toBeVisible();
    await page.locator('#screen .cardslot').click();
    await expect(page.locator('#screen .cardslot.front .mc')).toBeVisible();
    ranks.push(await page.locator('#screen .cardinfo .rtag').getAttribute('class'));
    if (i === 0) {
      await expect(page.locator('#screen .cardinfo .dupe')).toHaveText('×2'); // already had Physical Energy
      await page.waitForTimeout(500);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-phone-reveal.png' });
    }
    await page.locator('#screen .cardslot').click();
  }
  expect(ranks.map((c) => c.replace('rtag r-', ''))).toEqual(['common', 'common', 'common', 'uncommon', 'rare']);
  await expect.poll(() => step(page)).toBe('summary');
  await expect(page.locator('#screen .haul li')).toHaveCount(5);
  await expect(page.locator('#screen .haul li.isnew')).toHaveCount(4);
  await expect(page.locator('#screen .haul-wrap .sub')).toContainText('5 cards · 4 new');
  await noSideScroll(page);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-phone-haul.png' });
  const col = (await me(page)).collection;
  expect(Object.values(col).reduce((a, b) => a + b, 0)).toBe(6);
  expect(col['energy-physical']).toBe(2);
  for (const b of await page.locator('#screen .btn').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

  // Open another → the last pack; then Back to the shop.
  await page.locator('#screen [data-do=again]').click();
  await expect.poll(() => step(page)).toBe('sealed');
  await rip(page);
  await page.locator('#screen [data-do=all]').click();
  await expect.poll(() => step(page)).toBe('summary');
  await expect(page.locator('#screen .haul li.isnew')).toHaveCount(0); // same rng → the same 5 cards
  await expect(page.locator('#screen .haul .dupe').first()).toHaveText('×3');
  expect((await me(page)).packs).toEqual({});
  await page.locator('#screen .haul-act [data-do=shop]').click();
  await expect.poll(() => route(page)).toBe('store');
  expect(errors).toEqual([]);
});

test('Phone: a Holo Rare shimmers and offers Slab it; no packs shows the way to the shop; two kinds of pack can be picked', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1, 'free-weekly': 1 });
  await expect(page.locator('#screen .pick .chip')).toHaveCount(2);
  await page.locator('#screen .pick [data-pick=free-weekly]').click();
  await expect(page.locator('#screen .open-hd h2')).toHaveText('Free Weekly Pack');
  await page.locator('#screen .pick [data-pick=obby-crew]').click();
  await page.evaluate(() => { window.MosjesStore.rng = () => 0.99; }); // rare slot → Holo Rare
  await rip(page);
  await page.locator('#screen [data-do=all]').click();
  await expect(page.locator('#screen .haul li').last().locator('.rtag')).toHaveClass(/r-holo/);
  await expect(page.locator('#screen .haul .mc.holo')).toHaveCount(1);
  await expect(page.locator('#screen .slabcta')).toContainText('Holo');
  await expect(page.locator('#screen .haul-act [data-do=again]')).toContainText('Open your next pack');
  await page.locator('#screen [data-do=again]').click();
  await expect(page.locator('#screen .open-hd h2')).toHaveText('Free Weekly Pack');
  await rip(page);
  for (let i = 0; i < 6; i++) await page.locator('#screen .cardslot').click();
  await expect.poll(() => step(page)).toBe('summary');
  await expect(page.locator('#screen .haul li')).toHaveCount(3);
  await page.locator('#screen .haul-act [data-do=shop]').click();
  await page.evaluate(() => window.Shell.go('packs'));
  await expect(page.locator('#screen .empty-packs')).toContainText('No packs to open');
  await page.locator('#screen .empty-packs [data-do=shop]').click();
  await expect.poll(() => route(page)).toBe('store');
  // The holo flip itself: back → front with the burst.
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.packs['obby-crew'] = 1; }));
  await page.evaluate(() => window.Shell.go('packs'));
  await rip(page);
  await page.locator('#screen [data-do=all]').click();
  await page.locator('#screen .slabcta [data-do=slabs]').click();
  await expect.poll(() => route(page)).toBe('slabs');
  expect(errors).toEqual([]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  test('Pack opening: big pack, big card, the haul in one row of 5; fits the screen', async ({ page }) => {
    const errors = await player(page, { 'obby-crew': 1 });
    expect((await page.locator('#screen .ripbtn .pack').boundingBox()).width).toBeGreaterThanOrEqual(300);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-desktop-sealed.png' });
    await page.evaluate(() => { window.MosjesStore.rng = () => 0.99; });
    await rip(page);
    for (let i = 0; i < 9; i++) await page.locator('#screen .cardslot').click();
    await expect(page.locator('#screen .burst')).toBeVisible();
    await page.waitForTimeout(500); // let the flip finish
    if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-desktop-holo.png' });
    await page.locator('#screen .cardslot').click();
    await expect.poll(() => step(page)).toBe('summary');
    const ys = await page.locator('#screen .haul li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(ys).size).toBe(1);
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(size[0]).toBe(1920);
    expect(size[1]).toBeLessThanOrEqual(1080);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/packs-desktop-haul.png' });
    expect(errors).toEqual([]);
  });
});
