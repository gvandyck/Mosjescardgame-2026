// Bench v2 prototype (Phase 76, plan 76-01): the shell moment runner (window.MomentFx, js/app/moments.js).
// hold/step/skip/cancel, Animations Off and reduced motion skip every moment (D-13), tap to skip, the Fast scale,
// timer-only stepping and ShellFx.once('none'). No spec waits on timing (D-14): moments are held and stepped.
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-moment
import { test, expect } from '@playwright/test';
import { URL, login, seededShell, moment, stepMoment, stepUntil } from './fx-helpers.js';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

/* Load the page with an Animations setting and the hold hook, and a helper (window.__start) that runs a three-stage
   test moment whose stages push their names into window.__seen and draw a child into #mfx. */
async function setup(page, { anim = 'normal', hold = true } = {}) {
  const errors = watchErrors(page);
  await page.goto(URL);
  await page.evaluate(({ anim, hold }) => {
    window.__bench.anim(anim);
    window.MomentFx.hold(hold);
    window.__seen = []; window.__done = 0; window.__clean = 0;
    window.__start = (opts, ms) => {
      const M = window.MomentFx;
      const st = (name) => ({ stage: name, ms: ms == null ? 1000 : ms, go: () => {
        window.__seen.push(name);
        const el = document.createElement('div'); el.className = 'mfx-flash'; M.layer().appendChild(el);
      } });
      M.run('test', [st('a'), st('b'), st('c')], () => { window.__done++; },
        Object.assign({ cleanup: () => { window.__clean++; } }, opts || {}));
    };
  }, { anim, hold });
  return errors;
}
const seen = (page) => page.evaluate(() => ({ seen: window.__seen, done: window.__done, clean: window.__clean,
  layer: document.querySelectorAll('#mfx > *').length }));

test('held moment: run plays stage a, step() walks b and c, then done() and a clean layer', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => window.__start());
  expect(await moment(page)).toEqual({ kind: 'test', stage: 'a', busy: true });
  expect(await seen(page)).toMatchObject({ seen: ['a'], done: 0 });
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('b');
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('c');
  expect(await seen(page)).toMatchObject({ seen: ['a', 'b', 'c'], done: 0, layer: 3 });
  await stepMoment(page);
  expect(await moment(page)).toEqual({ kind: null, stage: 'idle', busy: false });
  expect(await seen(page)).toEqual({ seen: ['a', 'b', 'c'], done: 1, clean: 1, layer: 0 });
  await expect(page.locator('#mfx[aria-hidden=true].mfx-layer')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Animations Off: run() calls done() at once and plays no stage (D-13)', async ({ page }) => {
  const errors = await setup(page, { anim: 'off' });
  const r = await page.evaluate(() => { window.__start(); return { done: window.__done, seen: window.__seen.slice(), busy: window.MomentFx.busy() }; });
  expect(r).toEqual({ done: 1, seen: [], busy: false });
  expect(errors).toEqual([]);
});

test('system reduced motion with Animations Normal: run() calls done() at once (D-13)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await setup(page, { anim: 'normal' });
  const r = await page.evaluate(() => { window.__start(); return { done: window.__done, seen: window.__seen.slice(), busy: window.MomentFx.busy() }; });
  expect(r).toEqual({ done: 1, seen: [], busy: false });
  expect(errors).toEqual([]);
});

test('skip() ends a held moment with done() exactly once', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => window.__start());
  await page.evaluate(() => { window.MomentFx.skip(); window.MomentFx.skip(); });
  expect(await seen(page)).toEqual({ seen: ['a'], done: 1, clean: 1, layer: 0 });
  expect(await moment(page)).toEqual({ kind: null, stage: 'idle', busy: false });
  expect(errors).toEqual([]);
});

test('cancel() ends without done() but runs cleanup and empties #mfx', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => window.__start());
  await stepMoment(page);
  await page.evaluate(() => window.MomentFx.cancel());
  expect(await seen(page)).toEqual({ seen: ['a', 'b'], done: 0, clean: 1, layer: 0 });
  expect(await moment(page)).toEqual({ kind: null, stage: 'idle', busy: false });
  await stepMoment(page); // nothing left to step
  expect((await seen(page)).done).toBe(0);
  expect(errors).toEqual([]);
});

