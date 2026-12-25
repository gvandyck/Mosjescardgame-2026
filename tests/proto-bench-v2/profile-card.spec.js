// Bench v2: the Profile card (Gandalf, 24 Dec 2026: "combine our name + lvl with the stats card", his pick 2C): banner with name,
// level and worth, the numbers, then the trophy cabinet with De Gouden Mos big on the left. No "Most valuable" list. The banner is
// chosen in Looks ("select a Banner, same like profile icon"): a playmat you have, or the one you use in battle.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs profile-card
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const TROPHIES = { packs: 3, graded: 1, tycoon: 2, wins: 1, 'set-alyssa': 2, 'set-binti': 2, 'set-ming': 3, 'set-ronald': 4, 'set-chris': 1, 'set-cless': 1 };

async function seed(page, flex, level = 29) {
  await page.goto(URL);
  await page.evaluate(([flex, level]) => {
    const S = window.MosjesSave, R = window.MosjesLevelRules;
    const ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id)).slice(0, 3);
    const make = (name) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => {
        window.MosjesLevel.settle(p);
        Object.assign(p.xp, { total: R.toReach(level) + (level > 1 ? 1203 : 0), road: { duelist: 2400, collector: 7600 }, rewarded: level, seen: level });
        p.coins = 525292;
        p.slabs = ids.map((c, i) => ({ id: name + i, cardId: c, grade: 10, finish: 'wavey', at: i + 1, cert: 100 + i }));
        p.stats = { games: 100, wins: 57, losses: 43, packsOpened: 19373 };
        p.flex = JSON.parse(JSON.stringify(flex));
      });
    };
    S.reset(); make('Coert'); make('Gandalf');
  }, [flex, level]);
  await page.goto(URL + '#profile');
  await page.reload();
}
const FLEX = { mos: 1, trophies: TROPHIES, own: { 'mat-dragon-waves': 1, 'mat-snow-valley': 1, 'vitrine-6': 1 }, wear: { mat: 'mat-dragon-waves' } };
const banner = (page) => page.locator('#screen .pf-ban').evaluate((e) => getComputedStyle(e).backgroundImage);
const top = (l) => l.evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/' + name + '.png', fullPage: true }); } };

