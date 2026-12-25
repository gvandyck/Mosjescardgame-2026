// Bench v2: the display case and the trophy cabinet on the Profile (coin sinks, designs of 8 Dec 2026), yours and a
// friend's, at phone width and 1920×1080. The rules themselves: flex-shop.test.ts, flex-rent.test.ts, trophies.test.ts.
// Run: BENCH_PORT=5577 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs showcase profile
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 395, height: 780 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

// Gandalf with 14 slabs of every finish; opts: coins, level 20 or not, flex, stats.
async function seed(page, opts = {}) {
  await page.goto(URL);
  await page.evaluate((o) => {
    const S = window.MosjesSave, P = window.MOSJES_PACKS;
    const ids = Object.keys(P.rarity).filter((id) => window.MosjesEngine.def(id));
    const long = ids.slice().sort((a, b) => window.MosjesEngine.def(b).name.length - window.MosjesEngine.def(a).name.length);
    const fins = ['holo', 'normal', 'confetti', 'wavey'];
    const player = (name, extra) => {
      S.create(name);
      S.changeMe((p) => {
        Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: o.coins ?? 2000000, collection: {}, copies: {} });
        // the 3 longest names go on the Wavey 10 label, the one with the least room
        p.slabs = Array.from({ length: 14 }, (_, i) => ({ id: 'sl' + i, cardId: i < 3 ? long[i] : ids[i * 5 % ids.length], grade: i < 3 || !(i % 3) ? 10 : 9,
          finish: i < 3 ? 'wavey' : fins[i % 4], cert: 100 + i, at: i + 1, ...(i % 3 ? {} : { topper: { no: i + 1 } }) }));
        const xp = o.low ? 0 : 200000;
        p.xp = { total: xp, road: { duelist: xp, trader: 0, collector: 0 }, rewarded: 200, seen: 200, firsts: {} };
        p.stats = { games: 700, wins: 612, losses: 88, packsOpened: 1840, graded: 30, salesCoins: 0, ...(o.stats || {}) };
        Object.assign(p, extra);
      });
    };
    S.reset();
    window.localStorage.removeItem('mosjes.benchv2.numbered');
    if (o.friend) player('Coert', { flex: o.friend });
    player('Gandalf', o.flex ? { flex: o.flex } : {});
  }, opts);
  await page.goto(URL + '#profile');
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const noSideScroll = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
const shot = async (page, name, full = true) => { if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png', fullPage: full }); };
const yes = (page) => page.locator('.mk-confirm [data-c=yes]');

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('under level 20 the display case is locked', async ({ page }) => {
      await seed(page, { low: true });
      await expect(page.locator('#screen .pf-show .pf-slab')).toHaveCount(3);
      const buy = page.locator('#screen [data-pf-buy=vitrine-6]');
      await expect(buy).toBeDisabled();
      await expect(buy).toContainText('From level 20');
      await noSideScroll(page);
    });

    test('buy 6, then 9, rent 12; pick the slabs that show; renew off, gone, rent again', async ({ page }) => {
      await seed(page);
      await expect(page.locator('#screen .vf')).toHaveCount(0);
      await page.locator('#screen [data-pf-buy=vitrine-6]').click();
      await yes(page).click();
      await expect(page.locator('#screen .vf .vf-hole')).toHaveCount(6);
      expect((await me(page)).coins).toBe(2000000 - 25000);
      await page.locator('#screen [data-pf-buy=vitrine-9]').click();
      await yes(page).click();
      await expect(page.locator('#screen .vf .vf-hole')).toHaveCount(9);
      await page.locator('#screen [data-pf-buy=vitrine-12]').click();
      await yes(page).click();
      await expect(page.locator('#screen .vf.c4 .vf-hole')).toHaveCount(12);
      await expect(page.locator('#screen .vf-hole.rent')).toHaveCount(3);
      expect((await me(page)).coins).toBe(2000000 - 165000);
      const card = page.locator('#screen .rentcard');
      await expect(card).toContainText('7 days left');
      await expect(card).toContainText('Next payment: 40.000');
      await noSideScroll(page);
      // the rented column is the one on the right, and no name is cut
      const boxes = await page.locator('#screen .vf-hole.rent').evaluateAll((h) => h.map((x) => x.getBoundingClientRect().x));
      const others = await page.locator('#screen .vf-hole:not(.rent)').evaluateAll((h) => h.map((x) => x.getBoundingClientRect().x));
      expect(Math.min(...boxes)).toBeGreaterThan(Math.max(...others));
      expect(await page.locator('#screen .vf .sl-name, #screen .vf .sl-name .cn').evaluateAll((n) => n.filter((x) => x.scrollWidth > x.clientWidth + 1).length)).toBe(0);

      // pick 12: the picker no longer stops at 3
      await menuButton(page, 'Showcase', 'Choose slabs');
      while (await page.locator('#screen .sc-order [data-pf-drop]').count()) await page.locator('#screen .sc-order [data-pf-drop]').first().click();   // start again: the list was filled by value
      for (let i = 13; i >= 2; i--) await page.locator('#screen [data-pf-pick=sl' + i + ']').click();
      await expect(page.locator('#screen [data-pf-pick=sl2] .pf-pick-n')).toHaveText('12');
      await shot(page, 'picker-' + name, false);
      await page.locator('#screen [data-pf=done]').click();
      await expect(page.locator('#screen .vf .vf-slab')).toHaveCount(12);
      expect((await me(page)).slabVault.profile).toHaveLength(12);
      expect(await page.evaluate(() => window.MosjesShare.summary(window.MosjesSave.me()).showcase.length)).toBe(3);
      await shot(page, 'case-12-' + name);

      // tap a slab: it opens big
      await page.locator('#screen .vf-slab').first().click();
      await expect(page.locator('.mk-look')).toHaveCount(1);
      await page.keyboard.press('Escape');

      await card.locator('[data-rent=auto]').click();
      await expect(card).toContainText('Ends in 7 days');
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex.rent['vitrine-12'].due = Date.now() - 1000; }));
      await page.reload();
      await expect(card).toContainText('Gone');
      await expect(page.locator('#screen .vf .vf-hole')).toHaveCount(9);
      await expect(page.locator('#screen [data-pf-buy]')).toHaveCount(0);   // "Rent again" is on the card
      await shot(page, 'case-gone-' + name);
      await card.locator('[data-rent=again]').click();
      await yes(page).click();
      await expect(page.locator('#screen .vf.c4 .vf-slab')).toHaveCount(12);   // the 3 picks come back
      expect((await me(page)).flex.gone).toBeUndefined();
    });

    test('rent due tomorrow and too few coins; the message of a gone item can be closed', async ({ page }) => {
      await seed(page, { coins: 1000, flex: { own: { 'vitrine-6': 1, 'vitrine-9': 1 }, rent: { 'vitrine-12': { due: Date.now() + 3600e3, auto: true } } } });
      const card = page.locator('#screen .rentcard');
      await expect(card).toContainText('You have 1.000. The next week costs 40.000.');
      await shot(page, 'case-warn-' + name);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex.rent['vitrine-12'].due = Date.now() - 1000; }));
      await page.reload();
      await expect(card).toContainText('did not have enough coins');
      await expect(card.locator('[data-rent=again]')).toBeDisabled();
      await card.locator('[data-rent=ok]').click();
      await expect(card).toHaveCount(0);
      await expect(page.locator('#screen [data-pf-buy=vitrine-12]')).toHaveCount(1);
    });

    test('trophies: a pale shape with its price, place it, buy De Gouden Mos', async ({ page }) => {
      await seed(page);
      const wins = page.locator('#screen .cab [data-tr=wins]');
      await expect(wins).toHaveClass(/ghost/);
      await expect(wins).toContainText('10.000');   // Zilver reached: 612 wins
      await wins.click();
      await expect(page.locator('.sc-sheet')).toContainText('Zilver is ready.');
      await expect(page.locator('.sc-sheet')).toContainText('612 of 5.000 wins');
      await shot(page, 'trophy-sheet-' + name, false);
      await yes(page).click();
      await expect(page.locator('#screen .cab [data-tr=wins]')).not.toHaveClass(/ghost/);
      expect((await me(page)).flex.trophies).toEqual({ wins: 2 });
      expect((await me(page)).coins).toBe(2000000 - 10000);

      // Not owned: no big Gouden Mos slot in the cabinet; it is bought from All trophies (Gandalf, 20 Dec)
      await expect(page.locator('#screen .cab-top, #screen [data-tr-mos]')).toHaveCount(0);
      await menuButton(page, 'Showcase', 'All trophies');
      await expect(page.locator('.sc-sheet .sc-row')).toHaveCount(21);   // De Gouden Mos + 20 (set-jisca 9 Dec; one West set 18 Dec)
      await expect(page.locator('.sc-sheet .sc-row').first()).toContainText('De Gouden Mos');
      await shot(page, 'trophy-all-' + name, false);
      await page.locator('.sc-sheet [data-tr-row=packs]').click();
      await expect(page.locator('.sc-sheet h3')).toHaveText('Packs opened');
      await page.locator('.sc-sheet [data-c=no]').click();

      await menuButton(page, 'Showcase', 'All trophies');
      await page.locator('.sc-sheet [data-tr-mos]').click();
      await expect(page.locator('.sc-sheet')).toContainText('You would be No. 1.');
      await shot(page, 'mos-' + name, false);
      await yes(page).click();
      await expect(page.locator('#screen .cab-top')).toContainText('No. 1');
      expect((await me(page)).coins).toBe(2000000 - 1010000);
      await menuButton(page, 'Showcase', 'All trophies');
      await expect(page.locator('.sc-sheet [data-tr-mos]')).toHaveCount(0);   // owned: no longer for sale in the list
      await page.locator('.sc-sheet [data-c=no]').click();
      await noSideScroll(page);
    });

    test('too few coins: nothing to pay with, nothing taken', async ({ page }) => {
      await seed(page, { coins: 500 });
      await page.locator('#screen .cab [data-tr=wins]').click();
      await expect(yes(page)).toBeHidden();
      await expect(page.locator('.sc-sheet')).toContainText('You need 9.500 more coins.');
      await page.locator('.sc-sheet [data-c=no]').click();
      await page.locator('#screen [data-pf-buy=vitrine-6]').click();
      await expect(yes(page)).toBeHidden();
      await expect(page.locator('.mk-confirm')).toContainText('You need 24.500 more coins.');
      expect((await me(page)).coins).toBe(500);
    });

    test('a friend sees the case and the placed trophies, no prices and no rent', async ({ page }) => {
      await seed(page, { friend: { own: { 'vitrine-6': 1, 'vitrine-9': 1 }, rent: { 'vitrine-12': { due: Date.now() + 3 * 864e5, auto: true } },
        trophies: { wins: 3, packs: 1, 'set-coert': 2, toptier: 1, tycoon: 2 }, mos: 3 } });
      await page.evaluate(() => window.Shell.go('friends'));   // friends have their own page since the Profile redesign (19 Dec)
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await expect(page.locator('#screen .vf.c4 .vf-slab')).toHaveCount(12);
      await expect(page.locator('#screen .cab .cab-cell:not(.empty)')).toHaveCount(5);
      await expect(page.locator('#screen .cab-top')).toContainText('De Gouden Mos');
      await expect(page.locator('#screen .cab-top')).not.toContainText('No.');
      await expect(page.locator('#screen .vf-hole.rent, #screen .vf-empty, #screen .rentcard, #screen .sc-buy, #screen .sc-price, #screen .cab button')).toHaveCount(0);
      await noSideScroll(page);
      await shot(page, 'friend-' + name);
      await page.evaluate(() => window.MosjesTheme.setting('light'));
      await shot(page, 'friend-light-' + name);
      await page.locator('#screen .vf-slab').nth(11).click();
      await expect(page.locator('.mk-look')).toHaveCount(1);
    });
  });
}

