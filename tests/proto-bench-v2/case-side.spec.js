// Bench v2: slabs 10-12 of the display case are bought once, and you choose where they go: a 4th column on the right or a 4th
// row below. Switching later costs 5.000 (Gandalf, 26 Dec 2026). Rules: flex-shop.test.ts.
// Run: BENCH_PORT=5594 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs case-side
import { test, expect } from '@playwright/test';
import { openSettings, menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function seed(page, o = {}) {
  await page.goto(URL);
  await page.evaluate((o) => {
    const S = window.MosjesSave, ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id)).slice(0, 16);
    S.reset();
    ['Coert', 'Gandalf'].forEach((name) => {
      S.create(name);
      window.MosjesCollection.giveStarter('sterke-jongens');
      S.changeMe((p) => {
        window.MosjesLevel.settle(p);
        Object.assign(p.xp, { total: window.MosjesLevelRules.toReach(o.level || 38), rewarded: o.level || 38, seen: o.level || 38 });
        p.slabs = ids.map((c, i) => ({ id: name + i, cardId: c, grade: 10, finish: ['dubbel', 'wavey', 'holo', 'confetti'][i % 4], at: i + 1, cert: 100 + i }));
        p.flex = { own: Object.assign({ 'vitrine-6': 1, 'vitrine-9': 1 }, o.all ? { 'vitrine-12': 1 } : {}, o.full ? { 'vitrine-16': 1 } : {}) };
        p.stats = Object.assign({ games: 1, wins: 1, losses: 0 }, o.stats);
      });
    });
  }, o);
  await page.goto(URL + '#profile');
  await page.reload();
  await expect(page.locator('#screen .vf')).toBeVisible();
  await page.evaluate((c) => { window.MosjesSave.changeMe((p) => { p.coins = c; }); window.Shell.showNow('profile'); }, o.coins ?? 300000);   // after the level rewards
}
const me = (page) => page.evaluate(() => { const p = window.MosjesSave.me(); return { coins: p.coins, row: !!p.stats.caseRow, own: !!p.flex.own['vitrine-12'], rent: p.flex.rent }; });
/* How the holes lie: [columns, rows]. */
const grid = (page) => page.locator('#screen .vf-hole').evaluateAll((l) => ['x', 'y'].map((k) => new Set(l.map((e) => Math.round(e.getBoundingClientRect()[k]))).size));
const shot = async (page, name, full) => { if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/' + name + '.png', fullPage: !!full }); } };
const pay = (page) => page.locator('.mk-confirm [data-c=yes]');

for (const [size, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('buy the last 3 once, below; then move them to the right for 5.000', async ({ page }) => {
      await seed(page);
      const buy = page.locator('#screen [data-pf-buy=vitrine-12]');
      await expect(buy).toContainText('3 more slabs');
      await expect(buy).not.toContainText('week');
      await buy.click();
      const box = page.locator('.mk-confirm');
      await expect(box.getByRole('button', { name: 'On the right' })).toHaveAttribute('aria-pressed', 'true');
      await box.getByRole('button', { name: 'Below' }).click();
      await expect(box.getByRole('button', { name: 'On the right' })).toHaveAttribute('aria-pressed', 'false');
      expect(await box.locator('.sc-mini i').evaluateAll((l) => l.filter((e) => e.offsetWidth === 15 && e.offsetHeight === 21).length)).toBe(24);   // both little cases are drawn whole
      await shot(page, 'choose-' + size);
      await pay(page).click();
      await expect(page.locator('#screen .vf-hole')).toHaveCount(12);
      expect(await grid(page)).toEqual([3, 4]);
      expect(await me(page)).toEqual({ coins: 50000, row: true, own: true, rent: undefined });
      await expect(page.locator('#screen .rentcard')).toHaveCount(0);
      await expect(page.locator('#screen [data-pf-buy=vitrine-16]')).toBeDisabled();
      await expect(page.locator('#screen [data-pf-buy=vitrine-16]')).toContainText('From level 69');
      await shot(page, 'row-' + size, true);
      await page.reload();
      await expect(page.locator('#screen .vf-hole')).toHaveCount(12);
      expect(await grid(page)).toEqual([3, 4]);

      await openSettings(page, 'Showcase');
      await shot(page, 'menu-' + size);
      await page.locator('#me-menu').getByRole('button', { name: 'Last 3 slabs to the right', exact: true }).click();
      await expect(pay(page)).toHaveText('Pay 5.000');
      await shot(page, 'move-' + size);
      await pay(page).click();
      await expect.poll(() => grid(page)).toEqual([4, 3]);
      expect(await me(page)).toMatchObject({ coins: 45000, row: false });
      await shot(page, 'column-' + size, true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test('too few coins to move: nothing to pay with; and no button before you have all 12', async ({ page }) => {
      await seed(page, { all: true, coins: 100 });
      await menuButton(page, 'Showcase', 'Last 3 slabs below');
      await expect(pay(page)).toBeHidden();
      await expect(page.locator('.mk-confirm')).toContainText('more coins');
      await page.locator('.mk-confirm [data-c=no]').click();
      expect(await grid(page)).toEqual([4, 3]);
      await seed(page);
      await openSettings(page, 'Showcase');
      await expect(page.locator('#me-menu').getByRole('button', { name: /^Last 3 slabs/ })).toHaveCount(0);
    });

    for (const row of [false, true]) {
      test('level 69: 4 more slabs for 500.000, next to a 4th ' + (row ? 'row' : 'column') + '; nothing else moves', async ({ page }) => {
        await seed(page, { all: true, level: 69, coins: 600000, stats: row ? { caseRow: true } : {} });
        const where = () => page.locator('#screen .vf-slab').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.dataset.pfSlab, e.style.gridArea])));
        const before = await where();
        await page.locator('#screen [data-pf-buy=vitrine-16]').click();
        await expect(pay(page)).toHaveText('Pay 500.000');
        await pay(page).click();
        await expect(page.locator('#screen .vf-slab')).toHaveCount(16);
        expect(await grid(page)).toEqual([4, 4]);
        const after = await where();
        expect(new Set(Object.values(after)).size).toBe(16);
        expect(after).toMatchObject(before);
        expect((await me(page)).coins).toBe(100000);
        await expect(page.locator('#screen [data-pf-buy]')).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        await shot(page, 'full-' + (row ? 'row-' : 'column-') + size, true);
        await menuButton(page, 'Showcase', 'Choose slabs');
        await expect(page.locator('#screen .sc-item:not(.none)')).toHaveCount(16);
        await shot(page, 'full-picker-' + size);
        await openSettings(page, 'Showcase');
        await expect(page.locator('#me-menu').getByRole('button', { name: /^Last 3 slabs/ })).toHaveCount(0);
      });
    }

    test('a friend sees all 16', async ({ page }) => {
      await seed(page, { all: true, full: true, stats: { caseRow: true } });
      await page.evaluate(() => window.Shell.go('friends'));
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await expect(page.locator('#screen .vf .vf-slab')).toHaveCount(16);
      expect(await grid(page)).toEqual([4, 4]);
    });

    test('a friend sees your last 3 where you put them', async ({ page }) => {
      await seed(page, { all: true, stats: { caseRow: true } });
      await page.evaluate(() => window.Shell.go('friends'));
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await expect(page.locator('#screen .vf .vf-slab')).toHaveCount(12);
      expect(await grid(page)).toEqual([3, 4]);
    });
  });
}

/* The online database may not know `row` yet: then the rest of your look still gets through. */
test('refused by older database rules: friends get everything but the row', async ({ page }) => {
  await page.goto(URL);
  const sent = await page.evaluate(async () => {
    const S = window.MosjesSave, out = [], old = S.cloud;
    S.cloud = { api: () => ({ fs: { setDoc: async (ref, d) => { if ('row' in d || d.slots > 12) throw Object.assign(new Error('no'), { code: 'permission-denied' }); out.push(d); } } }) };
    try { await window.MosjesFlexShare.putLook({}, { pic: 'pic-bowie-meow', case: 'case-water', row: true, slots: 16 }); } finally { S.cloud = old; }
    return out;
  });
  expect(sent).toEqual([{ pic: 'pic-bowie-meow', case: 'case-water', slots: 12 }]);
});
