// Bench v2 Daily spin (Gandalf, 4 Dec 2026; the big show since 14 Dec): tap Spin on Home, a full-screen wheel, the prize,
// then locked until midnight. The clock and the roll are injected (MosjesWheel.now / .rng), so every run lands the same.
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs daily-wheel
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const PIXEL = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true };
const DESKTOP = { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 };
// A roll is the spot on a wheel (wheel-rules.js WHEEL), so these land in the middle of a slice of that prize. The outer wheel
// is rolled first, then the inner one (each spin takes two rolls; a card takes one more).
const ROLL = { c250: 0.05, c150: 0.15, pack3: 0.22, c500: 0.33, duure2: 0.355, confetti: 0.49, bonus: 0.55, pack5: 0.70, pot: 0.85 };
const INNER = { duure50: 0.05, k50: 0.15, fuzzy10: 0.25, k100: 0.33, wavey10: 0.5, duure100: 0.7, pot: 0.85 };
/* The rolls of one spin: the outer wheel's spot, then the inner wheel's (0 when the outer one is not BONUS). */
const spin = (outer, inner = 0) => [outer, inner];

const route = (page) => page.evaluate(() => window.Shell.current());
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const box = (page) => page.locator('#screen [data-wheel]');
const show = (page) => page.locator('.wspin');
const openShow = (page) => page.locator('#screen [data-wheel-spin]').click();
const throwIt = (page) => page.locator('.wspin [data-wspin=spin]').click();
/* Nice (or Home on a desktop): only once the prize is up, since Home is also on the foot while the wheel turns. */
const nice = async (page) => { await expect(show(page)).toHaveAttribute('data-state', 'won'); await page.locator('.wspin .wspin-foot [data-wspin=close]').first().click(); };
/* Which prize's slice is under the pointer, read from the disc's own turn. */
const underPin = async (page) => {
  const wide = await page.evaluate(() => document.querySelector('.wspin').classList.contains('wspin-wide'));
  return page.evaluate((w) => {
    const deg = +/rotate\((-?[\d.]+)deg\)/.exec(document.querySelector('.wspin-outer .wheel-disc').style.transform)[1];
    const at = ((((w ? 270 : 0) - deg) % 360 + 360) % 360) / 3.6;   // the desktop pointer is on the left (handoff 08)
    return window.MosjesWheelRules.segments().find((s) => at >= s.from && at < s.to).id;
  }, wide);
};
const noSideways = async (page) => {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
};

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
/* Fix the clock (local time) and the rolls, then draw Home again. */
async function fake(page, when, rolls, ms = 1200) {
  await page.evaluate(([w, r, m]) => {
    const W = window.MosjesWheel;
    W.now = () => new Date(w);
    if (r) { let i = 0; W.rng = () => r[Math.min(i++, r.length - 1)]; }
    W.SPIN_MS = m;
    W.INNER_MS = m;
    window.Shell.showNow('dashboard');
  }, [when, rolls, ms]);
}

