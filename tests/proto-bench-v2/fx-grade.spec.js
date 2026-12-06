// Bench v2 (Phase 76, plan 76-04): the grade reveal after sealing (js/app/fx-grade.js), same MomentFx 'grade' moment.
// D-05 bars one at a time under the slab (D-16) → slot roll on the label → landing lights the grade-setting bar(s);
// D-06 GEM MINT 10 / MINT 9 slams, 1-8 just land; D-07 the Obby grail for a Confetti 10; D-08 tap to skip; D-13 Off / reduced.
// T-76-04: the reel is built from the saved grade; the landed number equals it.
// Moments are frozen with MomentFx.hold(true) and stepped; no spec waits on animation timing.
// Run: BENCH_PORT=5574 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-grade
import { test, expect } from '@playwright/test';
import { URL, seededShell, moment, stepMoment, stepUntil, buzzLog, textFits } from './fx-helpers.js';

const GANDOE = 'gandoe-cloude-wizard';
const report = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p });
const route = (page) => page.evaluate(() => window.Shell.current());
const slab = (page) => page.locator('#screen .reveal-stage .mslab');
const bars = (page) => page.locator('#screen .reveal-stage .gbars .gbar');
const mfx = (page) => page.locator('#mfx');

test.use({ viewport: { width: 412, height: 915 } });

/* One Gandoe copy with these scores (and finish), picked on #slabs-grade. */
async function toPick(page, scores, finish = 'normal') {
  const errors = await seededShell(page, { coins: 5000, collection: { [GANDOE]: 1 }, copies: { [GANDOE]: [{ finish, scores }] } });
  await page.goto(URL + '#slabs-grade');
  await expect.poll(() => route(page)).toBe('slabs-grade');
  await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
  await expect(page.locator('#screen [data-do=seal]')).toBeEnabled();
  return errors;
}
async function sealWith(page, { anim = 'normal', hold = true } = {}) {
  await page.evaluate(({ anim, hold }) => { window.__bench.anim(anim); window.MomentFx.hold(hold); }, { anim, hold });
  await page.locator('#screen [data-do=seal]').click();
}
/* The static result report (D-16): full bars right after the slab, these parts marked. */
async function expectFinalBars(page, marked) {
  const strip = page.locator('#screen .reveal-stage .gbars.final');
  await expect(strip).toHaveCount(1);
  expect(await page.evaluate(() => {
    const g = document.querySelector('#screen .reveal-stage .gbars');
    const prev = g && g.previousElementSibling;
    return !!prev && (prev.matches('.mslab') || !!prev.querySelector('.mslab'));
  })).toBe(true);
  const lit = await page.locator('#screen .gbars.final .gbar.glow-low').evaluateAll((els) => els.map((e) => e.dataset.part));
  expect(lit.sort()).toEqual(marked.slice().sort());
}

test.afterEach(async ({ page }) => { await page.evaluate(() => window.MomentFx && window.MomentFx.hold(false)).catch(() => {}); });

test('Grade 8: bars fill one at a time, the reel rolls, the landing lights corners and print, then "Solid 8." with no slam', async ({ page }) => {
  const errors = await toPick(page, report(9, 8, 10, 8));
  await sealWith(page);
  await expect(page.locator('#screen .reveal-stage .gbars:not(.final)')).toHaveCount(1);
  await expect(page.locator('#screen .gbar.on')).toHaveCount(0);
  expect(await stepUntil(page, 'bar-1')).toBe('bar-1');
  await expect(page.locator('#screen .gbar.on')).toHaveCount(1);
  await expect(bars(page).nth(0)).toHaveClass(/\bon\b/);
  for (let i = 2; i <= 4; i++) {
    await stepMoment(page);
    expect((await moment(page)).stage).toBe('bar-' + i);
    await expect(page.locator('#screen .gbar.on')).toHaveCount(i);
  }
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('roll');
  await expect(slab(page).locator('.mslab-label .num .greel')).toHaveCount(1);
  await expect(page.locator('#screen .gbar.glow-low')).toHaveCount(0);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('land');
  await expect(slab(page).locator('.mslab-label .num')).toHaveText('8');
  await expect(slab(page)).toHaveClass(/landed/);
  await expect(page.locator('#screen .gbar.glow-low')).toHaveCount(2);
  await expect(page.locator('#screen .gbar[data-part=corners]')).toHaveClass(/glow-low/);
  await expect(page.locator('#screen .gbar[data-part=print]')).toHaveClass(/glow-low/);
  await expect(slab(page).locator('.sl-grade small')).toHaveText('NM-MT');
  await expect(page.locator('#mfx .mfx-slam')).toHaveCount(0);
  await stepMoment(page);
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('Solid 8.');
  await expect(page.locator('#screen .mslab .num')).toHaveText('8');
  await expectFinalBars(page, ['corners', 'print']);
  expect((await moment(page)).busy).toBe(false);
  const saved = await page.evaluate(() => window.MosjesSave.me().slabs[0].grade);
  expect(saved).toBe(8);
  expect(errors).toEqual([]);
});

