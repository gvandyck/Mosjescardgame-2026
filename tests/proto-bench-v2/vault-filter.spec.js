// Bench v2, 20 Dec 2026 (Gandalf: "more options for sorting/filtering (wavey, fuzzy)"). The Slab Vault gets a "Show" row:
// All · one finish at a time (with its count, only finishes you have) · "10s only"; and a "Finish" sort (Fuzzy, Wavey,
// Confetti, Holo, Common; worth within). Remembered on the device; "Slabs: 3" counts what you see (Gandalf, 31 Dec); Select all = only what is shown.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/vault-filter.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const slab = (id, cardId, grade, finish, at) => ({ id, cardId, grade, finish, at, cert: at, holo: finish !== 'normal',
  scores: { centering: grade, corners: grade, surface: grade, print: grade, v: 2 }, topper: grade === 10 ? { no: 1 } : undefined });
const SLABS = [slab('n9', 'jeffrey-strongman', 9, 'normal', 1), slab('n10', 'kannetje-melk', 10, 'normal', 2),
  slab('h8', 'jeffrey-strongman', 8, 'holo', 3), slab('w10', 'martin-precision-driver', 10, 'wavey', 4),
  slab('w95', 'gandoe-cloude-wizard', 9.5, 'wavey', 5), slab('f10', 'te-hard-gaan', 10, 'dubbel', 6),
  slab('f95', 'ff-haaltje-nemen', 9.5, 'dubbel', 7), slab('n7', 'michelle-iron-tuk', 7, 'normal', 8)];

async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((slabs) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 500, slabs: JSON.parse(JSON.stringify(slabs)), slabVault: { featured: 'n9', open: null } }); });
    localStorage.removeItem('mosjes.bench.vault-sort'); localStorage.removeItem('mosjes.bench.vault-filter');
  }, SLABS);
  await page.goto(URL + '#slabs');
  await page.locator('#screen .slab-grid').waitFor();
  return errors;
}
const shown = (page) => page.locator('#screen .slab-grid .slab-tile').evaluateAll((l) => l.map((e) => e.dataset.open || e.dataset.tick).sort());
const chip = (page, sel) => page.locator('#screen .slab-shelf .vault-show:not(.vault-kinds) ' + sel);

for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]]) {
  test(name + ': show one finish, 10s only, Finish sort, remembered, Select all = shown', async ({ page }) => {
    await page.setViewportSize(size);
    const errors = await seeded(page);
    // Only the finishes this player has (no Confetti), each with its count.
    await expect(chip(page, '.chip')).toHaveText(['All 8', 'Common 3', 'Holo 1', 'Wavey 2', 'Fuzzy 2', '10s only 3']);
    await expect(page.locator('#screen .slab-shelf h2')).toHaveText('Slabs: 8');
    await chip(page, '[data-fin=dubbel]').click();
    expect(await shown(page)).toEqual(['f10', 'f95']);
    await expect(page.locator('#screen .slab-shelf h2')).toHaveText('Slabs: 2');
    await chip(page, '[data-fin=wavey]').click();   // one at a time
    expect(await shown(page)).toEqual(['w10', 'w95']);
    await chip(page, '[data-ten]').click();
    expect(await shown(page)).toEqual(['w10']);
    await expect(chip(page, '[data-ten]')).toHaveAttribute('aria-pressed', 'true');
    await chip(page, '[data-fin=""]').click();   // All finishes, still 10s only
    expect(await shown(page)).toEqual(['f10', 'n10', 'w10']);
    await chip(page, '[data-ten]').click();
    expect(await shown(page)).toHaveLength(8);

    // No Finish sort (Gandalf, 21 Dec: "remove finish, since grading is kind of the same"); Grade sorts highest first.
    await expect(page.locator('#screen .slab-shelf [data-sort=finish]')).toHaveCount(0);
    await page.locator('#screen .slab-shelf [data-sort=grade]').click();
    await expect(page.locator('#screen .slab-shelf [data-sort=grade]')).toHaveAttribute('aria-pressed', 'true');

    // Remembered after a reload.
    await chip(page, '[data-fin=dubbel]').click();
    await page.reload();
    await page.locator('#screen .slab-grid').waitFor();
    expect(await shown(page)).toEqual(['f10', 'f95']);
    await expect(page.locator('#screen .slab-shelf [data-sort=grade]')).toHaveAttribute('aria-pressed', 'true');

    // Select all picks only what is shown.
    await page.locator('#screen [data-do=select]').click();
    await page.locator('.vs-bar [data-vs=all]').click();
    await expect(page.locator('.vs-bar .vs-n')).toHaveText('2 slabs');
    const bad = await page.locator('#screen .slab-shelf .chip').evaluateAll((l) => l.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().height < 44).map((b) => b.textContent));
    expect(bad).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/vault-filter-' + name + '.png' });
    expect(errors).toEqual([]);
  });
}

/* Gandalf, 26 Dec 2026: "click on a category and ONLY show mosjes, so a filter". */
for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]]) {
  test(name + ': Category shows one kind of card, with Show, Select all and the search; remembered', async ({ page }) => {
    await page.setViewportSize(size);
    const errors = await seeded(page);
    const kind = (k) => page.locator('#screen .vault-kinds [data-kind="' + k + '"]');
    await expect(page.locator('#screen .vault-kinds .chip')).toHaveText(['All 8', 'Mosjes 5', 'Piecies 1', 'Snelle 1', 'Energy 1']);   // no Places: he has none
    await expect(page.locator('#screen .slab-shelf [data-sort=category]')).toHaveCount(0);
    await kind('mosje').click();
    expect(await shown(page)).toEqual(['h8', 'n7', 'n9', 'w10', 'w95']);
    await expect(kind('mosje')).toBeFocused();
    await expect(page.locator('#screen .slab-shelf h2')).toHaveText('Slabs: 5');
    if (SHOTS) { await page.locator('#screen .slab-shelf').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 90)); await page.waitForTimeout(500); await page.screenshot({ path: SHOTS + '/vault-kind-' + name + '.png' }); }
    await kind('snelle').click();   // one at a time
    expect(await shown(page)).toEqual(['f95']);
    await kind('mosje').click();
    await chip(page, '[data-fin=wavey]').click();   // together with the Show row
    expect(await shown(page)).toEqual(['w10', 'w95']);
    await page.reload();
    await page.locator('#screen .slab-grid').waitFor();
    expect(await shown(page)).toEqual(['w10', 'w95']);
    await page.locator('#screen [data-do=select]').click();
    await page.locator('.vs-bar [data-vs=all]').click();
    await expect(page.locator('.vs-bar .vs-n')).toHaveText('2 slabs');
    await kind('energy').click();
    await expect(page.locator('#screen .vf-none')).toHaveText('No slabs match these filters.');
    await chip(page, '[data-fin=""]').click();
    expect(await shown(page)).toEqual(['n10']);
    await kind('').click();
    expect(await shown(page)).toHaveLength(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