/* "komeet werkt niet in slab case" (23 Dec): the case drew its slabs as a list, so the comets stood still there. */
for (const [name, viewport, mobile] of SIZES) {
  test('the comets fly in the display case · ' + name, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
    const page = await ctx.newPage();
    await seed(page, { flex: { own: { 'vitrine-6': 1 } } });
    await page.evaluate(async () => {
      await window.MosjesCometStore.grant(1);
      await window.MosjesComets.load(true);
      window.MosjesSave.changeMe((p) => { p.slabVault = Object.assign({}, p.slabVault, { profile: ['sl0', 'sl1', 'sl2', 'sl3', 'sl4', 'sl5'], comets: ['sl4'] }); });
    });
    await page.reload();
    await page.locator('.mk-confirm.cmt-pop [data-c=no]').click({ timeout: 2000 }).catch(() => {});   // the "you got a boost" message
    await expect(page.locator('#screen .vf .vf-slab .cmt-run:not(.still) s')).toHaveCount(mobile ? 36 : 72);
    await page.evaluate(() => { document.documentElement.dataset.anim = 'normal'; });
    expect(await page.locator('#screen .vf .cmt-run s.a.h').evaluate((el) => getComputedStyle(el).animationName)).toContain('cmt-a');
    await page.waitForTimeout(2500);
    if (process.env.SHOT_DIR) await page.locator('#screen .vf').screenshot({ path: process.env.SHOT_DIR + '/case-comets-' + name + '.png' });
    await ctx.close();
  });
}
