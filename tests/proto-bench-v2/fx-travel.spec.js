// Bench v2 (Phase 76, plan 76-05): the travel moments across a screen change (js/app/fx-travel.js on MomentFx).
// D-12 Buy: coins fly off the counter, then Packs shows at once (no slide) and the pack drops in with a squash.
// D-11 Put in vault: the slab flies to its tile in the Slab Vault grid and the tile pops in; slabs-grade leave() keeps it.
// D-13 Off / reduced motion: no moment, the plain route change as before. T-76-05: Store.buy saves first; go() runs once.
// Moments are frozen with MomentFx.hold(true) and stepped; no spec waits on animation timing.
// Run: BENCH_PORT=5575 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-travel
import { test, expect } from '@playwright/test';
import { URL, seededShell, moment, stepMoment, sendAndReveal } from './fx-helpers.js';

const GANDOE = 'gandoe-cloude-wizard';
const PACK = 'obby-crew';
const route = (page) => page.evaluate(() => window.Shell.current());
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const histLen = (page) => page.evaluate(() => history.length);
const shellStage = (page) => page.evaluate(() => window.ShellFx.stage);
const mfxKids = (page) => page.evaluate(() => { const l = document.getElementById('mfx'); return l ? l.children.length : 0; });

test.use({ viewport: { width: 412, height: 915 } });

/* A player with coins on #store; anim and hold are set before any tap. */
async function toStore(page, { coins = 1350, anim = 'normal', hold = true } = {}) {
  const errors = await seededShell(page, { coins });
  await page.goto(URL + '#store');
  await expect.poll(() => route(page)).toBe('store');
  await page.evaluate(({ anim, hold }) => { window.__bench.anim(anim); window.MomentFx.hold(hold); }, { anim, hold });
  return errors;
}

/* A graded slab on its result screen (graded with anim Off so it shows at once), then anim and hold set. */
async function toResult(page, { anim = 'normal', hold = true, slabs = 0 } = {}) {
  const errors = await seededShell(page, { coins: 1900, collection: { [GANDOE]: 1 },
    copies: { [GANDOE]: [{ finish: 'normal', scores: { centering: 9, corners: 8, surface: 10, print: 9 } }] } });
  if (slabs) {
    await page.evaluate((n) => window.MosjesSave.changeMe((p) => {
      p.slabs = p.slabs || [];
      for (let i = 0; i < n; i++) {
        p.slabs.push({ id: 'old-' + i, cardId: 'gandoe-cloude-wizard', finish: 'normal', grade: 7, at: i + 1,
          scores: { centering: 7, corners: 8, surface: 9, print: 9 } });
      }
    }), slabs);
  }
  await page.goto(URL + '#slabs-grade');
  await expect.poll(() => route(page)).toBe('slabs-grade');
  await page.evaluate(() => window.__bench.anim('off'));
  await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
  await sendAndReveal(page);
  await expect(page.locator('#gr-pop [data-do=view]')).toBeVisible();
  await page.evaluate(({ anim, hold }) => { window.__bench.anim(anim); window.MomentFx.hold(hold); }, { anim, hold });
  const id = await page.evaluate(() => window.MosjesSave.me().slabs.slice().sort((a, b) => (b.at || 0) - (a.at || 0))[0].id);
  return { errors, id };
}
const tile = (page, id) => page.locator('#screen .slab-tile[data-open="' + id + '"]');
const inView = (page, id) => page.evaluate((id) => {
  const t = document.querySelector('#screen .slab-tile[data-open="' + id + '"]');
  if (!t) return false;
  const r = t.getBoundingClientRect();
  return r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
}, id);

test.afterEach(async ({ page }) => { await page.evaluate(() => window.MomentFx && window.MomentFx.hold(false)).catch(() => {}); });