for (const [name, use] of [['Phone (Pixel 8 Pro)', PIXEL], ['Desktop 1920x1080', DESKTOP]]) {
  test.describe(name, () => {
    test.use(use);

    test('A free extra spin (present of 16 Dec): the button after the daily one, then locked', async ({ page }) => {
      const errors = await loggedIn(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.createdAt = Date.UTC(2026, 11, 9); window.MosjesGifts.apply(p); }));
      await fake(page, '2026-12-16T15:00:00', [...spin(ROLL.c250), ...spin(ROLL.c500)]);
      const start = (await me(page)).coins;
      await expect(page.locator('#screen [data-wheel-spin]')).toHaveText('Spin');
      await openShow(page); await throwIt(page); await nice(page);
      await expect(page.locator('#screen [data-wheel-spin]')).toHaveText('Extra spin');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/extra-spin-' + name.split(' ')[0] + '.png' });
      await openShow(page); await throwIt(page);
      await expect(page.locator('.wspin [data-wheel-prize=c500]')).toBeVisible();
      await nice(page);
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-spin]')).toHaveCount(0);
      const after = await me(page);
      expect([after.coins - start, after.daily.extraSpins, after.daily.wheel.streak]).toEqual([750, 0, 1]);
      await noSideways(page);
      expect(errors).toEqual([]);
    });

    test('Spin once: 250 coins, then locked until midnight, then a new spin', async ({ page }) => {
      const errors = await loggedIn(page);
      await fake(page, '2026-12-04T15:00:00', spin(ROLL.c250));
      const start = (await me(page)).coins;
      await expect(box(page)).toHaveAttribute('data-wheel', 'ready');
      await openShow(page);
      await expect(show(page)).toHaveAttribute('data-state', 'ready');
      expect((await me(page)).coins).toBe(start);   // opening it is not spinning
      await expect(page.locator('.wspin .wspin-pot b')).toHaveText('5.000');
      await throwIt(page);
      await expect(show(page)).toHaveAttribute('data-state', 'spinning');
      await expect(show(page)).toHaveAttribute('data-state', 'won');
      expect(await underPin(page)).toBe('c250');
      await expect(page.locator('.wspin [data-wheel-prize=c250] .wspin-big')).toHaveText('+250');
      await expect(page.locator('.wspin .wspin-say')).toHaveText('You won 250 coins!');
      await expect(page.locator('.wspin .wspin-inner svg')).toHaveCount(0);   // the inner wheel is not drawn before BONUS
      expect(await page.evaluate(() => window.MosjesWheelSound.debug().ticks)).toBeGreaterThan(8);
      expect(await page.evaluate(() => window.MosjesWheelSound.debug().wins)).toEqual([1]);
      await noSideways(page);
      await nice(page);
      await expect(show(page)).toHaveCount(0);
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('Today you won 250 coins.');
      await expect(page.locator('#screen [data-wheel-clock]')).toHaveText('9:00:00');
      const after = await me(page);
      expect(after.coins).toBe(start + 250);
      expect(after.daily.wheel).toEqual({ day: '2026-12-04', prize: 'c250', streak: 1 });
      expect(Object.values(after.ledger.days).map((d) => d.by.spin)).toContain(250);
      await expect(page.locator('#screen .dash-top [data-k=coins]')).toHaveText(String(start + 250));
      // The same day, later and after drawing the screen again: still locked, no Spin button.
      await fake(page, '2026-12-04T23:59:58', spin(ROLL.pack5));
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-spin]')).toHaveCount(0);
      // Past midnight the countdown hands back the Spin button by itself; 5 packs, and straight on to open them.
      await page.evaluate(() => { window.MosjesWheel.now = () => new Date('2026-12-05T00:00:01'); window.MosjesWheel.rng = () => 0.7; });
      await expect(box(page)).toHaveAttribute('data-wheel', 'ready', { timeout: 3000 });
      await openShow(page);
      await throwIt(page);
      await expect(page.locator('.wspin [data-wheel-prize=pack5]')).toContainText('5 packs!');
      expect(await underPin(page)).toBe('pack5');
      const next = await me(page);
      expect(next.coins).toBe(start + 250);
      expect(next.packs['obby-crew']).toBe(5);
      expect(next.daily.wheel.streak).toBe(2);
      await expect(page.locator('#screen .dnav a[href="#store"] .nav-packs')).toHaveText('5');
      if (name.startsWith('Desktop')) expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(1080);
      await page.locator('.wspin [data-wspin=go]').click();
      await expect.poll(() => route(page)).toBe('packs');
      await expect(show(page)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('Every bought pack grows the jackpot; POT takes it all and it starts again', async ({ page }) => {
      const errors = await loggedIn(page);
      const bought = await page.evaluate(() => {
        const S = window.MosjesStore;
        window.MosjesSave.changeMe((p) => { p.coins = 3000; });
        return [S.buy('obby-crew', 5).cost, S.buy('alt-art', 1).cost, S.buy('frosty', 2).cost, S.buy('alt-art', 50).error !== undefined];
      });
      expect(bought).toEqual([1250, 500, 600, true]);   // the refused one adds nothing
      await fake(page, '2026-12-04T15:00:00', spin(ROLL.pot));
      await expect(page.locator('#screen .dwheel [data-pot]')).toHaveText('5.235');
      const start = (await me(page)).coins;
      await openShow(page);
      await throwIt(page);
      await expect(show(page)).toHaveAttribute('data-state', 'won');
      expect(await underPin(page)).toBe('pot');
      await expect(page.locator('.wspin .wspin-jack')).toHaveText('JACKPOT');
      await expect(page.locator('.wspin .wspin-big')).toHaveText('+5235');
      const p = await me(page);
      expect(p.coins).toBe(start + 5235);
      expect(p.daily.wheel).toEqual({ day: '2026-12-04', prize: 'pot', streak: 1, coins: 5235 });
      await nice(page);
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('the jackpot: 5.235 coins');
      await expect(page.locator('#screen .dwheel [data-pot]')).toHaveText('5.000');   // started again
      expect(errors).toEqual([]);
    });

    test('BONUS: the slice slides to its middle, the inner wheel opens and spins the other way, and pays 100,000 coins', async ({ page }) => {
      const errors = await loggedIn(page);
      await fake(page, '2026-12-04T15:00:00', spin(ROLL.bonus, INNER.k100), 1500);
      const start = (await me(page)).coins;
      await openShow(page);
      await expect(page.locator('.wspin')).not.toContainText('Fuzzy');          // a surprise: no inner name before BONUS
      await expect(page.locator('.wspin')).not.toContainText('Wavey');
      await expect(page.locator('.wspin .wspin-inner svg')).toHaveCount(0);
      await throwIt(page);
      await expect(show(page)).toHaveAttribute('data-state', 'bonus', { timeout: 6000 });
      await expect(page.locator('.wspin .wspin-title')).toHaveText('BONUS WHEEL');
      await expect(page.locator('.wspin .wspin-inner svg')).toHaveCount(1);
      if (SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: SHOTS + '/bonus-' + (name.startsWith('Phone') ? 'phone' : 'desktop') + '.png' }); }
      await expect(show(page)).toHaveAttribute('data-state', 'won', { timeout: 6000 });
      await expect(page.locator('.wspin [data-wheel-prize=k100] .wspin-big')).toContainText('+100000');
      expect((await me(page)).coins).toBe(start + 100000);
      expect((await me(page)).daily.wheel).toEqual({ day: '2026-12-04', prize: 'bonus', streak: 1, inner: 'k100' });
      expect(await page.evaluate(() => document.documentElement.dataset.potHold || '')).toBe('');
      await nice(page);
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('Today you won 100.000 coins');
      expect(errors).toEqual([]);
    });

    test('A reload while the inner wheel turns keeps the inner prize: no second spin', async ({ page }) => {
      const errors = await loggedIn(page);
      const now = await page.evaluate(() => new Date().toISOString());
      await fake(page, now, spin(ROLL.bonus, INNER.k50), 4000);
      const start = (await me(page)).coins;
      await openShow(page);
      await throwIt(page);
      await expect(show(page)).toHaveAttribute('data-state', 'bonus-spin', { timeout: 30000 });
      await page.reload();
      await expect.poll(() => route(page)).toBe('dashboard');
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('Today you won 50.000 coins');
      expect((await me(page)).coins).toBe(start + 50000);
      expect(errors).toEqual([]);
    });

    test('A reload in the middle of the spin keeps the prize: no second spin', async ({ page }) => {
      const errors = await loggedIn(page);
      const now = await page.evaluate(() => new Date().toISOString());
      await fake(page, now, spin(ROLL.c500), 20000);
      const start = (await me(page)).coins;
      await openShow(page);
      await throwIt(page);
      await expect(show(page)).toHaveAttribute('data-state', 'spinning');
      await page.keyboard.press('Escape');   // no leaving half way
      await expect(show(page)).toHaveCount(1);
      await expect(page.locator('.wspin .wspin-x')).toBeHidden();
      await page.reload();
      await expect.poll(() => route(page)).toBe('dashboard');
      await expect(box(page)).toHaveAttribute('data-wheel', 'done');
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('Today you won 500 coins');
      expect((await me(page)).coins).toBe(start + 500);
      expect(errors).toEqual([]);
    });

    test('A Confetti card on the 7th day in a row: the card, 3 Duure packs on top, all yours', async ({ page }) => {
      const errors = await loggedIn(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.daily.wheel = { day: '2026-12-09', prize: 'c50', streak: 6 }; }));
      await fake(page, '2026-12-10T12:00:00', [ROLL.confetti, 0, 0]);   // the card: the first of the deck
      await expect(page.locator('#screen [data-wheel-streak]')).toHaveAttribute('data-wheel-streak', '6');
      await openShow(page);
      await throwIt(page);
      await expect(show(page)).toHaveAttribute('data-state', 'won');
      await expect(show(page)).toHaveAttribute('data-tier', '3');
      const p = await me(page), first = await page.evaluate(() => window.MOSJES_DECK.cards[0]);
      expect(p.daily.wheel).toEqual({ day: '2026-12-10', prize: 'confetti', streak: 7, card: first.id, bonus: true });
      expect(p.copies[first.id].some((c) => c.finish === 'confetti')).toBe(true);
      // A wheel card is always perfect (Gandalf, 20 Dec): all four parts 10, so it grades Gem Mint 10.
      const won = p.copies[first.id].filter((c) => c.finish === 'confetti').pop();
      expect([won.scores.centering, won.scores.corners, won.scores.surface, won.scores.print]).toEqual([10, 10, 10, 10]);
      expect(await page.evaluate((s) => window.MosjesCopies.gradeOf(s), won.scores)).toBe(10);
      await expect(page.locator('.wspin .wspin-mint')).toHaveText('Mint 10');
      expect(p.packs.duure).toBe(3);
      await expect(page.locator('.wspin .wspin-card')).toBeVisible();
      await expect(page.locator('.wspin .wspin-bonus')).toContainText('3 Duure packs');
      await expect(page.locator('.wspin [data-wheel-streak]')).toHaveAttribute('data-wheel-streak', '7');
      if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/confetti-' + (name.startsWith('Phone') ? 'phone' : 'desktop') + '.png' }); }
      await nice(page);
      await expect(page.locator('#screen [data-wheel-won]')).toContainText('Today you won a Mint 10 Confetti ' + first.name + ' and 3 Duure packs.');
      expect(errors).toEqual([]);
    });
  });
}

