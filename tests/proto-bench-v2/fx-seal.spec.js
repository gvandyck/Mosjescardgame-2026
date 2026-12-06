// Bench v2 (Phase 76, plan 76-03): the sealing moment after "Seal & grade" (js/app/fx-seal.js).
// D-09 / D-10: slide into the open case → snap shut (buzz) → label drops in → one shine; the "?" label during sealing.
// D-08 tap to skip. D-13 Off / reduced motion show the result at once. The grade is saved by seal() before the moment (T-76-03).
// Moments are frozen with MomentFx.hold(true) and stepped; no spec waits on animation timing.
// Run: BENCH_PORT=5573 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-seal
import { test, expect } from '@playwright/test';
import { URL, seededShell, moment, stepMoment, stepUntil, buzzLog } from './fx-helpers.js';

const GANDOE = 'gandoe-cloude-wizard';
const report = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p });
const route = (page) => page.evaluate(() => window.Shell.current());
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const slab = (page) => page.locator('#screen .reveal-stage .mslab');

test.use({ viewport: { width: 412, height: 915 } });

/* One Gandoe copy whose corners and print (8) set the grade (two parts tie: a whole grade, no +0.5): "Solid 8.". Opens #slabs-grade and picks it. */
async function toPick(page) {
  const errors = await seededShell(page, { coins: 800, collection: { [GANDOE]: 1 }, hidden: { [GANDOE]: [report(9, 8, 10, 8)] } });
  await page.goto(URL + '#slabs-grade');
  await expect.poll(() => route(page)).toBe('slabs-grade');
  await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
  await expect(page.locator('#screen [data-do=seal]')).toBeEnabled();
  return errors;
}
/* Animations setting + hold, then Seal & grade. */
async function sealWith(page, { anim = 'normal', hold = true } = {}) {
  await page.evaluate(({ anim, hold }) => { window.__bench.anim(anim); window.MomentFx.hold(hold); }, { anim, hold });
  await page.locator('#screen [data-do=seal]').click();
}
async function expectResult(page) {
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('Solid 8.');
  await expect(page.locator('#screen .reveal-actions')).toBeVisible();
  await expect(page.locator('#screen .mslab .num')).toHaveText('8');
  expect((await moment(page)).busy).toBe(false);
}

test.afterEach(async ({ page }) => { await page.evaluate(() => window.MomentFx && window.MomentFx.hold(false)).catch(() => {}); });

test('Seal & grade plays slide → snap → label → shine, then the result; the grade is saved before it starts', async ({ page }) => {
  await buzzLog(page);
  const errors = await toPick(page);
  await sealWith(page);
  expect(await moment(page)).toEqual({ kind: 'grade', stage: 'slide', busy: true });
  await expect(slab(page)).toHaveClass(/sfx-open/);
  await expect(slab(page)).toHaveClass(/sfx-slide/);
  await expect(slab(page).locator('.sfx-lid')).toHaveCount(1);
  await expect(slab(page).locator('.sfx-shine-clip .sfx-shine')).toHaveCount(1);
  await expect(slab(page).locator('.num')).toHaveText('?');
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('Grading…');
  // T-76-03: paid and saved with its grade before any animation.
  const p = await me(page);
  expect(p.coins).toBe(600);
  expect(p.slabs).toHaveLength(1);
  expect(p.slabs[0]).toMatchObject({ cardId: GANDOE, grade: 8 });

  await stepMoment(page);
  expect((await moment(page)).stage).toBe('snap');
  await expect(slab(page)).toHaveClass(/sfx-snap/);
  expect(await page.evaluate(() => window.__buzz)).toEqual([[20]]);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('label');
  await expect(slab(page)).toHaveClass(/sfx-label/);
  await expect(slab(page).locator('.num')).toHaveText('?');
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('shine');
  await expect(slab(page)).toHaveClass(/sfx-shine/);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('bar-1');   // 76-04: the grade reveal follows in the same moment (fx-grade.spec.js)
  await stepUntil(page, 'idle', 40);
  await expectResult(page);
  await expect(page.locator('#screen .mslab.sfx-open, #screen .sfx-lid')).toHaveCount(0);
  expect((await me(page)).slabs[0].grade).toBe(8);
  expect(errors).toEqual([]);
});

test('A tap on the stage during the slide jumps straight to the result', async ({ page }) => {
  const errors = await toPick(page);
  await sealWith(page);
  expect((await moment(page)).stage).toBe('slide');
  await page.locator('#screen .reveal-text h2').click();
  await expectResult(page);
  expect(await moment(page)).toEqual({ kind: null, stage: 'idle', busy: false });
  expect((await me(page)).slabs).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('Back to the vault mid-moment stops it without errors; the slab is kept', async ({ page }) => {
  const errors = await toPick(page);
  await sealWith(page);
  await stepUntil(page, 'label');
  await page.locator('#screen .app-back').click();
  await expect.poll(() => route(page)).toBe('slabs');
  expect(await moment(page)).toEqual({ kind: null, stage: 'idle', busy: false });
  await expect(page.locator('#screen .slab-tile')).toHaveCount(1);
  const p = await me(page);
  expect(p.slabs).toHaveLength(1);
  expect(p.slabs[0].grade).toBe(8);
  expect(p.coins).toBe(600);
  expect(errors).toEqual([]);
});

test('Animations Off: Seal & grade shows the graded result at once', async ({ page }) => {
  const errors = await toPick(page);
  await sealWith(page, { anim: 'off' });
  await expectResult(page);
  expect((await moment(page)).kind).toBeNull();
  const p = await me(page);
  expect(p.coins).toBe(600);
  expect(p.collection[GANDOE] | 0).toBe(0);
  expect(p.slabs[0].grade).toBe(8);
  expect(errors).toEqual([]);
});

test('Reduced motion with Animations Normal: the result at once, no buzz', async ({ page }) => {
  await buzzLog(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await toPick(page);
  await sealWith(page);
  await expectResult(page);
  expect(await page.evaluate(() => window.__buzz)).toEqual([]);
  expect(errors).toEqual([]);
});

test('Released hold: the moment plays on its own timers and lands on the result', async ({ page }) => {
  const errors = await toPick(page);
  await sealWith(page, { anim: 'fast', hold: false });
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('Solid 8.');
  expect((await moment(page)).busy).toBe(false);
  expect(errors).toEqual([]);
});

// 76-06 page check: at ~395 px the waiting card (translateY(-70%)) covered the "Sealing" title; the stage now clips it under the bar.
test('At 395 px the card waiting above the case never covers the top bar title', async ({ page }) => {
  await page.setViewportSize({ width: 395, height: 800 });
  const errors = await toPick(page);
  await sealWith(page);
  expect((await moment(page)).stage).toBe('slide');
  await page.evaluate(() => document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; }));   // the very first frame
  const covered = await page.evaluate(() => {
    const h = document.querySelector('#screen .slab-bar h1').getBoundingClientRect();
    const x = h.left + h.width / 2, y = h.top + h.height / 2;
    const top = document.elementFromPoint(x, y);
    return !!top && !!top.closest('.mslab');
  });
  expect(covered).toBe(false);
  expect(errors).toEqual([]);
});