test('tap to skip: a tap ends the moment and is swallowed; passThrough taps get through; taps work again after', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => {
    window.__clicks = { tap: 0, pass: 0 };
    const mk = (cls, top) => {
      const b = document.createElement('button');
      b.className = cls; b.textContent = cls;
      Object.assign(b.style, { position: 'fixed', left: '20px', top: top + 'px', width: '120px', height: '50px', zIndex: '80' });
      b.addEventListener('click', () => { window.__clicks[cls]++; });
      document.body.appendChild(b);
    };
    mk('tap', 200); mk('pass', 300);
    window.__start({ passThrough: '.pass' });
  });
  await page.locator('button.pass').click();
  expect(await page.evaluate(() => window.__clicks)).toEqual({ tap: 0, pass: 1 });
  expect((await moment(page)).busy).toBe(true);
  await page.locator('button.tap').click();
  expect(await page.evaluate(() => window.__clicks)).toEqual({ tap: 0, pass: 1 });
  expect(await seen(page)).toMatchObject({ done: 1, layer: 0 });
  expect((await moment(page)).busy).toBe(false);
  await page.locator('button.tap').click(); // the capture listener is gone (T-76-01)
  expect(await page.evaluate(() => window.__clicks)).toEqual({ tap: 1, pass: 1 });
  expect(errors).toEqual([]);
});

test('Fast: MomentFx.ms is half of Normal; a fraction scales it', async ({ page }) => {
  const errors = await setup(page);
  const normal = await page.evaluate(() => [window.MomentFx.ms('seal'), window.MomentFx.ms('slam', 0.6)]);
  await page.evaluate(() => window.__bench.anim('fast'));
  const fast = await page.evaluate(() => [window.MomentFx.ms('seal'), window.MomentFx.ms('slam', 0.6)]);
  expect(normal).toEqual([1000, 600]);
  expect(fast).toEqual([500, 300]);
  expect(errors).toEqual([]);
});

test('not held: the runner moves on by itself on timers (no animationend)', async ({ page }) => {
  const errors = await setup(page, { hold: false });
  await page.evaluate(() => window.__start(null, 0));
  await expect.poll(() => page.evaluate(() => window.__done)).toBe(1);
  expect(await seen(page)).toEqual({ seen: ['a', 'b', 'c'], done: 1, clean: 1, layer: 0 });
  expect(errors).toEqual([]);
});

test('stepUntil walks a held moment to a named stage', async ({ page }) => {
  const errors = await setup(page);
  await page.evaluate(() => window.__start());
  expect(await stepUntil(page, 'c')).toBe('c');
  expect(await stepUntil(page, 'nope')).toBe('idle');
  expect((await seen(page)).done).toBe(1);
  expect(errors).toEqual([]);
});

test('ShellFx.once("none"): the next route change swaps with no slide, the one after slides again', async ({ page }) => {
  const errors = await login(page, 'Once Tester');
  await page.evaluate(() => { window.__bench.anim('normal'); window.ShellFx.hold(true); });
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('dashboard');
  await page.evaluate(() => { window.ShellFx.once('none'); window.Shell.go('store'); });
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('store');
  expect(await page.evaluate(() => window.ShellFx.stage)).toBe('idle');
  await expect(page.locator('.fx-leave')).toHaveCount(0);
  await page.evaluate(() => window.Shell.go('collection'));
  await expect.poll(() => page.evaluate(() => window.ShellFx.stage)).toBe('slide');
  await page.evaluate(() => window.ShellFx.step());
  expect(errors).toEqual([]);
});

test('seededShell keeps two seeded copies of a card that has no collection entry', async ({ page }) => {
  const errors = await seededShell(page, { coins: 500, copies: { 'gandoe-cloude-wizard': [
    { finish: 'confetti', scores: { centering: 10, corners: 10, surface: 10, print: 10 } },
    { finish: 'holo', scores: { centering: 9, corners: 8, surface: 9, print: 9 } }] } });
  const p = await page.evaluate(() => window.MosjesSave.me());
  expect(p.collection['gandoe-cloude-wizard']).toBe(2);
  expect(p.copies['gandoe-cloude-wizard'].map((c) => c.finish)).toEqual(['confetti', 'holo']);
  expect(errors).toEqual([]);
});
