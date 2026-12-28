// Nice or Ice (Gandalf, 28 Dec 2026): swipe every card, right = nice, left = ice; mouse, finger, buttons or arrow keys. The
// Collection's kinds as chips. On Sunday 20:00 the most beautiful and the ugliest card come out. ?local: the profiles are the players.
// Run: BENCH_PORT=5612 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/vote.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const WEEK = 7 * 24 * 3600 * 1000;

async function start(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); localStorage.clear();
    ['Coert', 'Michelle', 'Gandalf'].forEach((n) => { S.create(n); S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); });
  });
  await page.reload();
  await page.evaluate(() => { location.hash = 'dashboard'; });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  return errors;
}
const pop = (page) => page.locator('.vote-pop');
const top = (page) => page.locator('.vote-card.is-top');
const topId = (page) => top(page).getAttribute('data-id');
const mine = (page) => page.evaluate(() => { const v = window.MosjesVotes.mine(); return { nice: v.nice, ice: v.ice }; });
/* The next card is on top once the count moved. */
const count = (page, n) => expect(page.locator('.vote-n')).toHaveText(new RegExp('^' + n + ' / '));

for (const [size, w, h] of [['desktop', 1920, 1080], ['phone', 390, 844], ['small phone', 360, 640]]) {
  test.describe(size, () => {
    const touch = size !== 'desktop';
    test.use({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 });
    const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/' + size.replace(' ', '-') + '-' + name + '.png' }); } };
    async function pull(page, dx, hold) {
      const b = await top(page).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      if (touch) {
        const c = await page.context().newCDPSession(page), send = (type, px) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y }] });
        await send('touchStart', x);
        for (let i = 1; i <= 8; i++) await send('touchMove', x + dx * i / 8);
        if (hold) await hold();
        await send('touchEnd');
      } else {
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y, { steps: 8 });
        if (hold) await hold();
        await page.mouse.up();
      }
    }

    test('swipe, buttons, undo, kinds, and it is remembered', async ({ page }) => {
      const errors = await start(page);
      await page.evaluate(() => window.UI.animSetting('normal'));
      await shot(page, '0-home');
      await page.locator('#screen [data-vote-open]').click();
      await expect(pop(page)).toBeVisible();
      await count(page, 0);
      await shot(page, '1-vote');

      /* The whole card, the buttons and the X are inside the window, and nothing lies over anything else. */
      const out = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect(), all = { card: box('.vote-card.is-top'), ice: box('[data-vote=ice]'), nice: box('[data-vote=nice]'), x: box('.vote-x'), chips: box('.vote-chips') };
        const bad = Object.entries(all).filter(([, r]) => r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).map((e) => e[0]);
        const over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        ['ice', 'nice', 'x', 'chips'].forEach((k) => { if (over(all.card, all[k])) bad.push('card over ' + k); });
        return bad;
      });
      expect(out).toEqual([]);

      const a = await topId(page);
      await pull(page, 220, () => shot(page, '2-nice'));
      await count(page, 1);
      const b = await topId(page);
      expect(b).not.toBe(a);
      await pull(page, -220, () => shot(page, '3-ice'));
      await count(page, 2);
      expect(await mine(page)).toEqual({ nice: [a], ice: [b] });

      /* A small pull lets go: no vote. */
      const c = await topId(page);
      await pull(page, 30);
      await count(page, 2);
      expect(await topId(page)).toBe(c);

      await page.locator('[data-vote=ice]').click();
      await count(page, 3);
      await page.locator('[data-vote=undo]').click();
      await count(page, 2);
      expect(await topId(page)).toBe(c);
      expect((await mine(page)).ice).toEqual([b]);
      await page.keyboard.press('ArrowRight');
      await count(page, 3);
      await page.keyboard.press('ArrowLeft');
      await count(page, 4);
      expect((await mine(page)).nice).toEqual([a, c]);

      /* Only one kind, as in the Collection. */
      await page.locator('.vote-chips [data-kind=place]').click();
      const kind = await page.evaluate((id) => window.MOSJES_DECK.cards.find((x) => x.id === id).kind, await topId(page));
      expect(kind).toBe('place');
      await page.keyboard.press('Escape');
      await expect(pop(page)).toHaveCount(0);

      /* After a reload you go on where you were; Home no longer asks, your menu has it. */
      await page.reload();
      await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
      await expect(page.locator('#screen [data-vote-open]')).toHaveCount(0);
      await page.locator('[data-me-menu]:visible').click();
      await page.locator('#me-menu [data-me=vote]').click();
      await count(page, 4);
      expect(errors).toEqual([]);
    });

    test('all done, then the results on Sunday', async ({ page }) => {
      const errors = await start(page);
      await page.evaluate((WEEK) => {
        const V = window.MosjesVotes, S = window.MosjesSave, ids = window.MOSJES_DECK.cards.map((c) => c.id);
        const say = (name, nice, ice) => { S.use(S.findByName(name).id); nice.forEach((id) => V.put(id, 'nice')); ice.forEach((id) => V.put(id, 'ice')); };
        const [m1, m2, m3] = window.MOSJES_DECK.cards.filter((c) => c.kind === 'mosje').map((c) => c.id), pl = window.MOSJES_DECK.cards.find((c) => c.kind === 'place').id;
        window.picks = { m1, m2, m3, pl };
        say('Coert', [m1, m2, pl], [m3]);
        say('Michelle', [m1, pl], [m3, m2]);
        say('Gandalf', [m1], ids.filter((id) => id !== m1));
      }, WEEK);
      const picks = await page.evaluate(() => window.picks);
      await page.evaluate(() => window.MosjesVoteUI.open());
      await expect(page.locator('.vote-done')).toContainText('Sunday');
      await expect(page.locator('[data-vote-view=results]')).toHaveCount(0);   // nothing before it is Sunday
      await shot(page, '4-done');
      await page.keyboard.press('Escape');

      await page.evaluate((WEEK) => { const M = window.MarketService, now = M.now.bind(M); M.now = () => now() + WEEK; }, WEEK);
      await page.evaluate(() => { location.hash = 'collection'; });
      await expect(page.locator('body')).toHaveAttribute('data-route', 'collection');
      await page.evaluate(() => { location.hash = 'dashboard'; });
      await page.locator('#screen [data-vote-open]', { hasText: 'results' }).click();
      await expect(page.locator('.vote-win[data-side=nice] [data-place="1"]')).toHaveAttribute('data-id', picks.m1);
      await expect(page.locator('.vote-win[data-side=ice] [data-place="1"]')).toHaveAttribute('data-id', picks.m3);
      await expect(page.locator('.vote-win[data-side=nice]')).toContainText('3 of 3');
      await shot(page, '5-results');
      /* The small cards draw as a card does: their Weak and Retreat line stays at the bottom, on one line. */
      const foot = page.locator('.vote-next .mc .mft').first();
      expect((await foot.boundingBox()).height).toBeLessThan(20);
      await page.locator('.vote-chips [data-kind=place]').click();
      await expect(page.locator('.vote-win[data-side=nice] [data-place="1"]')).toHaveAttribute('data-id', picks.pl);
      /* A new week: every card can be voted on again. */
      await page.locator('[data-vote-view=vote]').click();
      await count(page, 0);
      expect(errors).toEqual([]);
    });
  });
}