test('Grade 9: the reel passes 10 before settling on 9 (near-miss), then a smaller MINT 9 slam', async ({ page }) => {
  await buzzLog(page);
  const errors = await toPick(page, report(9, 9, 10, 10));
  await sealWith(page);
  expect(await stepUntil(page, 'roll')).toBe('roll');
  const reel = await page.evaluate(() => {
    const r = document.querySelector('#screen .mslab-label .num .greel');
    return { style: r.getAttribute('style'), rows: [...r.children].map((c) => c.textContent) };
  });
  expect(reel.rows.slice(-2)).toEqual(['9', '10']);
  expect(reel.style).toContain('--reel-over:1em');
  expect(reel.style).toContain('--reel-end:-' + (reel.rows.length - 2) + 'em');
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('land');
  await expect(slab(page).locator('.mslab-label .num')).toHaveText('9');
  await expect(page.locator('#screen .gbar.glow-low')).toHaveCount(2);
  await expect(page.locator('#screen .gbar[data-part=centering]')).toHaveClass(/glow-low/);
  await expect(page.locator('#screen .gbar[data-part=corners]')).toHaveClass(/glow-low/);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('slam');
  await expect(page.locator('#mfx .mfx-slam.mint')).toHaveText('MINT 9');
  await expect(page.locator('#mfx .mfx-slam.gem, #mfx .mfx-ring')).toHaveCount(0);
  await expect(page.locator('#screen .reveal-stage')).toHaveClass(/mfx-shake\b/);
  expect(await page.evaluate(() => window.__buzz)).toEqual([[20], [40]]);
  await stepMoment(page);
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('Mint 9. So close.');
  await expectFinalBars(page, ['centering', 'corners']);
  expect(errors).toEqual([]);
});