test.describe('Less motion', () => {
  test.use(PIXEL);
  test('A short turn, no confetti and no flash, the prize just the same', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = await loggedIn(page);
    await fake(page, '2026-12-04T15:00:00', spin(ROLL.pot), 7000);
    await openShow(page);
    const t0 = Date.now();
    await throwIt(page);
    await expect(show(page)).toHaveAttribute('data-state', 'won');
    expect(Date.now() - t0).toBeLessThan(3000);
    expect(await underPin(page)).toBe('pot');
    await expect(page.locator('.wspin .wp-layer')).toHaveCount(0);
    await expect(page.locator('.wspin .wspin-big')).toHaveText('+5000');
    expect(errors).toEqual([]);
  });
});

test.describe('Screenshots for Gandalf', () => {
  test.skip(!SHOTS, 'only with SHOT_DIR');
  for (const [size, use] of [['phone', PIXEL], ['desktop', DESKTOP]]) {
    test.describe(size, () => {
      test.use(use);
      test('home, wheel, slow-down, jackpot, after', async ({ page }) => {
        const errors = await loggedIn(page);
        await fake(page, '2026-12-10T12:00:00', spin(ROLL.pot), 5000);
        await page.locator('#screen .dwheel').scrollIntoViewIfNeeded();
        await page.screenshot({ path: SHOTS + '/home-' + size + '.png' });
        await openShow(page);
        await page.waitForTimeout(400);
        await page.screenshot({ path: SHOTS + '/ready-' + size + '.png' });
        await throwIt(page);
        await page.waitForTimeout(4200);
        await page.screenshot({ path: SHOTS + '/slow-' + size + '.png' });
        await expect(show(page)).toHaveAttribute('data-state', 'won');
        await page.waitForTimeout(700);
        await page.screenshot({ path: SHOTS + '/jackpot-' + size + '.png' });
        await page.waitForTimeout(3500);
        await page.screenshot({ path: SHOTS + '/after-' + size + '.png' });
        await nice(page);
        await page.locator('#screen .dwheel').scrollIntoViewIfNeeded();
        await page.screenshot({ path: SHOTS + '/done-' + size + '.png' });
        expect(errors).toEqual([]);
      });
    });
  }
});