test('Buy 1: saved first, coins fly off the counter, then Packs shows at once and the pack drops in', async ({ page }) => {
  const errors = await toStore(page);
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  const saved = await me(page);
  expect(saved.coins).toBe(1050);
  expect(saved.packs).toEqual({ [PACK]: 1 });
  expect(await route(page)).toBe('store');
  expect(await moment(page)).toEqual({ kind: 'buy', stage: 'coins', busy: true });
  await expect(page.locator('#mfx .tfx-coin')).toHaveCount(5);
  await expect(page.locator('#screen .shop-hd .coins b')).toHaveText('1050');

  await stepMoment(page);
  expect(await moment(page)).toEqual({ kind: 'buy', stage: 'drop', busy: true });
  expect(await route(page)).toBe('packs');
  expect(await shellStage(page)).toBe('idle');   // no depth slide for this change
  await expect(page.locator('#screen .rip-area.tfx-drop')).toHaveCount(1);
  expect(await page.evaluate(() => window.MosjesPacks.dropIn)).toBe(false);

  await stepMoment(page);
  expect((await moment(page)).busy).toBe(false);
  expect(await mfxKids(page)).toBe(0);
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => page.evaluate(() => window.MosjesPacks.state().step)).not.toBe('sealed');
  expect(errors).toEqual([]);
});