for (const [size, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['laptop', { width: 1366, height: 768 }, false], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('one card: banner, numbers, trophies; then the slabs', async ({ page }) => {
      await seed(page, FLEX);
      const card = page.locator('#screen .pf-panel');
      await expect(card).toHaveCount(1);
      await expect(card.locator('.pf-hero h2')).toHaveText('Gandalf');
      await expect(card.locator('.pf-hero .lvl-ring')).toHaveAttribute('aria-label', 'Level 29');
      await expect(card.locator('.pf-hero .pf-level b')).toHaveText('De Verzamelaar');
      await expect(card.locator('.pf-hero .pf-level small')).toHaveText(/^1\.2\d\d \/ 1\.240 XP$/);
      await expect(card.locator('.pf-hero [data-k=total]')).toBeVisible();
      await expect(card.locator('.pf-stat')).toHaveCount(6);
      await expect(card.locator('.pf-stat[data-k=record] b')).toHaveText('57 · 43');
      expect(await banner(page)).toContain('mat-dragon-waves.webp');
      await expect(page.locator('#screen').getByText('Most valuable', { exact: true })).toHaveCount(0);
      const at = [await top(card.locator('.pf-hero')), await top(card.locator('.pf-stats')), await top(card.locator('.cab')), await top(page.locator('#screen .vf'))];
      expect(at).toEqual(at.slice().sort((a, b) => a - b));
      // De Gouden Mos is the biggest thing in the cabinet, left of 8 trophies; the other 2 are behind All trophies
      const mos = await card.locator('.cab-top').boundingBox(), cell = await card.locator('.cab-cell').first().boundingBox();
      expect(mos.x + mos.width).toBeLessThanOrEqual(cell.x);
      expect(mos.height).toBeGreaterThan(cell.height * 1.9);
      await expect(card.locator('.cab-cell:not(.empty)')).toHaveCount(8);
      await expect(card.locator('[data-tr=set-ronald]')).toHaveCount(1);   // the highest tiers stay
      await shot(page, 'card-' + size);
      // no buttons in the card: they sit side by side above the slabs (Gandalf: "move all buttons to 1 place")
      await expect(card.getByRole('button', { name: 'All trophies' })).toHaveCount(0);
      const both = page.locator('#screen .pf-show-hd button:not(.sc-buy)');
      await expect(both).toHaveText(['All trophies', 'Choose slabs']);
      const [a, b] = [await both.first().boundingBox(), await both.last().boundingBox()];
      expect(Math.abs(a.y - b.y)).toBeLessThan(1);
      expect(a.x + a.width).toBeLessThan(b.x);
      expect(a.height).toBe(b.height);
      const wide = await card.boundingBox();   // both inside the page's column, the title on one line
      expect(b.x + b.width).toBeLessThanOrEqual(wide.x + wide.width + 1);
      expect((await page.locator('#screen .pf-show-hd small').boundingBox()).height).toBeLessThan(20);
      await both.first().click();
      await expect(page.locator('.sc-list .sc-row').first()).toBeVisible();
      await page.keyboard.press('Escape');
      // nothing spills out of its own box, nothing scrolls sideways
      expect(await card.locator('.pf-stat b, .pf-stat small, .cab-cell, .cab-top, .pf-level, .pf-total b').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.outerHTML.slice(0, 80)))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    // Gandalf, 25 Dec (his marked-up picture): the next case step moves from under the slabs to the other buttons; the leaf goes.
    for (const [have, id, text] of [[{}, 'vitrine-6', 'Get a display case · 6 slabs'], [{ 'vitrine-6': 1 }, 'vitrine-9', '3 more slabs'], [{ 'vitrine-6': 1, 'vitrine-9': 1 }, 'vitrine-12', 'Rent a 4th column']]) {
      test('the case step "' + text + '" sits with the other buttons, price and all', async ({ page }) => {
        await seed(page, Object.assign({}, FLEX, { own: have }), 60);
        const buy = page.locator('#screen .pf-show-hd .pf-acts [data-pf-buy=' + id + ']'), all = page.locator('#screen [data-tr-all]');
        await expect(buy).toHaveCount(1);
        await expect(page.locator('#screen [data-pf-buy]')).toHaveCount(1);   // not under the slabs too
        await expect(page.locator('#screen .profile-page [data-coffee]')).toHaveCount(0);
        await expect(buy).toContainText(text);
        await expect(buy.locator('.sc-price')).toHaveText(/^\d+\.000(a week)?$/);
        const [b, a, slabs, card] = [await buy.boundingBox(), await all.boundingBox(), await page.locator('#screen .vf, #screen .pf-show').boundingBox(), await page.locator('#screen .pf-panel').boundingBox()];
        expect(b.height).toBe(a.height);
        expect(b.y + b.height).toBeLessThanOrEqual(slabs.y);
        expect(b.x).toBeGreaterThanOrEqual(card.x - 1);
        if (mobile) expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);   // its own line under the other two
        else { expect(Math.abs(b.y - a.y)).toBeLessThan(1); expect(b.x + b.width).toBeLessThan(a.x); }
        expect(await buy.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        if (SHOTS) { await page.locator('#screen .pf-show-hd').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 160)); await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/step-' + id + '-' + size + '.png' }); }
        await buy.click();
        await expect(page.locator('.mk-confirm')).toContainText(text + '?');
      });
    }

    test('choose a banner in Looks; it stays after a reload and friends see it; back to the playmat', async ({ page }) => {
      await seed(page, FLEX);
      await page.locator('#screen a.pf-ban').click({ position: { x: 150, y: 20 } });   // the banner itself is the way in
      await expect(page).toHaveURL(/#looks$/);
      const wares = page.locator('.lk-grid.banners .lk-ware');
      await expect(wares).toHaveCount(1 + await page.evaluate(() => window.MosjesFlexShop.banners(window.MosjesSave.me()).length));   // same as your playmat + the ones you have
      await expect(wares.first()).toHaveClass(/ on/);
      await shot(page, 'looks-' + size);
      await page.locator('[data-lk="ban-mat-snow-valley"]').click();
      await page.getByRole('button', { name: 'Use this banner' }).click();
      await shot(page, 'looks-one-' + size);
      await page.goto(URL + '#profile');
      await page.reload();
      expect(await banner(page)).toContain('mat-snow-valley.webp');
      expect(await page.evaluate(() => window.MosjesFlexShop.worn(window.MosjesSave.me()).mat)).toBe('mat-dragon-waves');   // the board stays
      await shot(page, 'banner-' + size);
      await page.evaluate(() => { const S = window.MosjesSave; S.use(S.findByName('Coert').id); window.Shell.go('friends'); });
      await page.locator('#screen .pf-friend', { hasText: 'Gandalf' }).click();
      await expect.poll(() => banner(page)).toContain('mat-snow-valley.webp');
      await expect(page.locator('#screen a.pf-ban')).toHaveCount(0);   // theirs is not yours to change
      await expect(page.locator('#screen .friend .cab-cell:not(.empty)')).toHaveCount(8);   // the same 8 as on your own card
      await shot(page, 'friend-' + size);
      await page.evaluate(() => { const S = window.MosjesSave; S.use(S.findByName('Gandalf').id); window.Shell.go('looks'); });
      await page.locator('[data-lk-off=banner]').first().click();
      await page.goto(URL + '#profile');
      await page.reload();
      expect(await banner(page)).toContain('mat-dragon-waves.webp');
    });

    test('no "Profile" text above the card on desktop; a phone keeps its bar', async ({ page }) => {
      await seed(page, FLEX);
      const title = () => page.locator('#screen .app-title').evaluate((e) => { const r = e.getBoundingClientRect(), h = e.closest('.app-head').getBoundingClientRect(); return Math.min(r.width, h.width) > 1; });
      expect(await title()).toBe(mobile);
      if (!mobile) expect(await top(page.locator('#screen .pf-panel')) - await page.locator('#screen .profile-page').evaluate((e) => e.getBoundingClientRect().top + window.scrollY + parseFloat(getComputedStyle(e).paddingTop))).toBeLessThan(2);   // no empty strip left
      await shot(page, 'notitle-' + size);
      await page.evaluate(() => { const S = window.MosjesSave; S.use(S.findByName('Coert').id); window.Shell.go('friends'); });
      expect(await title()).toBe(true);   // Friends keeps its title
      await page.locator('#screen .pf-friend', { hasText: 'Gandalf' }).click();
      await expect(page.locator('#screen .friend .pf-panel')).toBeVisible();
      expect(await title()).toBe(mobile);
      await expect(page.locator('#screen .app-back')).toBeVisible();
      await shot(page, 'notitle-friend-' + size);
    });

    test('light theme: the name and level stay light on the banner', async ({ page }) => {
      await seed(page, FLEX);
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      for (const css of ['h2', '.lvl-ring', '.pf-level', '.pf-total b']) {
        await expect.poll(() => page.locator('#screen .pf-hero ' + css).evaluate((e) => getComputedStyle(e).color)).toBe('rgb(255, 255, 255)');
      }
    });

    test('a new player: no playmat, no trophies', async ({ page }) => {
      await seed(page, {}, 1);
      expect(await banner(page)).toContain('radial-gradient');
      await expect(page.locator('#screen .pf-show-hd [data-tr-all]')).toBeVisible();
      await expect(page.locator('#screen .cab-top')).toHaveCount(0);
      await shot(page, 'new-' + size);
      await page.goto(URL + '#looks');
      await expect(page.locator('.lk-grid.banners')).toHaveCount(0);
    });
  });
}
