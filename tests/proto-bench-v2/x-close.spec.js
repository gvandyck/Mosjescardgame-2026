// Bench v2 (Gandalf, 6 Dec 2026): "make the modal more obvious and have it a nice X".
// The card viewer and the super zoom each have a round X pinned top-right; it never scrolls away.
// Run: BENCH_PORT=5597 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs x-close
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const ID = 'michelle-iron-tuk';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function open(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000, collection: { 'michelle-iron-tuk': 2 } }); window.MosjesCopies.sync(p); });
  });
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + ID + '"]').first().click();
  await expect(page.locator('.coll-view')).toHaveCount(1);
  return errors;
}

test('Card viewer: a big round X stays in the top-right corner while the page scrolls, and it closes the viewer', async ({ page }) => {
  const errors = await open(page);
  const x = page.locator('body > .coll-x');
  await expect(x).toBeVisible();
  const at = async () => { const b = await x.boundingBox(); return { right: 390 - (b.x + b.width), top: b.y, w: b.width, h: b.height }; };
  const top = await at();
  expect(top.w).toBeGreaterThanOrEqual(44); expect(top.h).toBeGreaterThanOrEqual(44);   // a real tap target
  expect(top.top).toBeLessThan(40); expect(top.right).toBeLessThan(30);
  await page.evaluate(() => { const v = document.querySelector('.coll-view'); v.scrollTop = v.scrollHeight; });
  expect(await at()).toEqual(top);   // pinned: scrolling the viewer doesn't move it
  await x.click();
  await expect(page.locator('.coll-view')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Super zoom: the same X closes only the zoom; the viewer stays', async ({ page }) => {
  const errors = await open(page);
  await page.locator('.coll-view [data-zoom-card]').click();
  const x = page.locator('.czoom .x-close');
  await expect(x).toBeVisible();
  expect((await x.boundingBox()).width).toBeGreaterThanOrEqual(44);
  await x.click();
  await expect(page.locator('.czoom')).toHaveCount(0);
  await expect(page.locator('.coll-view')).toHaveCount(1);
  expect(errors).toEqual([]);
});