test('Buy 5 plays the same moment and saves the bundle first', async ({ page }) => {
  const errors = await toStore(page);
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop .qty-deal').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  expect((await me(page)).coins).toBe(100);
  expect((await me(page)).packs).toEqual({ [PACK]: 5 });
  expect((await moment(page)).stage).toBe('coins');
  await stepMoment(page);
  expect(await route(page)).toBe('packs');
  await expect(page.locator('#screen .rip-area.tfx-drop')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('A tap during the coins skips to Packs exactly once (one history entry)', async ({ page }) => {
  const errors = await toStore(page);
  const before = await histLen(page);
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  expect((await moment(page)).stage).toBe('coins');
  await page.mouse.click(200, 600);
  expect((await moment(page)).busy).toBe(false);
  expect(await route(page)).toBe('packs');
  expect(await histLen(page)).toBe(before + 1);
  expect(await mfxKids(page)).toBe(0);
  await expect(page.locator('#screen .rip-area.tfx-drop')).toHaveCount(0);
  await expect(page.locator('#screen [data-do=rip]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('During the drop a tap on Rip it open goes through: the rip starts and the moment keeps playing', async ({ page }) => {
  const errors = await toStore(page);
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  await stepMoment(page);
  expect(await moment(page)).toEqual({ kind: 'buy', stage: 'drop', busy: true });
  await page.locator('#screen [data-do=rip]').click();
  expect(await moment(page)).toEqual({ kind: 'buy', stage: 'drop', busy: true });
  await expect.poll(() => page.evaluate(() => window.MosjesPacks.state().step)).not.toBe('sealed');
  await stepMoment(page);
  expect((await moment(page)).busy).toBe(false);
  expect(errors).toEqual([]);
});

test('Buying with too few coins shows the error and plays no moment', async ({ page }) => {
  const errors = await toStore(page, { coins: 500 });
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 50; }));   // the popup's button is still enabled on screen
  await page.locator('.buy-pop [data-c=yes]').click();
  await expect(page.locator('#screen [data-pack=obby-crew] .err')).toBeVisible();
  await expect(page.locator('#screen [data-pack=obby-crew] .err')).toContainText('more coins');
  expect((await moment(page)).busy).toBe(false);
  expect(await route(page)).toBe('store');
  expect(await mfxKids(page)).toBe(0);
  expect((await me(page)).coins).toBe(50);
  expect(errors).toEqual([]);
});

test('Put in vault: the slab flies to its tile (route changes at once, not cancelled by leave), then the tile pops in', async ({ page }) => {
  const { errors, id } = await toResult(page, { slabs: 6 });
  await page.locator('#gr-pop [data-do=view]').click();
  expect(await route(page)).toBe('slabs');
  expect(await moment(page)).toEqual({ kind: 'vault', stage: 'fly', busy: true });
  expect(await shellStage(page)).toBe('idle');
  await expect(page.locator('#mfx .tfx-ghost.fly')).toHaveCount(1);
  await expect(page.locator('#mfx .tfx-ghost .mslab')).toHaveCount(1);
  await expect(tile(page, id)).toHaveClass(/tfx-await/);
  expect(await inView(page, id)).toBe(true);

  await stepMoment(page);
  expect((await moment(page)).stage).toBe('pop');
  await expect(page.locator('#mfx .tfx-ghost')).toHaveCount(0);
  await expect(tile(page, id)).toHaveClass(/tfx-pop/);
  await expect(tile(page, id)).not.toHaveClass(/tfx-await/);

  await stepMoment(page);
  expect((await moment(page)).busy).toBe(false);
  expect(await tile(page, id).evaluate((t) => getComputedStyle(t).visibility)).toBe('visible');
  expect(errors).toEqual([]);
});

test('A tap during the fly ends it: the tile is visible and the ghost is gone', async ({ page }) => {
  const { errors, id } = await toResult(page);
  await page.locator('#gr-pop [data-do=view]').click();
  expect((await moment(page)).stage).toBe('fly');
  await page.mouse.click(20, 880);
  expect((await moment(page)).busy).toBe(false);
  expect(await route(page)).toBe('slabs');
  await expect(page.locator('#mfx .tfx-ghost')).toHaveCount(0);
  await expect(tile(page, id)).not.toHaveClass(/tfx-await/);
  expect(await tile(page, id).evaluate((t) => getComputedStyle(t).visibility)).toBe('visible');
  expect(errors).toEqual([]);
});

test('Animations Off: Buy still plays in full (the Shop ignores the setting, 30 Dec), Put in vault goes straight to the vault', async ({ page }) => {
  const errors = await toStore(page, { anim: 'off', hold: false });
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  expect((await moment(page)).busy).toBe(true);
  await expect.poll(() => route(page)).toBe('packs');
  await expect.poll(async () => (await moment(page)).busy).toBe(false);
  expect(await mfxKids(page)).toBe(0);
  await expect(page.locator('#screen .rip-area.tfx-drop')).toHaveCount(0);

  const r = await toResult(page, { anim: 'off', hold: false });
  await page.locator('#gr-pop [data-do=view]').click();
  await expect.poll(() => route(page)).toBe('slabs');
  expect((await moment(page)).busy).toBe(false);
  expect(await mfxKids(page)).toBe(0);
  await expect(tile(page, r.id)).toBeVisible();
  await expect(tile(page, r.id)).not.toHaveClass(/tfx-await/);
  expect(errors).toEqual([]);
  expect(r.errors).toEqual([]);
});

test('Reduced motion: no moment even with Animations Normal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await toStore(page, { anim: 'normal', hold: false });
  await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
  await page.locator('.buy-pop [data-c=yes]').click();
  await expect.poll(() => route(page)).toBe('packs');
  expect((await moment(page)).busy).toBe(false);
  expect(await mfxKids(page)).toBe(0);

  const r = await toResult(page, { anim: 'normal', hold: false });
  await page.locator('#gr-pop [data-do=view]').click();
  await expect.poll(() => route(page)).toBe('slabs');
  expect((await moment(page)).busy).toBe(false);
  expect(await mfxKids(page)).toBe(0);
  await expect(tile(page, r.id)).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('Desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Put in vault flies to a tile that is in view after the scroll', async ({ page }) => {
    const { errors, id } = await toResult(page, { slabs: 8 });
    await page.locator('#gr-pop [data-do=view]').click();
    expect(await moment(page)).toEqual({ kind: 'vault', stage: 'fly', busy: true });
    expect(await inView(page, id)).toBe(true);
    const aim = await page.evaluate(() => {
      const g = document.querySelector('#mfx .tfx-ghost');
      return { fs: parseFloat(g.style.getPropertyValue('--fs')), fy: g.style.getPropertyValue('--fy') };
    });
    expect(aim.fs).toBeGreaterThan(0);
    expect(aim.fy).toMatch(/px$/);
    await stepMoment(page);
    await stepMoment(page);
    expect((await moment(page)).busy).toBe(false);
    expect(await tile(page, id).evaluate((t) => getComputedStyle(t).visibility)).toBe('visible');
    expect(errors).toEqual([]);
  });
});
