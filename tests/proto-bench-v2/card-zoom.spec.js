// Bench v2 (Gandalf, 6 Dec 2026): super zoom in the Collection viewer, the projected worth under its buttons,
// long card names without '…', and the pulled copy's own condition on the pack reveal.
// Run: BENCH_PORT=5597 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-zoom
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const ID = 'michelle-iron-tuk';

async function seeded(page, seed) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((seed) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000 }, seed); window.MosjesCopies.sync(p); });
  }, seed);
  return errors;
}

test.use({ viewport: { width: 1024, height: 768 } });

test('Zoom: the viewer card full screen, a tap magnifies it, Esc closes only the zoom; the projected worth sits under the buttons', async ({ page }) => {
  const errors = await seeded(page, { collection: { [ID]: 1 } });
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + ID + '"]').first().click();
  await expect(page.locator('.coll-view .proj-worth')).toHaveText(/^As a slab it sells for [\d.]+–[\d.]+ coins/);
  await page.locator('.coll-view [data-zoom-card]').click();
  const card = page.locator('.czoom .mc');
  await expect(card).toHaveCount(1);
  const w0 = (await card.boundingBox()).width;
  expect(w0).toBeGreaterThan(400);
  await page.locator('.czoom-stage').click();
  await expect(page.locator('.czoom-stage')).toHaveClass(/\bin\b/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.czoom')).toHaveCount(0);
  await expect(page.locator('.coll-view')).toHaveCount(1);   // Esc closed the zoom, not the viewer
  expect(errors).toEqual([]);
});

test('Long names fit on the card face without an ellipsis', async ({ page }) => {
  await seeded(page, {});
  const cut = await page.evaluate(() => ['jammertje-gepakt', 'bong-hit-demolition', 'ff-haaltje-nemen'].map((id) => {
    const d = window.MosjesEngine.def(id), box = document.createElement('div');
    box.innerHTML = window.MosjesCards.renderCard(d, { width: '160px' });
    document.body.appendChild(box);
    const n = box.querySelector('.n1'), over = n.scrollWidth > n.clientWidth + 1;
    box.remove();
    return over;
  }));
  expect(cut).toEqual([false, false, false]);
});

test('Pack reveal: every pulled card shows its own condition', async ({ page }) => {
  await seeded(page, { packs: { 'obby-crew': 1 }, collection: {} });
  await page.goto(URL + '#packs');
  await page.reload();
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('reveal');
  await expect(page.locator('#screen .rcard .mc.mc-cond')).toHaveCount(5);
});

// Gandalf, 6 Dec 2026: "clicking on the slab should open it as popup so you can return to looking at collection" and
// "i also wanna zoom into this card, its the slab!!"
test('Collection: a slab opens as a pop-up (you stay in the Collection), Zoom shows the whole slab, Esc closes one layer at a time; the Vault page has Zoom too', async ({ page }) => {
  const errors = await seeded(page, { collection: { [ID]: 1 }, slabs: [{ id: 'sl1', cardId: ID, grade: 9.5, finish: 'holo', cert: 1, at: 0,
    scores: { centering: 9.5, corners: 10, surface: 10, print: 10, v: 3 } }] });
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-slab=sl1]').click();
  await expect(page.locator('.mk-look')).toHaveCount(1);
  expect(await page.evaluate(() => location.hash)).toBe('#collection');
  await expect(page.locator('.mk-look')).toContainText('½ flaw');
  await page.locator('.mk-look [data-look=zoom]').click();
  await expect(page.locator('.czoom .mslab, .czoom .slab-case, .czoom [class*="slab"]').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.czoom')).toHaveCount(0);
  await expect(page.locator('.mk-look')).toHaveCount(1);   // Esc closed the zoom, not the pop-up
  await page.keyboard.press('Escape');
  await expect(page.locator('.mk-look')).toHaveCount(0);
  await page.locator('#screen [data-slab=sl1]').click();
  await page.locator('.mk-look [data-look=go]').click();   // Open in Slab Vault
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#slab');
  await page.locator('#screen [data-do=zoom]').click();
  await expect(page.locator('.czoom')).toHaveCount(1);
  expect(errors).toEqual([]);
});
