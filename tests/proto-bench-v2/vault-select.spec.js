// Bench v2: Select in the Slab Vault (Gandalf, 19 Dec 2026: "sell multiple"). Desktop 1920x1080 and phone 412, on the
// device save (?local). The emulator spec (cloud/vault-sell-multiple.spec.js) checks the Firestore side.
// Run: BENCH_PORT=5611 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs proto-bench-v2/vault-select.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const slab = (id, cardId, grade, finish, at, extra) => Object.assign({ id, cardId, grade, finish, at, cert: at, holo: finish !== 'normal',
  scores: { centering: grade, corners: grade, surface: grade, print: grade, v: 2 }, topper: grade === 10 ? { no: 1 } : undefined }, extra);
const SLABS = [slab('a', 'jeffrey-strongman', 9, 'normal', 1000), slab('b', 'gandoe-cloude-wizard', 7, 'wavey', 2000),
  slab('c', 'kannetje-melk', 10, 'normal', 3000), slab('d', 'jeffrey-strongman', 8, 'holo', 4000),
  slab('e', 'michelle-iron-tuk', 8.5, 'confetti', 5000), slab('f', 'kannetje-melk', 7.5, 'normal', 6000, { ruil: true })];

async function seeded(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((slabs) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 500, slabs: JSON.parse(JSON.stringify(slabs)), slabVault: { featured: 'c', open: null } }); });
  }, SLABS);
  await page.goto(URL + '#slabs');
  await page.locator('#screen .slab-grid').waitFor();
  return errors;
}
const tick = (page, id) => page.locator('#screen .slab-tile[data-tick="' + id + '"]').click();

