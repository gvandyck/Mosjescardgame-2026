// The Weekend Trader (design-weekend-trader.md and design-autograph.md, 8 Dec 2026): the way in, the trade, the Traded
// Slab, your autograph and the days he is away. On this device (?local), on the market's own clock. Phone and desktop.
// Run: BENCH_PORT=5587 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trader
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 395, height: 800 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/* Two quick taps (clicks on a computer) on the same spot. */
async function doubleTap(page, locator, mobile) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  for (let i = 0; i < 2; i++) {
    if (mobile) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    await page.waitForTimeout(100);
  }
}

/* A player in the weekend, with one slab more than he asks for (plus `extra` more), one that doesn't fit, and coins
   for a gold pen. */
async function seed(page, extra = 0) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    window.MosjesSave.reset();
    window.MosjesSave.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
  });
  const asked = await page.evaluate(async (more) => {
    const M = window.MarketService;
    await M.dev.reset();
    const h = window.MosjesRuil.hours(M.now());
    if (!h.open) await M.dev.jump(h.opensAt - M.now() + 3600e3);
    const r = (await M.ruilVisit()).requests[0];
    const slab = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', at: 1000 + id.length, cert: 100 + +id.slice(1),
      scores: { centering: grade, corners: grade, surface: grade, print: grade, v: 2 } });
    /* A sum of slabs (9 Dec): the dearest Fuzzy 10s reach it at once; the one that does not fit is a listed slab. */
    const finish = r.upTo ? 'dubbel' : r.finishes.length > 1 ? 'holo' : r.finishes[0];
    const dear = r.upTo ? r.cards.slice().sort((a, b) => window.MosjesMarketPrices.value(b, 10, 'dubbel') - window.MosjesMarketPrices.value(a, 10, 'dubbel')) : r.cards;
    const unfit = r.upTo ? null : window.MosjesMarketPrices.cards().find((c) => r.cards.indexOf(c.id) < 0);
    window.MosjesSave.changeMe((p) => {
      for (let i = 0; i <= r.count; i++) p.slabs.push(slab('t' + i, dear[i % dear.length], 10, finish));
      const odd = slab('t9', unfit ? unfit.id : r.cards[0], unfit ? 10 : 5, 'normal');
      p.slabs.push(odd);
      for (let i = 0; i < more; i++) p.slabs.push(slab('x' + i, dear[i % dear.length], 10, finish));
      p.coins = 400000;
      window.MosjesLevel.settle(p);
      p.xp.seen = window.MosjesLevel.of(p);
    });
    /* Really for sale: a mark without a listing is taken off again by the Market itself. */
    if (r.upTo) { const out = await M.listForPlayers('t9', 100); if (out.error) throw new Error(out.error); }
    return { label: r.label, count: r.count, prize: r.prize };
  }, extra);
  await page.goto(URL + '#dashboard');
  await page.reload();
  return { errors, asked };
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('in town: from Home to him, hand in slabs, get the Traded Slab, which only players buy', async ({ page }) => {
      const { errors, asked } = await seed(page);
      const bar = page.locator('.mk-banner.trader');
      await expect(bar).toContainText('Daggoe Van Obby is in town');
      await shot(page, 'trader-lobby-' + name);
      await bar.click();
      await expect(page.locator('.tr-who')).toContainText('In town until Sunday 23:59');
      expect(await page.locator('.app-title').evaluate((h) => h.scrollWidth <= h.clientWidth)).toBe(true);   // the name is never cut
      await expect(page.locator('.tr-ask h2')).toHaveText(asked.label);
      await expect(page.locator('.tr-prize .mk')).toHaveAttribute('aria-label', 'Signed by Obby House');
      await expect(page.locator('.tr-auto')).toContainText('5 of 5 left this weekend');
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'trader-home-' + name);

      await page.locator('[data-pick]').click();
      await expect(page.locator('.tr-pk')).toHaveCount(asked.count + 1);   // the one that doesn't fit is not shown
      await expect(page.locator('[data-next]')).toBeDisabled();
      for (const id of (await page.locator('.tr-tick').evaluateAll((l) => l.map((b) => b.dataset.slab))).slice(0, asked.count)) await page.locator('.tr-tick[data-slab="' + id + '"]').click();
      await expect(page.locator('.tr-pk.on')).toHaveCount(asked.count);
      await expect(page.locator('[data-next]')).toBeEnabled();
      await shot(page, 'trader-pick-' + name);
      const picked = await page.locator('.tr-pk.on .tr-tick').evaluateAll((l) => l.map((b) => b.dataset.slab));
      await page.locator('[data-next]').click();
      await expect(page.locator('.tr-warn')).toContainText('You lose');
      await expect(page.locator('.tr-warn')).toContainText('on your profile');
      await shot(page, 'trader-sure-' + name);
      await page.locator('[data-keep]').click();
      await expect(page.locator('.tr-pk.on')).toHaveCount(asked.count);   // still picked
      await page.locator('[data-next]').click();
      await page.locator('[data-give]').click();
      await expect(page.locator('.tr-won .mk')).toHaveAttribute('aria-label', 'Signed by Obby House');
      await shot(page, 'trader-traded-' + name);
      const p = await me(page);
      expect(picked.filter((id) => p.slabs.some((s) => s.id === id))).toEqual([]);
      const got = p.slabs.filter((s) => s.ruil);
      expect(got).toHaveLength(1);
      expect(got[0]).toMatchObject({ cardId: asked.prize, grade: 10, finish: 'wavey', signedBy: 'obby' });

      await page.locator('[data-see]').click();
      await expect(page.locator('.detail-stage .mk')).toBeVisible();
      await expect(page.locator('.slab-listed')).toContainText('Only players buy it');
      await expect(page.locator('[data-do=sell]')).toHaveCount(0);   // the Market doesn't buy it
      await expect(page.locator('[data-do=put-up]')).toBeVisible();   // players may (Gandalf, 1 Jan 2027)
      await shot(page, 'trader-vault-' + name);

      await page.evaluate(() => window.Shell.go('trader'));
      await expect(page.locator('.tr-who')).toContainText('Done for this weekend');
      await expect(page.locator('[data-pick]')).toHaveCount(0);
      await shot(page, 'trader-done-' + name);
      expect(errors).toEqual([]);
    });

    test('your autograph: try it, pick the gold pen, pay once, and it can’t be signed again', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(() => window.Shell.go('trader'));
      await page.locator('[data-sign]').click();
      await expect(page.locator('.tr-try .mk')).toHaveAttribute('aria-label', 'Signed by Gandalf');
      await expect(page.locator('[data-next]')).toHaveText('Sign for 100.000');
      await shot(page, 'sign-silver-' + name);
      await page.locator('[data-ink=gold]').click();
      await expect(page.locator('[data-next]')).toHaveText('Sign for 150.000');
      expect((await page.locator('[data-next]').boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'sign-gold-' + name);
      const id = await page.locator('.tr-pk.on').getAttribute('data-slab');
      await page.locator('[data-next]').click();
      await expect(page.locator('.tr-warn')).toContainText('you pay again');
      await shot(page, 'sign-sure-' + name);
      await page.locator('[data-write]').click();
      await expect(page.locator('.tr-mid .tr-note')).toHaveText('4 of 5 left this weekend.');
      await shot(page, 'sign-done-' + name);
      const p = await me(page), s = p.slabs.find((x) => x.id === id);
      expect(p.coins).toBe(250000);
      expect(s.signedBy).toBe('player');
      expect(s.sign).toMatchObject({ name: 'Gandalf', ink: 'gold' });

      await page.locator('[data-done]').click();
      await expect(page.locator('.tr-auto')).toContainText('4 of 5 left');
      await page.locator('[data-sign]').click();
      await page.locator('[data-slab="' + id + '"]').click();
      await expect(page.locator('[data-next]')).toHaveText('Sign again for 100.000');   // since 26 Dec: pay again
      await page.locator('[data-next]').click();
      await expect(page.locator('.tr-warn')).toContainText('This replaces “Gandalf” for good');
      await page.locator('[data-back]').click();
      await page.evaluate(() => window.Shell.go('slabs'));
      await expect(page.locator('.slab-tile[data-open="' + id + '"] .mk')).toBeVisible();
      await page.evaluate(() => window.Shell.go('collection'));   // and on the Collection page, on the card
      await expect(page.locator('.vault .slab[data-slab="' + id + '"] .slab-card .mk')).toBeVisible();
      await shot(page, 'sign-vault-' + name);
      expect(errors).toEqual([]);
    });

    test('a free signature from a present: both pens say Free, no coins are paid, and it is gone after (Gandalf, 26 Dec)', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.coins = 0; p.stats = Object.assign({}, p.stats, { freeSigns: 1 }); }); window.Shell.go('trader'); });
      await expect(page.locator('.tr-auto')).toContainText('1 free signature');
      await page.locator('[data-sign]').click();
      await expect(page.locator('.tr-pen')).toHaveText([/Free/, /Free/]);
      await page.locator('[data-ink=gold]').click();
      await expect(page.locator('[data-next]')).toHaveText('Sign for free');
      await shot(page, 'sign-free-' + name);
      await page.locator('[data-next]').click();
      await expect(page.locator('[data-write]')).toHaveText('Write it in gold · free');
      await page.locator('[data-write]').click();
      await expect(page.locator('.tr-mid .tr-note')).toHaveText('5 of 5 left this weekend.');
      const p = await me(page);
      expect([p.coins, p.stats.freeSigns, p.slabs.filter((s) => s.signedBy === 'player').length]).toEqual([0, 0, 1]);
      await page.locator('[data-done]').click();
      await expect(page.locator('.tr-auto')).toContainText('You need 100.000 more');
      expect(errors).toEqual([]);
    });

    test('signing a No. 1 says it is worth 10.000 more, and it is; a No. 2 stays the same (Gandalf, 29 Dec)', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(() => { window.MosjesMarketConfig.swing.amount = 0; });   // the market's mood drifts by the second
      await page.evaluate(() => window.MosjesSave.changeMe((p) => {
        p.stats = Object.assign({}, p.stats, { freeSigns: 2 });
        const [a, b] = p.slabs;
        a.topper = { no: 1, of: 1 }; Object.assign(b, { cardId: a.cardId, topper: { no: 2, of: 2 } });
      }));
      const now = (id) => page.evaluate((id) => { const s = window.MosjesSave.me().slabs.find((x) => x.id === id); return [window.MarketService.sellNow(s), window.MosjesWorth.slab(s), window.MosjesSwapWorth.of(s)]; }, id);
      for (const [id, plus, line] of [['t0', 10000, 'This is a No. 1: signed, it is worth 10.000 more.'], ['t1', 0, 'the sell price stays the same.']]) {
        const was = await now(id);
        await page.evaluate((id) => window.MosjesTraderSign.open(id), id);
        await page.locator('[data-next]').click();
        await expect(page.locator('.tr-warn')).toContainText(line);
        if (plus) await shot(page, 'sign-no1-' + name);
        await page.locator('[data-write]').click();
        await expect(page.locator('.tr-mid .tr-note')).toBeVisible();
        expect(await now(id)).toEqual(was.map((v) => v + plus));
        await page.locator('[data-done]').click();
      }
      expect(errors).toEqual([]);
    });

    test('late: after the told time he is "running a bit late" (no word on how long), then he is in town', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(async () => {
        const M = window.MarketService, R = window.MosjesRuil;
        await M.dev.jump(R.hours(M.now()).closesAt - M.now() + 3600e3);   // the night after
        const h = R.hours(M.now());
        await M.dev.jump(h.opensAt + 1000 - M.now());                      // 1 s after the told time
        window.Shell.showNow('dashboard');
      });
      await expect(page.locator('.mk-banner.trader')).toContainText('He just called, he’s running a bit late');
      await page.locator('.mk-banner.trader').click();
      await expect(page.locator('.tr-who')).toContainText('He is on his way');
      await expect(page.locator('.tr-big')).toContainText('running a bit late');
      await expect(page.locator('[data-pick], [data-sign]')).toHaveCount(0);
      await shot(page, 'trader-late-' + name);
      await page.evaluate(async () => { const M = window.MarketService; await M.dev.jump(window.MosjesRuil.hours(M.now()).arrivesAt + 1000 - M.now()); window.Shell.showNow('dashboard'); });
      await expect(page.locator('.mk-banner.trader')).toContainText('in town');
      expect(errors).toEqual([]);
    });
    test('the whole weekend: in town Friday evening, Saturday and Sunday night; gone on Monday (Gandalf, 20 Dec)', async ({ page }) => {
      const { errors } = await seed(page);
      // from after this visit to the next one, then through that weekend (the market clock only goes forward)
      const friday = await page.evaluate(async () => {
        const M = window.MarketService, R = window.MosjesRuil;
        await M.dev.jump(R.hours(M.now()).closesAt - M.now() + 3600e3);
        return R.hours(M.now());
      });
      const local = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
      const stops = [
        [friday.opensAt + 45 * 60e3, 'Fri 19:15', true],
        [friday.opensAt + 19.5 * 3600e3, 'Sat 14:00', true],
        [friday.closesAt - 30 * 60e3, 'Sun 23:30', true],
        [friday.closesAt + 9 * 3600e3, 'Mon 09:00', false]
      ];
      for (const [at, when, open] of stops) {
        expect(local(at)).toBe(when);
        await page.evaluate(async (t) => { const M = window.MarketService; await M.dev.jump(t - M.now()); window.Shell.showNow('dashboard'); }, at);
        await expect(page.locator('.hero-copy')).toBeVisible();
        if (open) {
          await expect(page.locator('.mk-banner.trader'), when).toContainText('Until Sunday 23:59');
          await page.locator('.mk-banner.trader').click();
          await expect(page.locator('.tr-who'), when).toContainText('In town until Sunday 23:59');
          await expect(page.locator('[data-pick]'), when).toHaveCount(1);
        } else {
          await expect(page.locator('.mk-banner.trader'), when).toHaveCount(0);
          await page.evaluate(() => window.Shell.go('trader'));
          await expect(page.locator('.tr-who'), when).toContainText('He is not in town');
          await expect(page.locator('.tr-big'), when).toContainText('Friday');
        }
        await shot(page, 'trader-weekend-' + when.replace(/\W+/g, '-') + '-' + name);
      }
      expect(errors).toEqual([]);
    });
    test('away: no banner on Home or the Market, his tab says he is away, and he sells nothing', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(async () => {
        const M = window.MarketService;
        await M.dev.jump(window.MosjesRuil.hours(M.now()).closesAt - M.now() + 3600e3);   // 01:00 the night after
        window.Shell.showNow('dashboard');
      });
      await expect(page.locator('.hero-copy')).toBeVisible();
      await expect(page.locator('.mk-banner.trader')).toHaveCount(0);
      await page.evaluate(() => window.Shell.go('market'));
      await expect(page.locator('.mh-tabs')).toBeVisible();
      await expect(page.locator('.mk-banner.trader')).toHaveCount(0);   // 21 Dec: his own tab, no banner
      await shot(page, 'trader-market-away-' + name);
      await page.locator('.mh-tab[href="#trader"]').click();
      await expect(page.locator('.tr-who')).toContainText('He is not in town');
      await expect(page.locator('.tr-big')).toContainText('day');
      await expect(page.locator('[data-pick], [data-sign]')).toHaveCount(0);
      await shot(page, 'trader-away-' + name);
      await page.evaluate(() => window.Shell.go('trader-sign'));
      await expect(page).toHaveURL(/#trader$/);
      expect(errors).toEqual([]);
    });

    test('a double tap does not skip "Sure?": nothing is paid or handed over', async ({ page }) => {
      const { errors, asked } = await seed(page);
      await page.evaluate(() => window.Shell.go('trader-sign'));
      await doubleTap(page, page.locator('[data-next]'), mobile);
      await expect(page.locator('.tr-warn')).toContainText('you pay again');
      await page.waitForTimeout(500);
      expect((await me(page)).coins).toBe(400000);

      await page.evaluate(() => window.Shell.go('trader'));
      await page.locator('[data-pick]').click();
      await expect(page.locator('.tr-pk').first()).toBeVisible();
      for (const id of (await page.locator('.tr-tick').evaluateAll((l) => l.map((b) => b.dataset.slab))).slice(0, asked.count)) await page.locator('.tr-tick[data-slab="' + id + '"]').click();
      await doubleTap(page, page.locator('[data-next]'), mobile);
      await expect(page.locator('.tr-warn')).toContainText('You lose');
      await page.waitForTimeout(500);
      expect((await me(page)).slabs.filter((s) => s.ruil)).toEqual([]);
      await page.locator('[data-give]').click();   // a tap a moment later does work
      await expect(page.locator('.tr-won')).toBeVisible();

      // and Back from the Vault gets you out again, not stuck on the Trader
      await page.locator('[data-see]').click();
      await expect(page.locator('body')).toHaveAttribute('data-route', 'slab');
      for (let i = 0; i < 6 && !/#dashboard$/.test(page.url()); i++) { await page.goBack(); await page.waitForTimeout(400); }
      await expect(page).toHaveURL(/#dashboard$/);
      expect(errors).toEqual([]);
    });

    test('a name that says Obby can not be signed: the button says so and nothing is paid (Gandalf, 9 Dec)', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.name = '0bby House'; }));
      const coins = (await me(page)).coins;
      await page.evaluate(() => window.Shell.go('trader-sign'));
      await expect(page.locator('[data-next]')).toHaveText('That name can not be signed');
      await expect(page.locator('[data-next]')).toBeDisabled();
      await shot(page, 'sign-obby-' + name);
      expect((await me(page)).coins).toBe(coins);
      expect(errors).toEqual([]);
    });

    test('your own text, a hand to pick, and drag it where you want it (Gandalf, 26 Dec)', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(() => window.Shell.go('trader-sign'));
      const text = page.locator('[data-text]'), next = page.locator('[data-next]'), mk = page.locator('.tr-try .mk');
      await expect(text).toHaveValue('Gandalf');
      await expect(page.locator('[data-font]')).toHaveCount(4);
      const coins = (await me(page)).coins;
      for (const bad of ['The Obby House', 'TheObbyHouse', 'ObbyHouse', 'obby']) {
        await text.fill(bad);
        await expect(next).toHaveText('That name can not be signed');
        await expect(next).toBeDisabled();
        await expect(mk).toHaveCount(0);
      }
      await shot(page, 'text-blocked-' + name);
      await text.fill('');
      await expect(next).toHaveText('Type your text first');
      await text.pressSequentially('Voor Coert!');
      await expect(text).toBeFocused();
      await expect(mk).toHaveAttribute('aria-label', 'Signed by Voor Coert!');
      for (const font of ['pen', 'marker', 'quill', 'brush']) {
        await page.locator('[data-font=' + font + ']').click();
        await expect(page.locator('[data-font=' + font + ']')).toHaveAttribute('aria-pressed', 'true');
        await shot(page, 'text-' + font + '-' + name);
      }
      /* Drag it to the bottom, then far past the corner: it stays on the slab and off the label. */
      const mid = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
      await page.evaluate(() => window.scrollTo(0, 0));   // on a phone the hands are below the slab
      const slabBox = await page.locator('.tr-try .mslab').boundingBox(), from = mid(await mk.boundingBox());
      const drag = async (a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2); await page.mouse.move(b.x, b.y); await page.mouse.up(); };
      await drag(from, { x: from.x, y: from.y + slabBox.height * .3 });
      await expect.poll(async () => Math.round((mid(await mk.boundingBox()).y - from.y) / slabBox.height * 10)).toBe(3);
      await shot(page, 'text-moved-' + name);
      const low = mid(await mk.boundingBox());
      await drag(low, { x: low.x - 600, y: low.y - 600 });
      await page.mouse.move(2, 2);
      const label = await page.locator('.tr-try .mslab-label').boundingBox();
      const ink = await page.evaluate(() => { const b = document.querySelector('.tr-try .mk g').getBoundingClientRect(); return { x: b.x, y: b.y }; });
      expect(ink.x).toBeGreaterThan(slabBox.x - 6);
      expect(mid(await mk.boundingBox()).y).toBeGreaterThan(label.y + label.height);
      await page.locator('.tr-grab').focus();
      for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowDown');
      const id = await page.locator('.tr-pk.on').getAttribute('data-slab');
      expect(await noSideScroll(page)).toBe(true);
      expect((await me(page)).coins).toBe(coins);
      await next.click();
      await page.locator('[data-write]').click();
      await expect(page.locator('.tr-won .mk')).toHaveAttribute('aria-label', 'Signed by Voor Coert!');
      await shot(page, 'text-done-' + name);
      const sign = (await me(page)).slabs.find((x) => x.id === id).sign;
      expect(sign).toMatchObject({ name: 'Voor Coert!', font: 'brush' });
      expect(sign.x).toBeLessThan(.495);
      expect((await me(page)).coins).toBe(coins - 100000);

      /* Again on the same slab, for the same price. */
      await page.locator('[data-done]').click();
      await page.locator('[data-sign]').click();
      await page.locator('[data-slab="' + id + '"]').click();
      await expect(next).toHaveText('Sign again for 100.000');
      await page.locator('[data-text]').fill('Nieuw');
      await next.click();
      await expect(page.locator('.tr-warn')).toContainText('This replaces “Voor Coert!” for good');
      await shot(page, 'text-again-' + name);
      await page.locator('[data-write]').click();
      await expect(page.locator('.tr-won .mk')).toHaveAttribute('aria-label', 'Signed by Nieuw');
      expect((await me(page)).coins).toBe(coins - 200000);
      expect(errors).toEqual([]);
    });

    test('the size slider: bigger and smaller, never off the slab, and it stays on the slab after signing (Gandalf, 26 Dec)', async ({ page }) => {
      const { errors } = await seed(page);
      await page.evaluate(() => window.Shell.go('trader-sign'));
      await page.locator('[data-text]').fill('Aad');
      const bar = page.locator('[data-size]'), wide = (sel) => page.evaluate((q) => document.querySelector(q).clientWidth / document.querySelector(q).closest('.mslab').offsetWidth, sel);
      const usual = await wide('.tr-try .mk');
      for (const font of ['pen', 'brush', 'quill', 'marker']) {
        await page.locator('[data-font=' + font + ']').click();
        await bar.fill(await bar.getAttribute('max'));
        const out = await page.evaluate(() => { const m = document.querySelector('.tr-try .mk g').getBBox(); return m.width > 0; });
        expect(out).toBe(true);
        await shot(page, 'size-big-' + font + '-' + name);
      }
      await page.locator('[data-font=pen]').click();
      await bar.fill('150');
      expect(await wide('.tr-try .mk')).toBeCloseTo(usual * 1.5, 1);
      await expect(page.locator('.tr-try .mk g use')).toHaveCount(1);   // drawn once: 9 lines on top of each other had jagged edges
      expect(await noSideScroll(page)).toBe(true);
      const id = await page.locator('.tr-pk.on').getAttribute('data-slab');
      await page.locator('[data-next]').click();
      await page.locator('[data-write]').click();
      await expect(page.locator('.tr-won .mk')).toBeVisible();
      expect(await wide('.tr-won .mk')).toBeCloseTo(usual * 1.5, 1);
      expect((await me(page)).slabs.find((x) => x.id === id).sign.font).toBe('pen:150');
      expect(errors).toEqual([]);
    });

    test('remove a signature for free: only on a signed slab, after "Sure?", and no coins are paid (Gandalf, 26 Dec)', async ({ page }) => {
      const { errors } = await seed(page, 2);
      await page.evaluate(() => {
        window.MosjesSave.changeMe((p) => {
          p.coins = 0;
          Object.assign(p.slabs.find((s) => s.id === 'x0'), { signedBy: 'player', sign: { x: .5, y: .5, r: 0, at: 5, name: 'Gandalf' } });
          Object.assign(p.slabs.find((s) => s.id === 'x1'), { signedBy: 'obby', sign: { x: .5, y: .5, r: 0, at: 6 } });
        });
        window.Shell.go('trader-sign');
      });
      const off = page.locator('[data-off]'), one = async (id) => (await me(page)).slabs.find((s) => s.id === id);
      await page.locator('[data-slab=t0]').click();
      await expect(off).toHaveCount(0);
      await page.locator('[data-slab=x0]').click();
      await expect(off).toHaveText('Remove signature · free');
      expect((await off.boundingBox()).height).toBeGreaterThanOrEqual(44);
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'remove-try-' + name);
      await off.click();
      await expect(page.locator('.tr-warn')).toContainText('This removes “Gandalf” for good');
      await expect(page.locator('.tr-mid .mk')).toHaveCount(0);   // you see the slab without it
      await shot(page, 'remove-sure-' + name);
      await page.locator('[data-back]').click();
      expect((await one('x0')).signedBy).toBe('player');
      await off.click();
      await page.locator('[data-erase]').click();
      await expect(page.locator('#toast:visible')).toHaveText('Signature removed.');
      await expect(off).toHaveCount(0);
      const s = await one('x0');
      expect([s.signedBy, s.sign, (await me(page)).coins]).toEqual([undefined, undefined, 0]);
      await page.locator('[data-slab=x1]').click();
      await off.click();
      await expect(page.locator('.tr-warn')).toContainText('You can not write that one yourself');
      expect(errors).toEqual([]);
    });

    test('sort the slabs, and show only the signed ones to give them a new name (Gandalf, 26 Dec)', async ({ page }) => {
      const { errors } = await seed(page, 4);
      await page.evaluate(() => {
        window.MosjesSave.changeMe((p) => {
          p.slabs.find((s) => s.id === 'x1').grade = 3;
          Object.assign(p.slabs.find((s) => s.id === 'x2'), { signedBy: 'player', sign: { x: .5, y: .5, r: 0, at: 5, name: 'Gandalf' } });
          Object.assign(p.slabs.find((s) => s.id === 'x3'), { signedBy: 'obby', sign: { x: .5, y: .5, r: 0, at: 6 } });
        });
        window.Shell.go('trader-sign');
      });
      const ids = () => page.locator('.tr-pk').evaluateAll((l) => l.map((x) => x.dataset.slab)), all = (await me(page)).slabs.length;
      expect((await ids()).length).toBe(all);
      await page.locator('[data-text]').fill('Nieuw');
      await page.locator('.tr-shelf [data-sort=grade]').click();
      await page.locator('.tr-shelf [data-sort=grade]').click();   // again: turned round
      await expect(page.locator('.tr-shelf [data-sort=grade]')).toBeFocused();
      expect((await ids())[0]).toBe('x1');
      await expect(page.locator('[data-text]')).toHaveValue('Nieuw');
      await expect(page.locator('[data-show=signed]')).toHaveText('Signed 2');
      await page.locator('[data-show=signed]').click();
      expect((await ids()).sort()).toEqual(['x2', 'x3']);
      await expect(page.locator('[data-slab=x2]')).toContainText('Signed Gandalf');
      await expect(page.locator('[data-slab=x3]')).toContainText('Signed Obby House');
      await page.locator('[data-slab=x2]').click();
      await expect(page.locator('[data-next]')).toHaveText('Sign again for 100.000');
      await expect(page.locator('.tr-try .mk')).toHaveAttribute('aria-label', 'Signed by Nieuw');
      expect((await ids()).length).toBe(2);   // the choice stays while you pick
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'sort-signed-' + name);
      await page.locator('[data-show=bare]').click();
      expect((await ids()).length).toBe(all - 2);
      await page.locator('[data-show=""]').click();
      expect((await ids()).length).toBe(all);
      await page.locator('.tr-shelf').scrollIntoViewIfNeeded();
      await shot(page, 'sort-all-' + name);
      expect(errors).toEqual([]);
    });

    test('signing with a vault full of slabs: the pens and the button stay in reach', async ({ page }) => {
      const { errors } = await seed(page, 30);
      await page.evaluate(() => window.Shell.go('trader-sign'));
      await page.locator('.tr-pk').last().scrollIntoViewIfNeeded();
      await page.locator('.tr-pk').last().click();
      await expect(page.locator('[data-next]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('[data-ink=gold]')).toBeInViewport({ ratio: 1 });
      if (!mobile) await expect(page.locator('.tr-try .mk')).toBeInViewport();   // the preview stays beside the list
      expect(await noSideScroll(page)).toBe(true);
      await shot(page, 'sign-many-' + name);

      // from deep in the vault, "Sure?" opens at the top, and "Not now" brings you back where you were
      const deep = await page.evaluate(() => window.scrollY);
      expect(deep).toBeGreaterThan(200);
      await page.locator('[data-next]').click();
      await expect(page.locator('.tr-warn')).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await page.locator('[data-back]').click();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(deep);
      expect(errors).toEqual([]);
    });
  });
}