test('Grade 10: all four bars light, GEM MINT 10 slam with rainbow ring, flash, big shake and the long buzz', async ({ page }) => {
  await buzzLog(page);
  const errors = await toPick(page, report(10, 10, 10, 10));
  await sealWith(page);
  expect(await stepUntil(page, 'roll')).toBe('roll');
  const last = await page.evaluate(() => [...document.querySelector('#screen .greel').children].slice(-2).map((c) => c.textContent));
  expect(last).toEqual(['10', '1']);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('land');
  await expect(page.locator('#screen .gbar.glow-low')).toHaveCount(4);
  await expect(slab(page).locator('.mslab-label .num')).toHaveText('10');
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('slam');
  await expect(page.locator('#mfx .mfx-slam.gem')).toHaveText('GEM MINT 10');
  await expect(page.locator('#mfx .mfx-ring.rainbow')).toHaveCount(1);
  await expect(page.locator('#mfx .mfx-flash')).toHaveCount(1);
  await expect(page.locator('#screen .reveal-stage')).toHaveClass(/mfx-shake-big/);
  expect(await page.evaluate(() => window.__buzz)).toContainEqual([50, 30, 50, 30, 120]);
  await stepMoment(page);
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('GEM MINT 10!');
  await expect(page.locator('#screen .reveal-stage.ten')).toHaveCount(1);
  await expectFinalBars(page, ['centering', 'corners', 'surface', 'print']);
  await expect(mfx(page).locator('> *')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Confetti 10: after the slam the grail finale turns the label red, stamps the Obby mark and slams OBBY GRAIL', async ({ page }) => {
  await buzzLog(page);
  const errors = await toPick(page, report(10, 10, 10, 10), 'confetti');
  await sealWith(page);
  expect(await stepUntil(page, 'slam')).toBe('slam');
  await expect(page.locator('#mfx .mfx-slam.gem')).toHaveText('GEM MINT 10');
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('grail');
  await expect(slab(page)).toHaveClass(/cf10/);
  await expect(slab(page).locator('img.sl-mark')).toHaveClass(/gstamp/);
  await expect(slab(page).locator('.mslab-label b')).toHaveText('OBBY GRAIL');
  await expect(page.locator('#mfx .mfx-slam.grail')).toHaveText('OBBY GRAIL');
  await expect(page.locator('#mfx .mfx-slam.gem')).toHaveCount(0);
  expect(await page.evaluate(() => window.__buzz)).toContainEqual([60, 40, 60, 40, 200]);
  await stepMoment(page);
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('GEM MINT 10!');
  await expect(page.locator('#screen .mslab-label b')).toHaveText('OBBY GRAIL');
  await expect(page.locator('#screen .mslab.cf10')).toHaveCount(1);
  await expectFinalBars(page, ['centering', 'corners', 'surface', 'print']);
  expect(errors).toEqual([]);
});

test.describe('phone 395 px', () => {
  test.use({ viewport: { width: 395, height: 800 } });

  test('GEM MINT 10 and OBBY GRAIL fit inside the screen', async ({ page }) => {
    const errors = await toPick(page, report(10, 10, 10, 10), 'confetti');
    await sealWith(page);
    expect(await stepUntil(page, 'slam')).toBe('slam');
    expect(await textFits(page, '#mfx .mfx-slam.gem')).toBe(true);
    await stepMoment(page);
    expect((await moment(page)).stage).toBe('grail');
    expect(await textFits(page, '#mfx .mfx-slam.grail')).toBe(true);
    const inner = await page.evaluate(() => document.querySelector('#mfx .mfx-slam.grail > span').offsetWidth);   // layout width (the slam's transform is ignored)
    expect(inner).toBeLessThanOrEqual(395);
    expect(errors).toEqual([]);
  });

  test('The score strip fits under the slab', async ({ page }) => {
    const errors = await toPick(page, report(9, 8, 10, 8));
    await sealWith(page, { anim: 'off' });
    const box = await page.locator('#screen .gbars').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(395);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('GEM MINT 10 fits and the stage has no sideways scroll', async ({ page }) => {
    const errors = await toPick(page, report(10, 10, 10, 10));
    await sealWith(page);
    expect(await stepUntil(page, 'slam')).toBe('slam');
    expect(await textFits(page, '#mfx .mfx-slam.gem')).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const st = await page.evaluate(() => { const s = document.querySelector('#screen .reveal-stage'); return s.scrollWidth <= s.clientWidth; });
    expect(st).toBe(true);
    expect(errors).toEqual([]);
  });
});

test('A tap during the roll jumps to the result with the static bars and the right bar marked', async ({ page }) => {
  const errors = await toPick(page, report(9, 8, 10, 8));
  await sealWith(page);
  expect(await stepUntil(page, 'roll')).toBe('roll');
  await page.locator('#screen .reveal-text h2').click();
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('Solid 8.');
  await expect(page.locator('#screen .reveal-actions')).toBeVisible();
  await expectFinalBars(page, ['corners', 'print']);
  await expect(page.locator('#screen .greel')).toHaveCount(0);
  expect(await moment(page)).toEqual({ kind: null, stage: 'idle', busy: false });
  expect(errors).toEqual([]);
});

test('Animations Off and reduced motion: the result at once with the static bars, nothing in #mfx', async ({ page }) => {
  const errors = await toPick(page, report(10, 10, 10, 10));
  await sealWith(page, { anim: 'off' });
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('GEM MINT 10!');
  await expectFinalBars(page, ['centering', 'corners', 'surface', 'print']);
  expect(await page.locator('#mfx > *').count()).toBe(0);
  expect((await moment(page)).busy).toBe(false);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toPick(page, report(9, 8, 10, 8));
  await sealWith(page, { anim: 'normal' });
  await expect(page.locator('#screen .reveal-text h2')).toHaveText('Solid 8.');
  await expectFinalBars(page, ['corners', 'print']);
  expect(await page.locator('#mfx > *').count()).toBe(0);
  expect((await moment(page)).busy).toBe(false);
  expect(errors).toEqual([]);
});

test('Half grade 9.5: the reel lands on 9.5, the lowest bar lights and the MINT 9.5 slam plays (Gandalf, 6 Dec)', async ({ page }) => {
  const errors = await toPick(page, report(9, 10, 10, 10));
  await sealWith(page);
  expect(await stepUntil(page, 'land')).toBe('land');
  await expect(slab(page).locator('.mslab-label .num')).toHaveText('9.5');
  await expect(page.locator('#screen .gbar[data-part=centering]')).toHaveClass(/glow-low/);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('slam');
  await expect(page.locator('#mfx .mfx-slam.mint')).toHaveText('MINT 9.5');
  await stepMoment(page);
  await expectFinalBars(page, ['centering']);
  expect(errors).toEqual([]);
});
