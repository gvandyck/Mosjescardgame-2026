// Bench v2: any place in the display case can stay empty (Gandalf, 31 Dec 2026: "i wanna be able to have Aad at the right spot,
// middle empty"). Rules: js/app/vitrine.js (flex-shop.test.ts). Dragging: js/app/drag-list.js.
// Run: BENCH_PORT=5693 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs showcase-gaps
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];

async function seed(page, picks = EIGHT, own = { 'vitrine-6': 1, 'vitrine-9': 1 }) {
  await page.goto(URL);
  await page.evaluate(({ picks, own }) => {
    const S = window.MosjesSave, all = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id));
    const ids = all.filter((id) => id !== 'aad-master-key').slice(0, 7).concat('aad-master-key', all.slice(-4));
    S.reset();
    ['Coert', 'Gandalf'].forEach((name) => {
      S.create(name);
      S.changeMe((p) => {
        Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000 });
        p.slabs = ids.map((c, i) => ({ id: 'sl' + i, cardId: c, grade: 10, finish: ['holo', 'wavey', 'confetti'][i % 3], cert: 100 + i, at: i + 1 }));
        p.flex = Object.assign({}, p.flex, { own });
        p.slabVault = { featured: null, open: null, profile: picks.map((i) => (i === '' ? '' : 'sl' + i)) };
      });
    });
  }, { picks, own });
  await page.goto(URL + '#profile');
  await page.reload();
}
const saved = (page) => page.evaluate(() => window.MosjesSave.me().slabVault.profile.map((x) => (x ? +x.slice(2) : '')));
/* What lies where: { 'row/column': slab number }. */
const lies = (page) => page.locator('#screen .vf .vf-slab').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.style.gridRowStart + '/' + e.style.gridColumnStart, e.dataset.pfSlab ? +e.dataset.pfSlab.slice(2) : 'friend'])));
const place = (page, n) => page.locator('#screen .sc-order [data-drag-id]').nth(n - 1);
const mid = async (l) => { const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
async function drag(page, mobile, a, b, before) {
  await place(page, a).scrollIntoViewIfNeeded();
  const A = await mid(place(page, a)), Z = await mid(place(page, b));
  if (!mobile) {
    await page.mouse.move(...A); await page.mouse.down(); await page.mouse.move(...Z, { steps: 10 });
    if (before) await before();
    await page.mouse.up();
  } else {
    const c = await page.context().newCDPSession(page);
    const t = (type, p) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
    await t('touchStart', A);
    for (let i = 1; i <= 10; i++) await t('touchMove', [A[0] + (Z[0] - A[0]) * i / 10, A[1] + (Z[1] - A[1]) * i / 10]);
    if (before) await before();
    await t('touchEnd');
  }
  await expect(page.locator('.dl-ghost')).toHaveCount(0);
}
const shot = async (page, name, el) => { if (SHOTS) { await page.waitForTimeout(500); await (el || page).screenshot({ path: SHOTS + '/' + name + '.png' }); } };

for (const [size, viewport, mobile] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]]) {
  test.describe(size, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: SHOTS ? 2 : 1 });
    test.setTimeout(60000);
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));

    test('drag Aad to the last place: the middle stays empty, the rest stays put, also after a reload and for a friend', async ({ page }) => {
      await seed(page);
      await menuButton(page, 'Showcase', 'Choose slabs');
      await drag(page, mobile, 8, 9, () => shot(page, 'gap-drag-' + size));
      expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5, 6, '', 7]);
      await shot(page, 'gap-list-' + size);
      await page.locator('#screen [data-pf=done]').click();
      const want = { '1/1': 0, '1/2': 1, '1/3': 2, '2/1': 3, '2/2': 4, '2/3': 5, '3/1': 6, '3/3': 7 };
      expect(await lies(page)).toEqual(want);
      await page.reload();
      await expect(page.locator('#screen .vf .vf-slab')).toHaveCount(8);
      expect(await lies(page)).toEqual(want);
      await shot(page, 'gap-case-' + size, page.locator('#screen .vf'));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });

    test('tap the empty place in the case, then a slab that lies elsewhere: it moves there', async ({ page }) => {
      await seed(page);
      await page.locator('#screen .vf-empty').click();
      await expect(place(page, 9)).toHaveAttribute('aria-pressed', 'true');
      await shot(page, 'gap-aim-' + size);
      await page.locator('#screen [data-pf-pick=sl7]').click();
      expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5, 6, '', 7]);
      await place(page, 8).click();   // the same from the list
      await page.locator('#screen [data-pf-pick=sl9]').click();
      expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5, 6, 9, 7]);
    });

    test('friends see your empty places, also in the first row; an older game just skips them', async ({ page }) => {
      await seed(page, ['', 1, '', '', '', '', 6, '', 7]);
      const out = await page.evaluate(() => { const p = window.MosjesSave.me(); return { top: window.MosjesShare.summary(p).showcase, pages: window.MosjesFlexShare.pages(p) }; });
      const E = { cardId: '', grade: 1, finish: 'normal' };
      expect([out.top[0], out.top[2]]).toEqual([E, E]);
      expect(out.pages.map((l) => l.length)).toEqual([3, 3, 0, 0, 0]);
      expect(out.pages[0]).toEqual([E, E, E]);
      await page.evaluate(() => window.Shell.go('friends'));
      await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
      await expect(page.locator('#screen .vf .vf-slab')).toHaveCount(3);
      expect(Object.keys(await lies(page)).sort()).toEqual(['1/2', '3/1', '3/3']);
      await page.locator('#screen .vf .vf-slab').last().click();
      await expect(page.locator('.mk-look')).toContainText('Aad');
    });

    test('the free row of 3 keeps an empty place too', async ({ page }) => {
      await seed(page, [0, '', 7], {});
      const x = (sel) => page.locator(sel).evaluate((e) => { const r = e.getBoundingClientRect(); return Math.round(r.x + r.width / 2 - innerWidth / 2); });
      await expect(page.locator('#screen .pf-show button.pf-slab')).toHaveCount(2);
      expect(Math.abs(await x('#screen [data-pf-slab=sl0]'))).toBeLessThan(3);
      expect(await x('#screen [data-pf-slab=sl7]')).toBeGreaterThan(50);
    });
  });
}

test.describe('keyboard', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false });
  test('an arrow key steps into the empty place, and the others make room only as far as an empty one', async ({ page }) => {
    await seed(page);
    await menuButton(page, 'Showcase', 'Choose slabs');
    await page.locator('#screen [data-drag-id=sl7] .dl-grip').press('ArrowDown');
    expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5, 6, '', 7]);
    await drag(page, false, 9, 7);
    expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5, 7, 6]);
  });
});
