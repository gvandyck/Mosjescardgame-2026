// Bench v2 (Gandalf, 6 Dec 2026): "make the modal more obvious and have it a nice X".
// The card viewer and the super zoom each have a round X top-right. Wide screens (7 Dec): the viewer is a box with the X in its
// corner and ‹ › on its sides; a click outside the box closes it. Phone: full screen, the X never scrolls away.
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
  const x = page.locator('.coll-view .coll-x');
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

test.describe('desktop', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, hasTouch: false, isMobile: false });
  test('Card viewer is a box: X in its corner, ‹ › on its sides, only a click outside it closes', async ({ page }) => {
    const errors = await open(page);
    await page.waitForTimeout(400);
    const at = (sel) => page.locator('.coll-view ' + sel).boundingBox();
    const box = await at('.coll-view-in'), x = await at('.coll-x');
    expect(box.x).toBeGreaterThan(200);   // room outside it
    expect(box.x + box.width - (x.x + x.width)).toBeLessThan(30);
    expect(x.y - box.y).toBeLessThan(30);
    await expect(page.locator('.coll-view').getByRole('button', { name: 'Close', exact: true })).toHaveCount(1);   // only the X
    await page.mouse.click(box.x + 30, box.y + box.height - 30);   // inside the box: stays
    await expect(page.locator('.coll-view')).toHaveCount(1);
    await page.mouse.click(40, 540);   // outside: closes
    await expect(page.locator('.coll-view')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
  test('‹ › sit left and right of the card', async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Nav'); window.MosjesCollection.giveStarter('sterke-jongens'); });
    await page.goto(URL + '#collection');
    await page.reload();
    await page.locator('#screen [data-card]').first().click();
    await page.waitForTimeout(400);
    const at = (sel) => page.locator('.coll-view ' + sel).boundingBox();
    const box = await at('.coll-view-in'), card = await at('.coll-view-card .mc'), prev = await at('[data-step="-1"]'), next = await at('[data-step="1"]');
    expect(prev.x + prev.width).toBeLessThan(card.x);
    expect(prev.x - box.x).toBeLessThan(40);
    expect(box.x + box.width - (next.x + next.width)).toBeLessThan(40);
  });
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
