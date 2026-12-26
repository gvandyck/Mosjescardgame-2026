// Bench v2: sorting "Your slabs" in the Slab Vault (Gandalf, 8 Dec). Phone 412 and desktop 1920x1080, dark and light.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs vault-sort
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const slab = (id, cardId, grade, finish, at) => ({ id, cardId, grade, finish, at, cert: at, holo: finish !== 'normal',
  scores: { centering: grade, corners: grade, surface: grade, print: grade, v: 2 }, topper: grade === 10 ? { no: 1 } : undefined });
/* Newest first: d, c, b, a. */
const SLABS = [slab('a', 'jeffrey-strongman', 9, 'normal', 1000), slab('b', 'gandoe-cloude-wizard', 7, 'wavey', 2000),
  slab('c', 'kannetje-melk', 10, 'normal', 3000), slab('d', 'jeffrey-strongman', 8, 'holo', 4000)];

async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((slabs) => {
    const S = window.MosjesSave, now = Date.now();
    S.reset(); S.create('Gandalf');
    const waiting = (id, back) => ({ id, slab: { id, cardId: 'kannetje-melk', grade: 8, finish: 'normal', at: now, cert: 9, scores: slabs[0].scores }, sent: now - 1000, back, express: false, fee: 50 });
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 500, slabs: JSON.parse(JSON.stringify(slabs)),
        slabVault: { featured: 'a', open: null, grading: [waiting('g-back', now - 1), waiting('g-wait', now + 36e5)] } });
    });
  }, SLABS);
  await page.goto(URL + '#slabs');
  await page.locator('#screen .slab-grid').waitFor();
  return errors;
}
const order = (page) => page.locator('#screen .slab-grid .slab-tile').evaluateAll((l) => l.map((e) => e.dataset.open));
const chip = (page, k) => page.locator('#screen .slab-shelf [data-sort="' + k + '"]');
const saved = (page) => page.evaluate(() => { const p = window.MosjesSave.me(); return JSON.stringify([p.slabs.map((s) => [s.id, s.cardId, s.grade, s.finish, s.at]), p.slabVault, p.coins]); });
/* What the order should be, worked out here from the card numbers and the worth. */
const expected = (page, by) => page.evaluate((by) => {
  const no = (s) => window.MOSJES_DECK.cards.find((c) => c.id === s.cardId).number;
  const l = window.MosjesSave.me().slabs.slice();
  if (by === 'number') l.sort((a, b) => no(a) - no(b) || b.at - a.at);
  if (by === 'value') l.sort((a, b) => window.MosjesWorth.slabNow(b) - window.MosjesWorth.slabNow(a));
  return l.map((s) => s.id);
}, by);

