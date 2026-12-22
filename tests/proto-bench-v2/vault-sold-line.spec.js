// Bench v2 Slab Vault, wide screen (Gandalf, 22 Dec 2026): the yellow "Sold …" line after a sale must keep its own height.
// It used to land in the grid's 1fr row and stretch to fill the whole column.
// Run: BENCH_PORT=5967 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs vault-sold-line
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

test('the Sold line after a sale is not stretched on the wide Slab Vault', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, defs = window.MosjesEngine.defs;
    S.reset(); S.create('Gandalf');
    window.MosjesCollection.giveStarter('sterke-jongens');
    const ids = Object.keys(defs).filter((id) => defs[id].art && defs[id].kind === 'mosje');
    const ten = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 };
    S.changeMe((p) => {
      p.coins = 1000;
      p.slabs = Array.from({ length: 24 }, (_, i) => ({ id: 's' + i, cardId: ids[i % ids.length], grade: 10, finish: 'normal', scores: ten, cert: 12346 + i, at: 100 - i }));
      p.slabVault = { featured: 's0', open: 's0', grading: [{ id: 'g1', slab: { id: 'g1s', cardId: ids[0], grade: 0, finish: 'normal' }, sent: Date.now(), back: Date.now() + 3600000 }] };   // one card at the grader: its row sits above the Sold line
    });
  });
  await page.goto(URL + '#slabs');
  await page.reload();
  await page.locator('#screen .slabs-page').waitFor();
  // The line the vault shows after a sale (vault-pick.js doneLine / sell-pick-ui.js doneLine use the same class).
  await page.evaluate(() => {
    const p = document.createElement('p');
    p.className = 'sell-done vs-done'; p.setAttribute('role', 'status');
    p.innerHTML = 'Sold <b>17 slabs</b> for <b>192.052 coins</b>.';
    document.querySelector('#screen .slabs-page .slab-cta').after(p);
  });
  const line = page.locator('#screen .slabs-page > .sell-done');
  await expect(line).toBeVisible();
  const h = await line.evaluate((el) => el.getBoundingClientRect().height);
  expect(h).toBeLessThan(100);   // one line of text plus padding, not the height of the column
  if (SHOTS) await page.screenshot({ path: SHOTS + '/vault-sold-line.png' });
});
