// Bench v2 (Gandalf, 7 Dec 2026): the Gem Mint shine on a loose perfect-10 copy gave the grade away before grading.
// Loose copies (grid, viewer, Zoom) never show it; graded slabs keep it.
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs no-ten-tell
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 1920, height: 1080 } });

test('a loose 10 shows no shine; a graded 10 slab still does', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 2 };
    S.reset(); S.create('Tester');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 100, collection: { 'cless-grinder': 1 } });
      p.copies = { 'cless-grinder': [{ finish: 'normal', scores: ten }] };
      p.slabs = [{ id: 's1', cardId: 'ronald-kip', grade: 10, finish: 'normal', at: 1, scores: ten }];
      window.MosjesCopies.sync(p);
    });
  });
  await page.goto(URL + '#collection');
  const shine = (sel) => page.locator(sel + ' .mc-cond .gem');
  await expect(page.locator('#screen .coll-grid .mc-cond .gem:visible')).toHaveCount(0);   // a slabbed card has a tile too (7 Dec)
  await expect(shine('#screen .vault .slab-card')).toBeVisible();
  await page.locator('#screen [data-card="cless-grinder"]').first().click();
  await expect(shine('#screen .coll-view')).toBeHidden();
  await page.locator('#screen [data-zoom-card]').click();
  await expect(shine('.czoom')).toBeHidden();
  // A slab still waiting for its number ("?") hides it too; once the grade is out it shows.
  const rolling = await page.evaluate(() => {
    const s = window.MosjesSave.me().slabs[0], box = document.createElement('div');
    document.body.appendChild(box);
    const read = (grade) => { box.innerHTML = window.MosjesSlabs.slab(Object.assign({}, s, { grade })); return getComputedStyle(box.querySelector('.gem')).display; };
    const out = [read(null), read(10)];
    box.remove();
    return out;
  });
  expect(rolling).toEqual(['none', 'block']);
  expect(errors).toEqual([]);
});
