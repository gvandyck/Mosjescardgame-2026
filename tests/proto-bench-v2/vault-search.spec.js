// Bench v2 Slab Vault: the Collection's search bar in "Your slabs" (Gandalf, 26 Dec 2026: "add the same search bar as
// collection/market"). It works with Sort and Show, and Select only picks and sells what you can see.
// Run: BENCH_PORT=5621 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs vault-search
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const DESK = { width: 1920, height: 1080 };
const slab = (id, cardId, grade, finish, at) => ({ id, cardId, grade, finish, at, cert: at, holo: finish !== 'normal',
  scores: { centering: grade, corners: grade, surface: grade, print: grade, v: 2 }, topper: grade === 10 ? { no: 1 } : undefined });
const SLABS = [slab('n9', 'jeffrey-strongman', 9, 'normal', 1), slab('n10', 'kannetje-melk', 10, 'normal', 2),
  slab('h8', 'jeffrey-strongman', 8, 'holo', 3), slab('w10', 'martin-precision-driver', 10, 'wavey', 4),
  slab('w95', 'gandoe-cloude-wizard', 9.5, 'wavey', 5), slab('f10', 'te-hard-gaan', 10, 'dubbel', 6),
  slab('f95', 'ff-haaltje-nemen', 9.5, 'dubbel', 7), slab('n7', 'michelle-iron-tuk', 7, 'normal', 8)];

async function seeded(page, size) {
  await page.setViewportSize(size);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((slabs) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 500, slabs: JSON.parse(JSON.stringify(slabs)), slabVault: { featured: 'n9', open: null } }); });
    localStorage.removeItem('mosjes.bench.vault-sort'); localStorage.removeItem('mosjes.bench.vault-filter');
    window.Shell.go('slabs');
  }, SLABS);
  await page.locator('#screen .slab-grid').waitFor();
  return errors;
}
const box = (page) => page.locator('#screen .slab-shelf [data-coll-q]');
const shown = (page) => page.locator('#screen .slab-grid .slab-tile').evaluateAll((l) => l.map((e) => e.dataset.open || e.dataset.tick));

test('finds names and texts, names first, with the count, Sort and Show; nothing found says so', async ({ page }) => {
  const errors = await seeded(page, DESK);
  await box(page).click();
  await page.keyboard.type('strongman jeffrey');
  await expect.poll(() => shown(page)).toEqual(['h8', 'n9']);
  await expect(box(page)).toBeFocused();
  await expect(page.locator('#screen .slab-shelf h2')).toHaveText('Slabs: 2');
  await page.locator('#screen .slab-shelf [data-sort=grade]').click();
  expect(await shown(page)).toEqual(['n9', 'h8']);
  await expect(box(page)).toHaveValue('strongman jeffrey');
  await page.locator('#screen .vault-show [data-fin=holo]').click();
  expect(await shown(page)).toEqual(['h8']);
  await page.locator('#screen .vault-show [data-fin=""]').click();
  await box(page).fill('tools you attach to jeffrey');   // an ability
  await expect.poll(() => shown(page)).toEqual(['n9', 'h8']);
  await box(page).fill('michelle');   // the name before a text that names her, whatever the sort says
  await expect.poll(async () => (await shown(page))[0]).toBe('n7');
  await box(page).fill('<b>zzz');
  await expect(page.locator('#screen .vf-none')).toHaveText('No slabs found for “<b>zzz”.');
  await box(page).fill('');
  await expect.poll(async () => (await shown(page)).length).toBe(8);
  expect(errors).toEqual([]);
});

test('Select picks only what you found; a hidden tick is not sold and comes back', async ({ page }) => {
  const errors = await seeded(page, DESK);
  await page.locator('#screen [data-do=select]').click();
  await page.locator('#screen [data-tick=n7]').click();
  await box(page).fill('strongman');
  await expect(page.locator('.vs-bar .vs-n')).toHaveText('0 slabs');
  await page.locator('.vs-bar [data-vs=all]').click();
  await expect(page.locator('.vs-bar .vs-n')).toHaveText('2 slabs');
  await page.locator('.vs-bar [data-vs=shop]').click();
  await expect(page.locator('.vs-pop .vs-list li')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await box(page).fill('');
  await expect(page.locator('.vs-bar .vs-n')).toHaveText('3 slabs');
  expect(errors).toEqual([]);
});

test('kept when you look at a slab and come back, empty on a new visit, apart from the Collection', async ({ page }) => {
  const errors = await seeded(page, DESK);
  await box(page).fill('strongman');
  await expect.poll(async () => (await shown(page)).length).toBe(2);
  await page.locator('#screen .slab-grid [data-open=h8]').click();
  await page.locator('#screen .detail-page').waitFor();
  await page.goBack();
  await expect(box(page)).toHaveValue('strongman');
  expect(await shown(page)).toHaveLength(2);
  await box(page).fill('strong');
  await page.evaluate(() => window.Shell.go('collection'));   // at once: the typing timer must not touch the new page
  await expect(page.locator('#screen .coll-tools [data-coll-q]')).toHaveValue('');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.Shell.go('slabs'));
  await expect(box(page)).toHaveValue('');
  await expect.poll(async () => (await shown(page)).length).toBe(8);
  expect(errors).toEqual([]);
});

test('a redraw while you type keeps the cursor in the box', async ({ page }) => {
  await seeded(page, DESK);
  await box(page).click();
  await page.keyboard.type('strong');
  await page.evaluate(() => window.MosjesSlabs.refresh());
  await expect(box(page)).toBeFocused();
  await page.keyboard.type('man');
  await expect(box(page)).toHaveValue('strongman');
});

for (const [name, size] of [['desktop', DESK], ['laptop', { width: 1366, height: 768 }], ['narrow', { width: 1120, height: 800 }], ['phone-412', { width: 412, height: 915 }], ['phone-360', { width: 360, height: 780 }]]) {
  test(name + ': it fits, a finger tall', async ({ page }) => {
    await seeded(page, size);
    const b = await box(page).locator('..').boundingBox(), sel = await page.locator('#screen [data-do=select]').boundingBox();
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.width).toBeGreaterThanOrEqual(220);
    if (size.width >= 1300) expect(Math.abs(b.y + b.height / 2 - sel.y - sel.height / 2)).toBeLessThan(2);   // one line with Select
    else expect(b.y).toBeGreaterThanOrEqual(sel.y + sel.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (!SHOTS) return;
    if (size.width < 1100) await page.locator('#screen .slab-shelf').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90));
    await page.waitForTimeout(500);
    await page.screenshot({ path: SHOTS + '/' + name + '.png' });
    await box(page).fill('strongman');
    await page.waitForTimeout(600);
    await page.screenshot({ path: SHOTS + '/' + name + '-strongman.png' });
  });
}
