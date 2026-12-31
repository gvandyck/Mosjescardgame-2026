// Bench v2: Profile → Choose slabs has a list of your chosen slabs that you drag into order (Gandalf, 25 Dec 2026: "there MUST
// be an easier way to re-order the cards without having to remove every card"; he picked "1. A list you drag").
// Beside the slabs on a wide screen, a strip of small slabs on a phone. Rules: js/app/vitrine.js arrange, js/app/drag-list.js.
// Run: BENCH_PORT=5692 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs showcase-reorder
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const own = { 3: {}, 6: { 'vitrine-6': 1 }, 9: { 'vitrine-6': 1, 'vitrine-9': 1 } };

async function open(page, { slots = 6, picks = ['sl0', 'sl1', 'sl2', 'sl3', 'sl4', 'sl5'], light = false } = {}) {
  await page.goto(URL);
  await page.evaluate(({ own, slots, picks, light }) => {
    const S = window.MosjesSave;
    const ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id));
    S.reset();
    S.create('Gandalf');
    if (light) { try { window.Shell.settings.set('theme', 'light'); } catch (e) { document.documentElement.dataset.theme = 'light'; } }
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      p.slabs = Array.from({ length: 30 }, (_, i) => ({ id: 'sl' + i, cardId: ids[i * 3 % ids.length], grade: i % 3 ? 9 : 10, finish: ['holo', 'normal', 'confetti', 'wavey'][i % 4], cert: 100 + i, at: i + 1 }));
      p.flex = Object.assign({}, p.flex, { own: own, rent: slots === 12 ? { 'vitrine-12': { due: Date.now() + 3 * 864e5, auto: true } } : {} });
      if (picks) p.slabVault = { featured: null, open: null, profile: picks };
    });
  }, { own: own[slots] || own[9], slots, picks, light });
  await page.goto(URL + '#profile');
  await menuButton(page, 'Showcase', 'Choose slabs');
}
const saved = (page) => page.evaluate(() => ((window.MosjesSave.me().slabVault || {}).profile || []).map((x) => (x ? +x.slice(2) : '')));
const items = (page) => page.locator('#screen .sc-order [data-drag-id]:not([data-drag-gap])');
const mid = async (l) => { const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };

