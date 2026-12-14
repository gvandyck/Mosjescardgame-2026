// Bench v2 Daily spin on the Play screen (Gandalf, 4 Dec 2026): one free spin a day, prize given, locked until midnight.
// The clock and the roll are injected (MosjesWheel.now / .rng), so every run lands on the same prize and day.
// Run: BENCH_PORT=5542 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs daily-wheel
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const PIXEL = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true };
const DESKTOP = { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 };
// Cumulative odds in wheel-rules.js: 10 <.25, 50 <.37, 20 <.62, Holo <.66, 30 <.86, Pack <.96, 200 <1.
const ROLL = { c50: 0.3, holo: 0.63, pack: 0.9 };

const route = (page) => page.evaluate(() => window.Shell.current());
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const box = (page) => page.locator('#screen [data-wheel]');

async function loggedIn(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#dashboard');
  await page.reload();
  await expect.poll(() => route(page)).toBe('dashboard');
  return errors;
}
/* Fix the clock (local time) and the rolls, then draw the Play screen again. */
async function fake(page, when, rolls) {
  await page.evaluate(([w, r]) => {
    const W = window.MosjesWheel;
    W.now = () => new Date(w);
    if (r) { let i = 0; W.rng = () => r[Math.min(i++, r.length - 1)]; }
    W.SPIN_MS = 300;
    window.Shell.showNow('dashboard');
  }, [when, rolls]);
}

for (const [name, use] of [['Phone (Pixel 8 Pro)', PIXEL], ['Desktop 1920x1080', DESKTOP]]) {
  test.describe(name, () => {
    test.use(use);

    test('Spin once: 50 coins, then locked until midnight, then a new spin', async ({ page }) => {
      const errors = await loggedIn(page);
      await fake(page, '2026-12-04T15:00:00', [ROLL.c50]);
      const start = (await me(page)).coins;
      await expect(box(page)).toHaveAttribute('data-wheel', 'ready');
      await page.locator('#screen [data-wheel-spin]').click();
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('You won 50 coins!');
      await expect(page.locator('#screen .dwheel')).toContainText('Come back tomorrow');
      await expect(page.locator('#screen [data-wheel-clock]')).toHaveText('9:00:00');
      const after = await me(page);
      expect(after.coins).toBe(start + 50);
      expect(after.daily.wheel).toEqual({ day: '2026-12-04', prize: 'c50' });
      await expect(page.locator('#screen .dash-top [data-k=coins]')).toHaveText(String(start + 50));
      // The same day, later and after drawing the screen again: still locked, no Spin button.
      await fake(page, '2026-12-04T23:59:58', [ROLL.pack]);
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-spin]')).toHaveCount(0);
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('Today you won 50 coins');
      // Past midnight the countdown hands back the Spin button by itself.
      await page.evaluate(() => { window.MosjesWheel.now = () => new Date('2026-12-05T00:00:01'); });
      await expect(box(page)).toHaveAttribute('data-wheel', 'ready', { timeout: 3000 });
      await page.locator('#screen [data-wheel-spin]').click();
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('You won a free Eclipse Booster pack!');
      const next = await me(page);
      expect(next.coins).toBe(start + 50);
      expect(next.packs['obby-crew']).toBe(1);
      await expect(page.locator('#screen .dnav a[href="#store"] .nav-packs')).toHaveText('1');   // the count on Shop, both sizes (14 Dec)
      if (name.startsWith('Phone')) await expect(page.locator('#screen [data-k=packs]')).toHaveText('1 pack');
      if (name.startsWith('Phone')) {
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        expect(sw).toBeLessThanOrEqual(cw);
      } else {
        expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(1080);
      }
      expect(errors).toEqual([]);
    });

    test('A Holo prize is a new Holo copy in your Collection, and it survives a reload', async ({ page }) => {
      const errors = await loggedIn(page);
      const today = await page.evaluate(() => window.MosjesWheelRules.day(new Date()));
      await page.evaluate(() => { window.MosjesWheel.now = () => new Date(); });
      await fake(page, new Date().toISOString(), [ROLL.holo, 0]);
      await page.locator('#screen [data-wheel-spin]').click();
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      const p = await me(page), first = await page.evaluate(() => window.MOSJES_DECK.cards[0]);
      expect(p.daily.wheel).toEqual({ day: today, prize: 'holo', card: first.id });
      expect(p.copies[first.id].some((c) => c.finish === 'holo')).toBe(true);
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('You won a Holo ' + first.name + '!');
      await page.reload();   // the real clock again: still today, so still locked
      await expect.poll(() => route(page)).toBe('dashboard');
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('Today you won a Holo ' + first.name);
      expect(errors).toEqual([]);
    });
  });
}

test.describe('Phone screenshot', () => {
  test.use(PIXEL);
  test('The wheel, ready to spin (screenshot for Gandalf)', async ({ page }) => {
    await loggedIn(page);
    const w = page.locator('#screen .dwheel');
    await w.scrollIntoViewIfNeeded();
    await expect(w.locator('[data-wheel-spin]')).toBeVisible();
    if (SHOTS) await page.screenshot({ path: SHOTS + '/wheel-phone.png' });
  });
});