for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 412, height: 915 }]]) {
  test(name + ': Select, tick, Select all / Clear, sort, sell to the shop', async ({ page }) => {
    await page.setViewportSize(size);
    const errors = await seeded(page);
    await expect(page.locator('#screen [data-do=select]')).toHaveText('Select');
    await page.locator('#screen [data-do=select]').click();
    await expect(page.locator('#screen [data-do=select]')).toHaveText('Done');
    await expect(page.locator('#screen .slab-tile[data-open]')).toHaveCount(0);   // a tap ticks now, it does not open
    await expect(page.locator('#screen .slab-tile[data-tick-no]')).toHaveCount(1);   // the Traded Slab
    await expect(page.locator('#screen .slab-tile[data-tick-no] .vs-no')).toHaveText('From Daggoe: sell it on its own page');
    for (const id of ['c', 'b', 'e']) await tick(page, id);   // the showcase 10, a Wavey: no guarding
    await expect(page.locator('.vs-bar .vs-n')).toHaveText('3 slabs');
    const worth = await page.evaluate(() => ['c', 'b', 'e'].reduce((a, id) => a + MosjesWorth.slabNow(MosjesSave.me().slabs.find((s) => s.id === id)), 0));
    await expect(page.locator('.vs-bar .vs-coins b')).toHaveText(await page.evaluate((n) => MosjesMarketUI.num(n), worth));
    await page.locator('#screen .slab-shelf [data-sort=grade]').click();   // sorting keeps the ticks
    await expect(page.locator('#screen .slab-tile[data-tick="c"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.vs-bar .vs-n')).toHaveText('3 slabs');
    // No text cut off in the bar, and every tap at least 44 px.
    const bad = await page.locator('.vs-bar .btn, #screen [data-do=select]').evaluateAll((l) => l.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().height < 44).map((b) => b.textContent));
    expect(bad).toEqual([]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/vault-select-' + name + '.png' });
    await page.locator('.vs-bar [data-vs=all]').click();
    await expect(page.locator('.vs-bar .vs-n')).toHaveText('5 slabs');
    await page.locator('.vs-bar [data-vs=clear]').click();
    await expect(page.locator('.vs-bar .vs-n')).toHaveText('0 slabs');
    await expect(page.locator('.vs-bar [data-vs=shop]')).toBeDisabled();
    for (const id of ['a', 'c']) await tick(page, id);
    await page.locator('.vs-bar [data-vs=shop]').click();
    const pop = page.locator('.mk-confirm.vs-pop');
    await expect(pop.locator('.vs-list li')).toHaveCount(2);
    await expect(pop).toContainText('Your showcase slab is one of them.');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/vault-select-' + name + '-confirm.png' });
    const total = +(await pop.locator('.vs-total').getAttribute('data-coins'));
    await pop.locator('[data-c=yes]').click();
    await expect(page.locator('#screen .vs-done')).toContainText('Sold 2 slabs');
    const p = await page.evaluate(() => ({ coins: MosjesSave.me().coins, ids: MosjesSave.me().slabs.map((s) => s.id).sort() }));
    expect(p.ids).toEqual(['b', 'd', 'e', 'f']);
    expect(Math.abs(p.coins - 500 - total)).toBeLessThanOrEqual(Math.ceil(total * 0.01));   // the price moves a little between the yes and the sale
    await expect(page.locator('#screen [data-do=select]')).toHaveText('Select');   // back to normal afterwards
    await expect(page.locator('.vs-bar')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('phone: list 2 on the Market with edited prices; a listed slab can not be ticked again', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  const errors = await seeded(page);
  await page.locator('#screen [data-do=select]').click();
  for (const id of ['a', 'd']) await tick(page, id);
  await page.locator('.vs-bar [data-vs=market]').click();
  const pop = page.locator('.mk-confirm.vs-pop');
  await pop.locator('[data-vs-price="a"]').fill('0');
  await expect(pop.locator('[data-vs-why="a"]')).toHaveText('The lowest price is 1 coin.');
  await expect(pop.locator('[data-c=yes]')).toBeDisabled();
  await pop.locator('[data-vs-price="a"]').fill('5');
  await pop.locator('[data-vs-price="d"]').fill('7');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/vault-select-phone-market.png' });
  await pop.locator('[data-c=yes]').click();
  await expect(page.locator('#screen .vs-done')).toContainText('Listed 2 slabs on the Market.');
  const listed = await page.evaluate(() => MosjesSave.me().slabs.filter((s) => s.listing).map((s) => s.id).sort());
  expect(listed).toEqual(['a', 'd']);
  await page.locator('#screen [data-do=select]').click();
  await expect(page.locator('#screen .slab-tile[data-tick-no]')).toHaveCount(3);   // 2 listed + the Traded Slab
  expect(errors).toEqual([]);
});

/* Gandalf, 19 Dec: "clean up selector bar" ("Select all" wrapped onto two lines at a laptop width). 48 slabs picked, as in
   his screenshot: no label wraps or is cut, every tap at least 44 px, the bar inside the screen. */
for (const [name, size] of [['1920', { width: 1920, height: 1080 }], ['1366', { width: 1366, height: 768 }], ['phone', { width: 412, height: 915 }]]) {
  test('bar at ' + name + ': no label wraps with 48 slabs picked', async ({ page }) => {
    await page.setViewportSize(size);
    const errors = await seeded(page);
    await page.evaluate(() => MosjesSave.changeMe((p) => {
      const base = p.slabs.filter((s) => !s.ruil);
      for (let i = 0; p.slabs.length < 49; i++) p.slabs.push(Object.assign({}, base[i % base.length], { id: 'x' + i, at: 7000 + i, grade: 10 }));
    }));
    await page.goto('/prototypes/bench-v2/index.html?local#dashboard');
    await page.goto('/prototypes/bench-v2/index.html?local#slabs');
    await page.locator('#screen [data-do=select]').click();
    await page.locator('.vs-bar [data-vs=all]').click();
    await expect(page.locator('.vs-bar .vs-n')).toHaveText('48 slabs');
    if (name === 'phone') {   // above the bottom menu from the first tap
      const gap = await page.evaluate(() => innerHeight - document.querySelector('.vs-bar').getBoundingClientRect().bottom);
      expect(gap).toBeGreaterThanOrEqual(76);
    }
    const bad = await page.locator('.vs-bar .btn, .vs-bar .vs-n, .vs-bar .vs-coins').evaluateAll((l) => l.map((e) => {
      const r = e.getBoundingClientRect(), range = document.createRange();
      range.selectNodeContents(e);
      const tops = [...range.getClientRects()].map((x) => x.top).sort((a, b) => a - b);
      const rows = tops.length ? 1 + tops.filter((t, k) => k && t - tops[k - 1] > 10).length : 1;   // a new line starts 10+ px lower
      return { t: e.textContent, rows, cut: e.scrollWidth > e.clientWidth + 1, h: r.height, btn: e.classList.contains('btn'), out: r.right > innerWidth || r.left < 0 };
    }).filter((x) => x.rows > 1 || x.cut || x.out || (x.btn && x.h < 44)));
    expect(bad).toEqual([]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/vault-bar-' + name + '.png' });
    expect(errors).toEqual([]);
  });
}
