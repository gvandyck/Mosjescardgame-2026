// Bench v2 Collection, Edit deck and Sell cards: a search bar for card names and texts (Gandalf, 26 Dec 2026:
// "add a searchbar for card names or texts, i keep pushing CTRL+F", "we have a good one at market").
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs coll-search
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const DESK = { width: 1920, height: 1080 };

async function start(page, size, route = 'collection') {
  await page.setViewportSize(size);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((r) => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => window.MOSJES_DECK.cards.forEach((c, i) => { if (c.id !== 'dikke-jonko') window.MosjesCopies.add(p, c.id, i % 4 ? 'normal' : 'holo'); }));
    window.Shell.go(r);
  }, route);
  await expect(page.locator('.coll-grid')).toBeVisible();
  return errors;
}
const box = (page) => page.locator('#screen [data-coll-q]');
const shown = (page) => page.locator('#screen .coll-grid [data-card]').evaluateAll((l) => l.map((b) => b.dataset.card));
const total = (page) => page.evaluate(() => window.MOSJES_DECK.cards.length);
const cells = (page) => page.locator('#screen .coll-grid .cell');

test('finds a name, a second name and a card text; the name comes first; empty shows all again', async ({ page }) => {
  const errors = await start(page, DESK);
  await box(page).click();
  await page.keyboard.type('turblow');
  await expect.poll(async () => (await shown(page))[0]).toBe('turblow');
  expect((await shown(page)).length).toBeLessThan(10);
  await expect(box(page)).toBeFocused();   // typing goes on
  await box(page).fill('STRONGMAN jeffrey');   // any order, any case
  await expect.poll(() => shown(page)).toEqual(['jeffrey-strongman']);
  await box(page).fill('tools you attach to jeffrey');   // a Mosje's ability
  await expect.poll(() => shown(page)).toContain('jeffrey-strongman');
  await box(page).fill('deadlift');   // an attack
  await expect.poll(() => shown(page)).toContain('jeffrey-strongman');
  await box(page).fill('senor');   // no accents needed
  await expect.poll(() => shown(page)).toContain('senor-wests-sombrero');
  await box(page).fill('');
  await expect(cells(page)).toHaveCount(await total(page));
  expect(errors).toEqual([]);
});

test('works with the filters and sort, ‹ › walks what you found, and nothing found says so', async ({ page }) => {
  const errors = await start(page, DESK);
  await box(page).fill('jeffrey');
  await expect.poll(async () => (await shown(page)).length).toBeLessThan(40);
  await page.locator('[data-filter=mosje]').click();
  const kinds = await page.evaluate((ids) => ids.map((id) => window.MOSJES_DECK.cards.find((c) => c.id === id).kind), await shown(page));
  expect(new Set(kinds)).toEqual(new Set(['mosje']));
  await expect(box(page)).toHaveValue('jeffrey');
  await page.locator('[data-sort=name]').click();
  const list = await shown(page);
  expect(list.length).toBeGreaterThan(1);
  await page.locator('.coll-grid [data-card="' + list[0] + '"]').click();
  await page.locator('.coll-view [data-step="1"]').click();
  await expect(page.locator('.coll-view')).toHaveAttribute('aria-label', await page.evaluate((id) => window.MosjesMarketUI.cardName(id), list[1]));
  await page.locator('.coll-view .coll-x').click();
  await expect(page.locator('.coll-view')).toHaveCount(0);
  await box(page).fill('<b>zzz');
  await expect(page.locator('.coll-empty')).toHaveText('No cards found for “<b>zzz”.');
  await page.evaluate(() => window.Shell.go('dashboard'));
  await page.evaluate(() => window.Shell.go('collection'));
  await expect(box(page)).toHaveValue('');   // a new visit starts empty
  expect(errors).toEqual([]);
});

test('Edit deck and Sell cards have it; picked cards stay picked', async ({ page }) => {
  const errors = await start(page, DESK, 'deck');
  await box(page).fill('turblow');
  await expect.poll(async () => (await shown(page))[0]).toBe('turblow');
  await page.locator('.cell [data-deck-add="turblow"]').click();
  await expect(box(page)).toHaveValue('turblow');
  expect((await shown(page))[0]).toBe('turblow');
  await page.evaluate(() => window.Shell.go('collection'));
  await page.locator('[data-do=sellmode]').click();
  await box(page).fill('turblow');
  await expect.poll(async () => (await shown(page))[0]).toBe('turblow');
  await page.locator('.coll-grid [data-card=turblow]').click();
  await box(page).fill('binti');
  await expect.poll(async () => (await shown(page)).includes('turblow')).toBe(false);
  await expect(page.locator('.sell-sum b').first()).toHaveText('1');
  expect(errors).toEqual([]);
});

test('a redraw while you type keeps the cursor in the box', async ({ page }) => {
  await start(page, DESK);
  await box(page).click();
  await page.keyboard.type('tur');
  await page.evaluate(() => document.querySelector('[data-filter=piecie]').click());   // click() moves no focus: a redraw
  await expect(box(page)).toBeFocused();
  await page.keyboard.type('blow');
  await expect(box(page)).toHaveValue('turblow');
});

test('the Market search finds a Mosje by its ability too', async ({ page }) => {
  await start(page, DESK);
  const w = await page.evaluate(() => window.MosjesMarketKinds.words(window.MosjesEngine.def('jeffrey-strongman')));
  expect(w).toContain('tools you attach to jeffrey');
});

for (const [name, size] of [['desktop', DESK], ['laptop', { width: 1366, height: 768 }], ['phone-412', { width: 412, height: 915 }], ['phone-360', { width: 360, height: 780 }]]) {
  for (const route of ['collection', 'deck']) {
    test(name + ' ' + route + ': it fits, a finger tall', async ({ page }) => {
      await start(page, size, route);
      const b = await page.locator('.coll-search').boundingBox();
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.width).toBeGreaterThanOrEqual(220);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw).toBeLessThanOrEqual(cw);
      if (size.width >= 1100) {   // beside Sort, under all the filters
        const top = (sel) => page.locator('#screen ' + sel).first().evaluate((e) => Math.round(e.getBoundingClientRect().top));
        const under = await page.locator('.coll-chips').first().evaluate((e) => e.getBoundingClientRect().bottom);
        expect(Math.abs(await top('.coll-sort') - b.y)).toBeLessThan(3);
        expect(b.y).toBeGreaterThanOrEqual(under);
        const lines = await page.locator('.coll-chips .chip').evaluateAll((l) => new Set(l.map((x) => Math.round(x.getBoundingClientRect().top))).size);
        expect(lines).toBeLessThanOrEqual(2);
      }
      if (!SHOTS) return;
      await page.waitForTimeout(500);
      await page.screenshot({ path: SHOTS + '/' + name + '-' + route + '.png' });
      await box(page).fill('turblow');
      await page.waitForTimeout(600);
      await page.screenshot({ path: SHOTS + '/' + name + '-' + route + '-turblow.png' });
    });
  }
}
