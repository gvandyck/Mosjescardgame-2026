// Bench v2 (Phase 76, plan 76-06, D-15): page sweep. Every page at phone (~395 px) and desktop (1280 px):
// no sideways scroll, no page errors, every visible h1/h2 fits its box. Animations stay Off (the webdriver default),
// so nothing waits on timing. SHOT_DIR=<folder> also saves a full-page screenshot per page (page-viewport.png).
// Run: BENCH_PORT=5576 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs pages
import { test, expect } from '@playwright/test';
import { URL, seededShell, openBattle } from './fx-helpers.js';

const SHOTS = process.env.SHOT_DIR;
const GANDOE = 'gandoe-cloude-wizard';
const report = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p });
const route = (page) => page.evaluate(() => window.Shell.current());
const SLABS = [
  { id: 'g3', cardId: 'jeffrey-strongman', grade: 3, at: 1, cert: 1, finish: 'normal', scores: report(3, 3, 3, 3) },
  { id: 'h9', cardId: GANDOE, grade: 9, at: 2, cert: 2, finish: 'holo', scores: report(10, 9, 10, 10) },
  { id: 'c10', cardId: 'binti-sharp-tongue', grade: 10, at: 3, cert: 3, finish: 'confetti', scores: report(10, 10, 10, 10) }
];

/* Errors of any kind on the page. */
function watch(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

/* The shared checks: no sideways scroll, every visible block h1/h2 fits, optional screenshot. */
async function check(page, name, label) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, name + ': sideways scroll').toBeLessThanOrEqual(cw);
  const over = await page.evaluate(() => Array.from(document.querySelectorAll('h1, h2')).filter((h) => {
    const r = h.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(h).display === 'inline') return false;
    return h.scrollWidth > h.clientWidth + 1;
  }).map((h) => h.textContent.trim()));
  expect(over, name + ': headings that do not fit').toEqual([]);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-' + label + '.png', fullPage: true });
}