async function walk(page) {
  const before = await saved(page);
  await expect(page.locator('#screen .slab-shelf .coll-sort:not(.vault-show) .chip')).toHaveText(['New ↓', '#', 'Value', 'Rarity', 'Grade', 'No.', 'Name', 'Category']);
  expect(await order(page)).toEqual(['d', 'c', 'b', 'a']);   // newest first, as before

  await chip(page, 'grade').click();
  expect(await order(page)).toEqual(['c', 'a', 'd', 'b']);
  await expect(chip(page, 'grade')).toHaveText('Grade ↓');
  await expect(chip(page, 'grade')).toBeFocused();
  await chip(page, 'grade').click();
  expect(await order(page)).toEqual(['b', 'd', 'a', 'c']);
  await expect(chip(page, 'grade')).toHaveText('Grade ↑');

  await chip(page, 'number').click();
  const byNumber = await expected(page, 'number');
  expect(await order(page)).toEqual(byNumber);
  await expect(chip(page, 'number')).toHaveText('# ↑');

  await chip(page, 'value').click();
  expect(await order(page)).toEqual(await expected(page, 'value'));
  await chip(page, 'rarity').click();
  const rarity = await order(page);
  expect(rarity.slice(0, 2)).toEqual(['b', 'd']);   // Wavey, then Holo, then the Commons

  await chip(page, 'new').click();
  await chip(page, 'new').click();
  expect(await order(page)).toEqual(['a', 'b', 'c', 'd']);

  // Only the grid moves: the save, the showcase and the grader's list are untouched.
  expect(await saved(page)).toBe(before);
  await expect(page.locator('#screen .slab-hero [data-open]').first()).toHaveAttribute('data-open', 'a');
  await expect(page.locator('#screen .grader .gr-item')).toHaveCount(2);
  await expect(page.locator('#screen .grader [data-reveal]')).toHaveCount(1);
  for (const b of await page.locator('#screen .slab-shelf .coll-sort .chip').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

  // The choice is kept on this device.
  await chip(page, 'grade').click();
  await page.reload();
  await page.locator('#screen .slab-grid').waitFor();
  await expect(chip(page, 'grade')).toHaveAttribute('aria-pressed', 'true');
  expect(await order(page)).toEqual(['c', 'a', 'd', 'b']);
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
/* Name and Category (Gandalf, 26 Dec 2026: "Add Sorting by Name and Category (Like Mosjes, Piecies, Snelle) to Vault view"). */
async function nameAndCategory(page) {
  const mix = [['p2', 'te-hard-gaan'], ['m2', 'michelle-iron-tuk'], ['s1', 'ff-haaltje-nemen'], ['m1', 'jeffrey-strongman'], ['e0', 'kannetje-melk'], ['e1', null], ['l1', null]];
  await page.evaluate(([mix, proto]) => {
    const first = (kind) => window.MOSJES_DECK.cards.find((c) => c.kind === kind).id;
    window.MosjesSave.changeMe((p) => { p.slabs = mix.map(([id, c], i) => Object.assign({}, proto, { id, cardId: c || first(id === 'e1' ? 'energy' : 'place'), at: i, cert: i + 1 })); });
    window.MosjesSlabs.refresh();
  }, [mix, SLABS[0]]);
  await chip(page, 'category').click();
  expect(await order(page)).toEqual(['m1', 'm2', 'p2', 'l1', 's1', 'e0', 'e1']);   // Mosjes, Piecies, Places, Snelle, Energy; A to Z within
  await chip(page, 'category').click();
  expect(await order(page)).toEqual(['e0', 'e1', 's1', 'l1', 'p2', 'm1', 'm2']);
  await chip(page, 'name').click();
  await expect(chip(page, 'name')).toHaveText('Name ↑');
  const shownNames = async () => { const ids = await order(page); return page.evaluate((l) => l.map((id) => window.MosjesEngine.def(window.MosjesSave.me().slabs.find((s) => s.id === id).cardId).name), ids); };
  const az = await shownNames();
  expect(az).toEqual(az.slice().sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })));
  await chip(page, 'name').click();
  expect(await shownNames()).toEqual(az.slice().reverse());
  await page.reload();
  await page.locator('#screen .slab-grid').waitFor();
  await expect(chip(page, 'name')).toHaveText('Name ↓');   // remembered
}
async function shots(page, name) {
  if (!SHOTS) return;
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => { window.localStorage.setItem('mosjes.bench.theme', t); }, theme);
    await page.reload();
    await page.locator('#screen .slab-grid').waitFor();
    await page.locator('#screen .slab-shelf').evaluate((e) => e.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(600);
    await page.screenshot({ path: SHOTS + '/vault-sort-' + name + '-' + theme + '.png' });
  }
}

test.describe('Phone 412', () => {
  test.use({ viewport: { width: 412, height: 915 } });
  test('Sort the slabs, turn it round, remembered', async ({ page }) => {
    const errors = await seeded(page);
    await walk(page);
    await nameAndCategory(page);
    await shots(page, 'phone');
    expect(errors).toEqual([]);
  });
});
test.describe('Desktop 1920', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  test('Sort the slabs, turn it round, remembered', async ({ page }) => {
    const errors = await seeded(page);
    await walk(page);
    await nameAndCategory(page);
    await shots(page, 'desktop');
    expect(errors).toEqual([]);
  });
});
