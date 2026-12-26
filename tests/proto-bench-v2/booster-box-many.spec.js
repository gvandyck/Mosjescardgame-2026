// Bench v2 Shop: several booster boxes in one go (Gandalf, 26 Dec 2026: "add a multi-buy for Boxes too"). Same − / number / + as the packs.
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs booster-box-many
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

async function player(page, coins) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((c) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { p.coins = c; p.ledger = { days: {} }; });
  }, coins);
  await page.goto(URL + '#store');
  await page.reload();
  await expect(page.locator('.shop-boxes')).toBeVisible();
  return errors;
}
const state = (page) => page.evaluate(() => {
  const p = window.MosjesSave.me();
  return { coins: p.coins, packs: p.packs, cards: Object.values(p.copies).flat().length, pot: window.MosjesPot.amount(), paid: Object.values(p.ledger.days).map((d) => d.by.pack),
    foils: Object.values(p.copies).flat().filter((c) => c.finish === 'confetti' || c.finish === 'wavey').map((c) => c.finish).sort() };
});
const ask = async (page, id = 'frosty') => { await page.locator('[data-buybox=' + id + ']').click(); await expect(page.locator('.box-pop')).toBeVisible(); };
const yes = (page) => page.locator('.box-pop [data-c=yes]');
const field = (page) => page.locator('.box-pop .qty-n');
const plus = (page) => page.getByRole('button', { name: 'One box more' });
const minus = (page) => page.getByRole('button', { name: 'One box less' });
/* Buy three: the second free card is a Wavey, the others are Confetti. */
async function three(page) {
  await page.evaluate(() => { const rolls = [0.5, 0.5, 0.2, 0.05, 0.8, 0.5]; window.MosjesStore.rng = () => rolls.shift(); });
  await ask(page);
  await plus(page).click(); await plus(page).click();
  await yes(page).click();
  await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'end');
}

test('the number sets the packs, the free cards and the price; it stops at what you can pay', async ({ page }) => {
  const errors = await player(page, 35000), before = await state(page);
  await ask(page);
  await expect(field(page)).toHaveValue('1');
  await expect(minus(page)).toBeDisabled();
  await expect(yes(page)).toHaveText('Buy · 10000');
  await plus(page).click();
  await expect(page.locator('.bx-what')).toHaveText('100 packs+ 2 free Cards');
  await expect(yes(page)).toHaveText('Buy · 20000');
  await field(page).click();
  await page.keyboard.type('9');
  await expect(field(page)).toHaveValue('3');
  await expect(plus(page)).toBeDisabled();
  await expect(yes(page)).toHaveText('Buy · 30000');
  await page.locator('.box-pop [data-c=no]').click();
  expect(await state(page)).toEqual(before);
  expect(errors).toEqual([]);
});

test('three boxes: one payment, 150 packs, three free cards, the pot gets its share', async ({ page }) => {
  const errors = await player(page, 35000), before = await state(page);
  await three(page);
  const s = await state(page);
  expect(s).toEqual({ coins: 5000, packs: { frosty: 150 }, cards: before.cards + 3, pot: before.pot + 3000, paid: [-30000], foils: ['confetti', 'confetti', 'wavey'] });
  await expect(page.locator('.boxm-say')).toContainText('+ 150 packs');
  await expect(page.locator('.boxm-say')).toContainText('Wavey');       // the best one stands in front
  await expect(page.locator('.boxm-pick')).toHaveCount(3);
  await page.locator('[data-box=open]').click();
  await expect(page.locator('#screen .open-hd')).toContainText('150 left');
  expect(errors).toEqual([]);
});

test('tap a free card: it comes in front, and Grade sends exactly that one', async ({ page }) => {
  await player(page, 60000);
  await three(page);
  const picks = page.locator('.boxm-pick'), grade = page.locator('.boxm-grade');
  await expect(picks.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await picks.nth(1).click();
  await expect(picks.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(picks.nth(0)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.boxm-say b')).toContainText('Confetti');
  await expect(page.locator('.boxm .pull-aura')).toHaveClass('pull-aura pull-confetti');
  const name = await page.locator('.boxm-say b').textContent();
  await grade.click();
  await page.locator('.grade-pop [data-do=seal]').click();
  await expect(grade).toBeDisabled();
  const sent = await page.evaluate(() => window.MosjesSlabs.grading().map((g) => 'Confetti ' + window.MosjesStore.card(g.slab.cardId).name));
  expect(sent).toEqual([name]);
  await picks.nth(0).click();
  await expect(grade).toBeEnabled();
  await expect(grade).toHaveText('Grade');
  await picks.nth(1).click();
  await expect(grade).toBeDisabled();
  await expect(grade).toContainText('At the grader');
});

test('one box: no row of cards to pick from', async ({ page }) => {
  await player(page, 10000);
  await ask(page);
  await yes(page).click();
  await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'end');
  await expect(page.locator('.boxm-pick')).toHaveCount(0);
});

test('never more than the save can hold, and not half a box', async ({ page }) => {
  await player(page, 990000);
  await page.evaluate(() => { const S = window.MosjesStore; S.saveMax = S.saveSize() + 2 * 51 * 5 * 150 + 100; });
  const before = await state(page);
  const r = await page.evaluate(() => [3, 0, -1, 1.5, '2'].map((n) => !!window.MosjesBox.buy('frosty', n).error));
  expect(r).toEqual([true, true, true, true, true]);
  expect(await state(page)).toEqual(before);
  await ask(page);
  await field(page).click();
  await page.keyboard.type('50');
  await expect(field(page)).toHaveValue('2');
});

for (const [w, h] of [[1920, 1080], [412, 780], [360, 640]]) {
  test.describe(w + ' wide', () => {
    test.use({ viewport: { width: w, height: h }, deviceScaleFactor: w > 1000 ? 1 : 2, isMobile: w < 1000, hasTouch: w < 1000 });
    test('question and result fit, also with 12 free cards', async ({ page }) => {
      const errors = await player(page, 120000);
      await ask(page);
      await field(page).click();
      await page.keyboard.type('12');
      const p = await page.locator('.box-pop section').boundingBox();
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y + p.height).toBeLessThanOrEqual(h);
      expect(await yes(page).evaluate((b) => b.scrollWidth <= b.clientWidth && [...b.childNodes].every((x) => { const r = document.createRange(); r.selectNode(x); return r.getBoundingClientRect().height < 40; })), 'the price stays on one line').toBe(true);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/ask-' + w + '.png' });
      await yes(page).click();
      await expect(page.locator('.boxm')).toHaveAttribute('data-stage', 'end');
      await expect(page.locator('.boxm-pick')).toHaveCount(12);
      await page.waitForTimeout(400);
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/open-' + w + '.png' });
      const c = await page.locator('.boxm-card').boundingBox(), a = await page.locator('.boxm-act').boundingBox(), row = await page.locator('.boxm-picks').boundingBox();
      expect(c.y).toBeGreaterThanOrEqual(0);
      expect(a.y + a.height).toBeLessThanOrEqual(h);
      expect(row.x).toBeGreaterThanOrEqual(0);
      expect(row.x + row.width).toBeLessThanOrEqual(w);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      if (w > 1000) await expect(page.locator('.boxm-pick').nth(11)).toBeInViewport({ ratio: 1 });   // a mouse can't swipe: all of them show
      await page.locator('.boxm-pick').nth(11).click();
      await expect(page.locator('.boxm-pick').nth(11)).toBeInViewport({ ratio: 0.9 });
      expect(errors).toEqual([]);
    });
  });
}
