// Bench v2: the admin's Firebase usage warning (js/app/usage-watch.js), with made-up check results. The check itself:
// usage-watch.test.ts. Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/usage-watch.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const H = 3600000;
const SHOTS = process.env.COFFEE_SHOTS;

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('gamekamer'); window.Shell.showNow('dashboard'); });
  return errors;
}
const show = (page, u, now) => page.evaluate(([x, n]) => window.MosjesUsageWatch.show(x, n), [u, now]);
const NOW = Date.parse('2026-12-21T18:00:00Z');
const ALERT = { at: NOW - 2 * H, alert: true, title: 'Reads are near the free Firebase limit',
  lines: ['⚠ Reads: 31.000 in 12 h (62% of a free day), 33.000 today (66%)', 'Writes: 900 in 12 h (5% of a free day), 1.200 today (6%)'] };

for (const [name, vp] of [['desktop 1920x1080', { width: 1920, height: 1080 }], ['phone 390', { width: 390, height: 844 }]]) {
  test('The warning: shown when the check found something, quiet when all is well, and it says when the check stopped (' + name + ')', async ({ page }) => {
    await page.setViewportSize(vp);
    const errors = await open(page);
    await show(page, { at: NOW - 2 * H, alert: false, title: 'Firebase use is normal', lines: [] }, NOW);
    await expect(page.locator('#usage-watch')).toHaveCount(0);

    await show(page, ALERT, NOW);
    const box = page.locator('#usage-watch');
    await expect(box).toHaveClass(/alert/);
    await expect(box.locator('b')).toHaveText('⚠ Reads are near the free Firebase limit');
    await expect(box.locator('small')).toHaveText(['Reads: 31.000 in 12 h (62% of a free day), 33.000 today (66%)']);   // only what is wrong
    const r = await box.boundingBox();
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width).toBeLessThanOrEqual(vp.width);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/usage-' + vp.width + '.png' });

    await show(page, { ...ALERT, alert: false, at: NOW - 30 * H }, NOW);   // the check stopped: never silent
    await expect(box).toHaveClass(/stale/);
    await expect(box.locator('b')).toHaveText('The Firebase usage check last ran 30 hours ago');
    await show(page, null, NOW);
    await expect(box.locator('b')).toHaveText('The Firebase usage check has not run yet');

    await box.locator('[data-uw-close]').click();   // OK: gone for this visit
    await expect(box).toHaveCount(0);
    await show(page, ALERT, NOW);
    await expect(page.locator('#usage-watch')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('The brake asks the admin "Pay as you go?": Yes saves the answer for today, Not now saves nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await open(page);
  const U = { at: NOW, alert: true, title: 'Reads passed the free amount for today: the game is closed for players', lines: [],
    ask: { day: '2026-12-21', level: 1, opens: Date.parse('2026-12-22T08:00:00Z') } };
  const start = (u) => page.evaluate((x) => { window.__saved = null; window.__asked = window.MosjesUsageWatch.ask(x, async (d) => { window.__saved = d; }); }, u);
  await start(U);
  const box = page.locator('.mk-confirm');
  await expect(box.locator('h3')).toHaveText('Pay as you go?');
  await expect(box).toContainText('until 09:00');
  await expect(box).toContainText('one Yes costs at most about 40 cents');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/brake-ask-1920.png' });
  await box.locator('[data-c=no]').click();   // Not now
  expect(await page.evaluate(() => window.__asked)).toBe(false);
  expect(await page.evaluate(() => window.__saved)).toBeNull();

  await start({ ...U, ask: { ...U.ask, level: 2 } });   // a new question (one more step): asked again
  await expect(box).toContainText('at most about 40 cents more');
  await box.locator('[data-c=yes]').click();
  expect(await page.evaluate(() => window.__asked)).toBe(true);
  expect(await page.evaluate(() => window.__saved)).toMatchObject({ day: '2026-12-21', allow: true, level: 2 });
  await expect(page.locator('#usage-watch b')).toHaveText('⚠ You said Yes: the game opens again within about 5 minutes');
  await start({ ...U, ask: { ...U.ask, level: 2 } });   // the same question is not asked twice in one visit
  await expect(box).toHaveCount(0);
  expect(errors).toEqual([]);
});

/* 27 Dec 2026: Gandalf did not see the question on his phone. Going to another page, or another dialog, counted as "Not now". */
test('The question comes back after a page change or another dialog, and stops when it is answered or no longer needed', async ({ page }) => {
  const errors = await open(page);
  const q = (level) => ({ at: NOW, alert: true, title: 'Writes passed the free amount for today', lines: [], ask: level ? { day: '2026-12-21', level, opens: NOW } : null });
  const ask = (u) => page.evaluate((x) => { window.__saved = null; window.MosjesUsageWatch.ask(x, async (d) => { window.__saved = d; }); }, u);
  const title = page.locator('.mk-confirm h3');
  await ask(q(1));
  await expect(title).toHaveText('Pay as you go?');
  await page.evaluate(() => { location.hash = '#shop'; });   // a page change closes every dialog
  await expect(title).toHaveCount(0);
  await expect(title).toHaveText('Pay as you go?', { timeout: 5000 });

  await page.evaluate(() => { window.MosjesConfirm.open({ title: 'Other' }); });   // another dialog: wait until it is gone
  await page.waitForTimeout(2500);
  await expect(title).toHaveText('Other');
  await page.locator('.mk-confirm [data-c=no]').click();
  await expect(title).toHaveText('Pay as you go?', { timeout: 5000 });
  await page.locator('.mk-confirm [data-c=no]').click();   // Not now: a real answer, stays away
  await page.waitForTimeout(2500);
  await expect(title).toHaveCount(0);
  expect(await page.evaluate(() => window.__saved)).toBeNull();

  await ask(q(2));
  await expect(title).toHaveText('Pay as you go?');
  await ask(q(0));   // the game is open again: the question goes away
  await expect(title).toHaveCount(0);
  await page.waitForTimeout(2500);
  await expect(title).toHaveCount(0);
  await ask(q(2));   // closed once more later in the same visit: asked again
  await expect(title).toHaveText('Pay as you go?');
  expect(errors).toEqual([]);
});

/* 31 Dec 2026: the brake closed the game and Gandalf did not see the question. It opened under full-screen pop-ups (a level-up,
   a slab close-up), one stray tap beside it was a silent "Not now", and after that only a reload asked again. */
for (const [name, vp] of [['desktop 1920x1080', { width: 1920, height: 1080 }], ['phone 390', { width: 390, height: 844 }]]) {
  test('The question lies on top of everything, a tap beside it is no answer, and the bar can always open the game (' + name + ')', async ({ page }) => {
    await page.setViewportSize(vp);
    const errors = await open(page);
    const U = { at: Date.now(), alert: true, title: 'Writes passed the free amount for today: the game is closed for players', lines: ['⚠ Writes: 13.965 in 12 h (70% of a free day), 20.032 today (100%)'],
      ask: { day: '2026-12-30', level: 1, opens: Date.parse('2026-12-31T08:00:00Z') } };
    await page.evaluate((u) => {
      const over = document.createElement('div'); over.id = 'lvl-up'; over.textContent = 'Level up'; document.body.appendChild(over);
      window.__saved = null; const save = async (d) => { window.__saved = d; };
      window.MosjesUsageWatch.show(u, Date.now(), save); window.MosjesUsageWatch.ask(u, save);
    }, U);
    const title = page.locator('.mk-confirm h3'), yes = page.locator('.mk-confirm [data-c=yes]');
    await expect(title).toHaveText('Pay as you go?');
    const onTop = () => yes.evaluate((b) => { const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
    expect(await onTop()).toBe(true);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/ask-' + vp.width + '.png' });
    await page.evaluate(() => document.getElementById('lvl-up').remove());

    await page.mouse.click(5, 5);   // beside it: comes back
    await expect(title).toHaveCount(0);
    await expect(title).toHaveText('Pay as you go?', { timeout: 5000 });
    await page.locator('.mk-confirm [data-c=no]').click();   // a real Not now
    await page.waitForTimeout(1500);
    await expect(title).toHaveCount(0);
    expect(await page.evaluate(() => window.__saved)).toBeNull();

    const bar = page.locator('#usage-watch');
    await expect(bar.getByRole('button')).toHaveText(['Open the game']);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/bar-' + vp.width + '.png' });
    await bar.getByRole('button').click();   // the way back, without a reload
    await expect(title).toHaveText('Pay as you go?');
    await yes.click();
    await expect.poll(() => page.evaluate(() => window.__saved)).toMatchObject({ day: '2026-12-30', allow: true, level: 1 });
    await expect(bar.locator('b')).toContainText('You said Yes');
    expect(errors).toEqual([]);
  });
}

test('A tap beside the question and then the bar at once: still one question, and one Yes ends it', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await open(page), title = page.locator('.mk-confirm h3');
  await page.evaluate(() => {
    window.__saved = []; const save = async (d) => { window.__saved.push(d); };
    const u = { at: Date.now(), alert: true, title: 'Writes passed the free amount for today', lines: [], ask: { day: '2026-12-30', level: 1, opens: Date.now() } };
    window.MosjesUsageWatch.show(u, Date.now(), save); window.MosjesUsageWatch.ask(u, save);
  });
  await expect(title).toHaveText('Pay as you go?');
  await page.mouse.click(5, 5);
  await page.locator('#usage-watch').getByRole('button').click();
  await page.locator('.mk-confirm [data-c=yes]').click();
  await page.waitForTimeout(2500);
  await expect(title).toHaveCount(0);
  expect(await page.evaluate(() => window.__saved.length)).toBe(1);
  expect(errors).toEqual([]);
});