/* Every page, reached the way a player does (or the shortest seeded path). */
const PAGES = [
  ['login', async (page) => {
    const errors = watch(page);
    await page.goto(URL);
    await page.evaluate(() => window.MosjesSave.reset());
    await page.goto(URL + '#login');
    await page.reload();
    await expect.poll(() => route(page)).toBe('login');
    return errors;
  }],
  ['dashboard', async (page) => {
    const errors = await seededShell(page, { coins: 750, collection: { [GANDOE]: 2 }, slabs: SLABS, slabVault: { featured: 'c10', cert: 3 } });
    await page.goto(URL + '#dashboard');
    await expect.poll(() => route(page)).toBe('dashboard');
    return errors;
  }],
  ['collection', async (page) => {
    const errors = await seededShell(page, { coins: 750, collection: { [GANDOE]: 2, 'kannetje-melk': 3 }, slabs: SLABS, slabVault: { featured: 'c10', cert: 3 } });
    await page.goto(URL + '#collection');
    await expect.poll(() => route(page)).toBe('collection');
    return errors;
  }],
  ['store', async (page) => {
    const errors = await seededShell(page, { coins: 750 });
    await page.goto(URL + '#store');
    await expect.poll(() => route(page)).toBe('store');
    return errors;
  }],
  ['packs-sealed', async (page) => {
    const errors = await seededShell(page, { coins: 0, packs: { 'obby-crew': 1 } });
    await page.goto(URL + '#packs');
    await expect.poll(() => route(page)).toBe('packs');
    await expect(page.locator('#screen [data-do=rip]')).toBeVisible();
    return errors;
  }],
  ['packs-haul', async (page) => {
    const errors = await seededShell(page, { coins: 0, packs: { 'obby-crew': 1 } });
    await page.goto(URL + '#packs');
    await expect.poll(() => route(page)).toBe('packs');
    await page.locator('#screen [data-do=rip]').click();
    await page.locator('#screen [data-do=all]').click();
    await expect(page.locator('#screen')).toHaveAttribute('data-step', 'summary');
    return errors;
  }],
  ['vault', async (page) => {
    const errors = await seededShell(page, { coins: 750, slabs: SLABS, slabVault: { featured: 'c10', cert: 3 } });
    await page.goto(URL + '#slabs');
    await expect.poll(() => route(page)).toBe('slabs');
    await expect(page.locator('#screen .slab-tile')).toHaveCount(3);
    return errors;
  }],
  ['slab-detail', async (page) => {
    const errors = await seededShell(page, { coins: 750, slabs: SLABS, slabVault: { featured: 'c10', cert: 3 } });
    await page.goto(URL + '#slabs');
    await expect.poll(() => route(page)).toBe('slabs');
    await page.evaluate(() => window.MosjesSlabs.open('c10'));
    await expect(page.locator('#screen .mslab.cf10')).toHaveCount(1);
    return errors;
  }],
  ['slab-pick', async (page) => {
    const errors = await seededShell(page, { coins: 1000, collection: { [GANDOE]: 1 }, copies: { [GANDOE]: [{ finish: 'holo', scores: report(10, 10, 10, 10) }] } });
    await page.goto(URL + '#slabs-grade');
    await expect.poll(() => route(page)).toBe('slabs-grade');
    await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
    await expect(page.locator('#screen [data-do=seal]')).toBeEnabled();
    return errors;
  }],
  ['slab-result-10', async (page) => {
    const errors = await seededShell(page, { coins: 1000, collection: { [GANDOE]: 1 }, copies: { [GANDOE]: [{ finish: 'holo', scores: report(10, 10, 10, 10) }] } });
    await page.goto(URL + '#slabs-grade');
    await expect.poll(() => route(page)).toBe('slabs-grade');
    await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
    await page.evaluate(() => window.__bench.anim('off'));
    await page.locator('#screen [data-do=seal]').click();
    await expect(page.locator('#screen .gbars.final')).toHaveCount(1);
    await expect(page.locator('#screen [data-do=view]')).toBeVisible();
    return errors;
  }],
  // The same 10 with Animations Normal, moment skipped: the 400-560 px burst spins behind the slab (76-06 fix: no sideways scroll).
  ['slab-result-10-spin', async (page) => {
    const errors = await seededShell(page, { coins: 1000, collection: { [GANDOE]: 1 }, copies: { [GANDOE]: [{ finish: 'confetti', scores: report(10, 10, 10, 10) }] } });
    await page.goto(URL + '#slabs-grade');
    await expect.poll(() => route(page)).toBe('slabs-grade');
    await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
    await page.evaluate(() => window.__bench.anim('normal'));
    await page.locator('#screen [data-do=seal]').click();
    await page.evaluate(() => window.MomentFx.skip());
    await expect(page.locator('#screen .reveal-stage.ten .burst')).toHaveCount(1);
    await page.evaluate(() => { const b = document.querySelector('#screen .reveal-stage.ten .burst'); b.style.animation = 'none'; b.style.transform = 'rotate(45deg)'; });
    return errors;
  }],
  ['battle', async (page) => {
    const errors = watch(page);
    await openBattle(page, { seed: 'pages-1', anim: 'off', hold: false });
    await expect(page.locator('#app .bar').first()).toBeVisible();
    const q = page.locator('#layer [data-do=pick]').first();
    if (await q.count()) await q.click(); // choose your Active
    await page.evaluate(() => { window.UI.clearPopups(); window.UI.render(); });
    return errors;
  }]
];

for (const [label, viewport] of [['395', { width: 395, height: 800 }], ['1280', { width: 1280, height: 800 }]]) {
  test.describe('Pages at ' + label + ' px', () => {
    test.use(label === '1280' ? { viewport, isMobile: false, hasTouch: false } : { viewport });
    for (const [name, reach] of PAGES) {
      test(name + ' fits at ' + label + ' px with no errors', async ({ page }) => {
        const errors = await reach(page);
        await check(page, name, label);
        expect(errors).toEqual([]);
      });
    }
  });
}
