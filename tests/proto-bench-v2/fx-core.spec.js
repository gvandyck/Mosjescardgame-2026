// Bench v2 prototype (Phase 75, plan 75-02): the effects queue and runner (D-08, D-10, D-11).
// Probe moments are registered in the page; every check is about the probe only (wave-3 moments may play around it),
// so plans 75-04..75-06 never need to edit this file. Moments are frozen with fxHold and ended with fxSkip: no timing waits.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-core.spec.js
import { test, expect } from '@playwright/test';
import { URL, openBattle } from './fx-helpers.js';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

/* In-page helpers: drive bot moves for both sides until the viewer is in its main phase; skip to the probe; the probe itself. */
async function setup(page) {
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__settle = () => { const st = UI.st; clearTimeout(st.botTimer); st.botTimer = null; UI.clearPopups(); UI.closeSheet(); };
    window.__toMain = () => {
      for (let i = 0; i < 400; i++) {
        const s = UI.st.g;
        window.__settle();
        if (E.inMain(s, UI.st.viewer)) return true;
        const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
        if (!UI.dispatch(a) && a.type !== 'endTurn') UI.dispatch({ type: 'endTurn' });
      }
      return false;
    };
    window.__toProbe = () => { while (UI.fxNow && UI.fxNow.kind !== 'probe') UI.fxSkip(); return UI.fxNow ? UI.fxNow.kind : null; };
    window.__probe = () => {
      UI.fxDetect(99, (p, n, a) => (a.type === 'endTurn' ? [{ kind: 'probe' }] : []));
      UI.fxPlayer('probe', (m, fx) => { fx.text('fx-probe', 'probe'); fx.after(fx.ms('move'), fx.done); });
    };
  });
}
const probes = (page) => page.locator('#fx .fx-probe');

test('Off (the Playwright default): a whole bot game queues nothing, never waits, and ends on the end sheet', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(URL);
  await page.evaluate(() => window.__bench.start('fx-core-off', 'bot'));
  await setup(page);
  const r = await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__probe();
    let busy = false;
    for (let i = 0; i < 4000 && UI.st.g.phase !== 'over'; i++) {
      window.__settle();
      const s = UI.st.g, a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
      busy = busy || UI.fxBusy();
    }
    UI.clearPopups(); UI.closeSheet(); UI.tick();
    return { mode: UI.animMode(), log: UI.fxLog.length, busy, over: UI.st.g.phase };
  });
  expect(r).toEqual({ mode: 'off', log: 0, busy: false, over: 'over' });
  await expect(page.locator('#layer .panel.end')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Normal + hold: the probe freezes, the bot waits for it, and skipping lets the bot go on', async ({ page }) => {
  const errors = watchErrors(page);
  await openBattle(page, { seed: 'fx-core-1', anim: 'normal', hold: true });
  await setup(page);
  expect(await page.evaluate(() => window.__toMain())).toBe(true);
  const before = await page.evaluate(() => { window.__probe(); window.UI.dispatch({ type: 'endTurn' }); return window.__bench.st.actions.length; });
  expect(await page.evaluate(() => window.__toProbe())).toBe('probe');
  await expect(probes(page)).toHaveCount(1);
  const r = await page.evaluate(() => ({ fx: document.getElementById('fx').dataset.fx, busy: window.UI.fxBusy(),
    timer: window.__bench.st.botTimer, actions: window.__bench.st.actions.length }));
  expect(r).toEqual({ fx: 'probe', busy: true, timer: null, actions: before });

  await page.evaluate(() => { while (window.UI.fxBusy()) window.UI.fxSkip(); });
  await expect(probes(page)).toHaveCount(0);
  expect(await page.evaluate(() => window.UI.fxBusy())).toBe(false);
  await expect.poll(() => page.evaluate(() => window.__bench.st.actions.length), { timeout: 10000 }).toBeGreaterThan(before);
  expect(errors).toEqual([]);
});

test('a new dispatch finishes the running probe at once (no stale overlay)', async ({ page }) => {
  const errors = watchErrors(page);
  await openBattle(page, { seed: 'fx-core-2', anim: 'normal', hold: true });
  await setup(page);
  expect(await page.evaluate(() => window.__toMain())).toBe(true);
  const r = await page.evaluate(() => {
    const UI = window.UI, st = window.__bench.st, E = window.__bench.E;
    window.__probe();
    const viewer = st.viewer;
    UI.dispatch({ type: 'endTurn' });
    window.__toProbe();
    const first = UI.fxNow ? UI.fxNow.kind : null;
    // The bot's turn now: stop its timer and end its turn by hand.
    clearTimeout(st.botTimer); st.botTimer = null; UI.clearPopups();
    const botTurn = E.actor(st.g) !== viewer;
    UI.dispatch({ type: 'endTurn' });
    return { first, botTurn, now: window.__toProbe(), logged: UI.fxLog.filter((k) => k === 'probe').length };
  });
  expect(r).toEqual({ first: 'probe', botTurn: true, now: 'probe', logged: 2 });
  await expect(probes(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('reduced motion with the setting on Normal: a dispatch queues nothing', async ({ page }) => {
  const errors = watchErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBattle(page, { seed: 'fx-core-3', anim: 'normal', hold: true });
  await setup(page);
  expect(await page.evaluate(() => window.__toMain())).toBe(true);
  const r = await page.evaluate(() => {
    const UI = window.UI;
    window.__probe();
    const n = UI.fxLog.length;
    UI.dispatch({ type: 'endTurn' });
    return { set: UI.animSetting(), mode: UI.animMode(), added: UI.fxLog.length - n, busy: UI.fxBusy() };
  });
  expect(r).toEqual({ set: 'normal', mode: 'off', added: 0, busy: false });
  await expect(probes(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Fast: half-length moments, combined with the Bot vs Bot pace', async ({ page }) => {
  await openBattle(page, { seed: 'fx-core-4', mode: 'bot', anim: 'fast', hold: true });
  expect(await page.evaluate(() => window.UI.fxK())).toBe(0.5);
  await page.evaluate(() => { window.__bench.speed('slow'); window.__bench.start('fx-core-4', 'watch'); });
  const r = await page.evaluate(() => ({ k: window.UI.fxK(), base: window.UI.fxBaseK() }));
  expect(r.k).toBeCloseTo(0.5 * 1.6, 5);
  expect(r.base).toBe(0.5);
});

test('a detector or player that throws only warns: no page error, no console error, the queue moves on', async ({ page }) => {
  const errors = watchErrors(page);
  await openBattle(page, { seed: 'fx-core-5', anim: 'normal', hold: true });
  await setup(page);
  expect(await page.evaluate(() => window.__toMain())).toBe(true);
  const r = await page.evaluate(() => {
    const UI = window.UI;
    UI.fxDetect(98, (p, n, a) => (a.type === 'endTurn' ? [{ kind: 'boom' }] : []));
    UI.fxDetect(97, (p, n, a) => { if (a.type === 'endTurn') throw new Error('detector boom'); return []; });
    UI.fxPlayer('boom', () => { throw new Error('player boom'); });
    UI.dispatch({ type: 'endTurn' });
    while (UI.fxNow && UI.fxNow.kind !== 'boom') UI.fxSkip();
    return { boomPlaying: !!(UI.fxNow && UI.fxNow.kind === 'boom'), logged: UI.fxLog.indexOf('boom') >= 0 };
  });
  expect(r).toEqual({ boomPlaying: false, logged: true });
  expect(errors).toEqual([]);
});