/* Drag item a onto place b, with the mouse or a finger. */
async function drag(page, mobile, a, b, before) {
  const A = await mid(items(page).nth(a)), Z = await mid(items(page).nth(b));
  const at = (i) => [A[0] + (Z[0] - A[0]) * i / 10, A[1] + (Z[1] - A[1]) * i / 10];
  if (!mobile) {
    await page.mouse.move(...A); await page.mouse.down(); await page.mouse.move(...Z, { steps: 10 });
    if (before) await before();
    await page.mouse.up();
  } else {
    const c = await page.context().newCDPSession(page);
    const t = (type, p) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
    await t('touchStart', A);
    for (let i = 1; i <= 10; i++) await t('touchMove', at(i));
    if (before) await before();
    await t('touchEnd');
  }
  await expect(page.locator('.dl-ghost')).toHaveCount(0);
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    test.setTimeout(60000);

    test('drag a slab to another place: the others make room, it is saved and the case shows it', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await open(page);
      await expect(items(page)).toHaveCount(6);
      await drag(page, mobile, 5, 0, async () => {
        if (process.env.SHOT_DIR) { await page.waitForTimeout(300); await page.screenshot({ path: process.env.SHOT_DIR + '/reorder-' + name + '.png' }); }
      });
      expect(await saved(page)).toEqual([5, 0, 1, 2, 3, 4]);
      await expect(page.locator('#screen [data-pf-pick=sl5] .pf-pick-n')).toHaveText('1');   // the red numbers follow
      await expect(page.locator('#screen [data-pf-pick=sl4] .pf-pick-n')).toHaveText('6');
      await drag(page, mobile, 0, 3);
      expect(await saved(page)).toEqual([0, 1, 2, 5, 3, 4]);
      await page.locator('#screen [data-pf=done]').click();
      expect(await page.locator('#screen .vf [data-pf-slab]').evaluateAll((l) => l.map((b) => b.dataset.pfSlab))).toEqual(['sl0', 'sl1', 'sl2', 'sl5', 'sl3', 'sl4']);
      expect(errors).toEqual([]);
    });

    test('× takes one out, a tap in the grid puts it back in the empty place, and Escape puts a dragged slab back', async ({ page }) => {
      await open(page);
      await page.locator('#screen .sc-order [data-pf-drop=sl1]').click();
      expect(await saved(page)).toEqual([0, '', 2, 3, 4, 5]);   // its place stays empty (31 Dec)
      await expect(page.locator('#screen [data-pf-pick=sl1]')).toHaveAttribute('aria-pressed', 'false');
      await page.locator('#screen [data-pf-pick=sl1]').click();
      expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5]);
      await expect(items(page)).toHaveCount(6);
      await drag(page, mobile, 0, 4, () => page.keyboard.press('Escape'));
      expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5]);
    });

    test('nothing picked yet: the list has the slabs your showcase shows, and dragging keeps them', async ({ page }) => {
      await open(page, { picks: null });
      await expect(items(page)).toHaveCount(6);
      const ids = () => items(page).evaluateAll((l) => l.map((e) => +e.dataset.dragId.slice(2)));
      const was = await ids();
      expect(await saved(page)).toEqual([]);
      await drag(page, mobile, 1, 0);
      expect(await saved(page)).toEqual([was[1], was[0], ...was.slice(2)]);
      // take them all out: the list stays empty, so you can start again
      for (let i = 0; i < 6; i++) await page.locator('#screen .sc-order [data-pf-drop]').first().click();
      await expect(items(page)).toHaveCount(0);
      await page.locator('#screen [data-pf-pick=sl7]').click();
      expect(await saved(page)).toEqual([7]);
      await page.locator('#screen [data-pf=value]').click();   // By value goes back to the case; the list is full again
      await menuButton(page, 'Showcase', 'Choose slabs');
      await expect(items(page)).toHaveCount(6);
    });

    for (const slots of [3, 12]) {
      test('a case of ' + slots + ': the list fits and drags', async ({ page }) => {
        const all = Array.from({ length: slots }, (_, i) => i);
        await open(page, { slots, picks: all.map((i) => 'sl' + i) });
        await expect(items(page)).toHaveCount(slots);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        await drag(page, mobile, slots - 1, 0);
        expect(await saved(page)).toEqual([slots - 1, ...all.slice(0, -1)]);
        if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/reorder-' + slots + '-' + name + '.png' });
      });
    }

    test('scrolled down, the list and Done stay in sight', async ({ page }) => {
      await open(page);
      await page.locator('#screen .pf-pick-grid').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + 300));
      const seen = (sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
      await expect.poll(() => seen('#screen [data-pf=done]')).toBe(true);
      await expect.poll(() => seen('#screen .sc-order [data-drag-id]')).toBe(true);
      await drag(page, mobile, 2, 0);
      expect(await saved(page)).toEqual([2, 0, 1, 3, 4, 5]);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/reorder-scrolled-' + name + '.png' });
    });

    test('light theme', async ({ page }) => {
      await open(page, { light: true });
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      await expect(items(page)).toHaveCount(6);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/reorder-light-' + name + '.png' });
    });
  });
}

test.describe('keyboard', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false });
  test('the arrow keys move a slab from its handle and keep the focus on it', async ({ page }) => {
    await open(page);
    const grip = (id) => page.locator('#screen .sc-order [data-drag-id=' + id + '] .dl-grip');
    await grip('sl0').focus();
    await page.keyboard.press('ArrowDown');
    expect(await saved(page)).toEqual([1, 0, 2, 3, 4, 5]);
    await expect(grip('sl0')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    expect(await saved(page)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});
