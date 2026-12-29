// Bench v2: the admin's Card index (Gandalf, 7 Dec 2026: every card with its #number, a simple list).
// Run: BENCH_PORT=5577 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-index
// Who sees it online (the admin list): cloud/cloud.spec.js.
import { test, expect } from '@playwright/test';
import { openAdmin } from './helpers-me-menu.js';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 412, height: 915 }, true], ['desktop', { width: 1920, height: 1080 }, false]];

async function lobby(page, godmode) {
  await page.goto(URL + (godmode ? '&godmode' : ''));
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = '#dashboard';
  });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the Lobby link opens every card by number, and search narrows the list', async ({ page }, info) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await lobby(page, true);
      await page.screenshot({ path: info.outputPath('lobby.png') });
      await openAdmin(page, 'Card index');
      await expect(page).toHaveURL(/#card-index$/);

      const cards = await page.evaluate(() => window.MOSJES_DECK.cards.slice().sort((a, b) => a.number - b.number).map((c) => c.no || String(c.number).padStart(3, '0')));   // Alt Arts: A01 and up, at the end
      const rows = page.locator('.ci-list tbody tr');
      await expect(rows).toHaveCount(cards.length);
      expect(await rows.locator('.ci-no').allTextContents()).toEqual(cards.map((n) => '#' + n));
      await expect(rows.first()).toContainText('The Protector');   // card #001 since 7 Dec
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      // The real art of every card that has one (whole, lazy); "No art" stays for the rest
      const art = await page.evaluate(() => window.MOSJES_DECK.cards.filter((c) => c.art).length);
      const thumbs = rows.locator('.ci-thumb img');
      await expect(thumbs).toHaveCount(art);
      await expect(page.locator('.ci-list td.ci-art.none')).toHaveText(Array(cards.length - art).fill('No art'));
      await expect(page.locator('.ci-bar')).toContainText((cards.length - art) + ' without art');
      await expect.poll(() => thumbs.first().evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
      await expect.poll(() => thumbs.evaluateAll((l) => l.every((i) => i.getBoundingClientRect().top > innerHeight || i.naturalWidth > 0))).toBe(true);
      await thumbs.evaluateAll((l) => Promise.all(l.filter((i) => i.naturalWidth).map((i) => i.decode())));   // drawn, not only fetched
      await page.screenshot({ path: info.outputPath('index.png') });
      expect((await thumbs.first().boundingBox()).width).toBeGreaterThanOrEqual(64);
      const crop = await thumbs.first().evaluate((i) => i.clientWidth / i.clientHeight - i.naturalWidth / i.naturalHeight);
      expect(Math.abs(crop)).toBeLessThan(0.02);   // the whole picture
      expect(await thumbs.last().evaluate((i) => i.loading)).toBe('lazy');
      expect(await thumbs.last().evaluate((i) => i.complete)).toBe(false);   // far down: not fetched yet
      const broken = await thumbs.evaluateAll(async (imgs) => {
        const bad = [];
        for (const i of imgs) if (!(await fetch(i.src, { method: 'HEAD' })).ok) bad.push(i.getAttribute('src'));
        return bad;
      });
      expect(broken).toEqual([]);
      expect(await thumbs.first().getAttribute('src')).toMatch(/^img\/card-thumbs\/.+\.webp$/);   // the small file, not the full art

      // A tap opens the card in the game's own zoom
      await thumbs.first().click();
      await expect(page.locator('.czoom .mc')).toContainText('The Protector');
      await expect.poll(() => page.locator('.czoom .mc .art img').evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
      await page.screenshot({ path: info.outputPath('zoom.png') });
      await page.locator('.czoom-x').click();
      await expect(page.locator('.czoom')).toHaveCount(0);

      // Basic Energy shows its scene; searching on art
      await page.fill('.ci-search', 'physical energy');
      await expect.poll(() => page.locator('.ci-list tbody tr:visible .ci-thumb img').first().evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
      await page.screenshot({ path: info.outputPath('energy.png') });
      await page.fill('.ci-search', 'no art');
      await expect(page.locator('.ci-list tbody tr:visible')).toHaveCount(cards.length - art);
      await page.screenshot({ path: info.outputPath('no-art.png') });
      await page.fill('.ci-search', 'has art');
      await expect(page.locator('.ci-list tbody tr:visible')).toHaveCount(art);

      await page.fill('.ci-search', 'iron tuk');
      await expect(page.locator('.ci-list tbody tr:visible')).toHaveCount(1);
      await expect(page.locator('.ci-list tbody tr:visible')).toContainText('#012');   // Michelle, Iron Tuk since the sets plan (9 Dec)
      await page.fill('.ci-search', 'zzzz');
      await expect(page.locator('.ci-empty')).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}

test('every small picture is made from the art as it is now', () => {
  // Fails after new or changed art: run node prototypes/bench-v2/tools/make-card-thumbs.cjs
  const read = (f) => readFileSync(f), made = JSON.parse(read('prototypes/bench-v2/img/card-thumbs/sources.json'));
  const deck = JSON.parse(read('prototypes/bench-v2/data/deck.json')), arts = deck.cards.concat(deck.alts).map((c) => c.art).filter(Boolean);
  expect(Object.values(made).map((m) => m.art).sort()).toEqual([...new Set(arts)].sort());
  const old = Object.values(made).filter((m) => createHash('sha1').update(read(m.art)).digest('hex') !== m.sha).map((m) => m.art);
  expect(old).toEqual([]);
});

test('art without a small picture shows the full art, and a lost file says so', async ({ page }) => {
  await page.route('**/card-thumbs/**', (r) => r.fulfill({ status: 404 }));
  await page.route('**/Draaitafels.jpeg', (r) => r.fulfill({ status: 404 }));
  await lobby(page, true);
  await page.evaluate(() => { location.hash = '#card-index'; });
  const rows = page.locator('.ci-list tbody tr');
  await expect(rows.nth(0).locator('img')).toHaveAttribute('src', /The Protector\.jpeg$/);
  await expect.poll(() => rows.nth(0).locator('img').evaluate((i) => i.naturalWidth)).toBeGreaterThan(0);
  await expect(rows.nth(2).locator('.ci-art')).toHaveText('Art not found');
});

test('without admin there is no link, and the address goes back to the Lobby', async ({ page }) => {
  await lobby(page, false);
  await page.locator('[data-me-menu]:visible').first().click();
  await expect(page.locator('#me-menu [data-me=settings]')).toBeVisible();
  await expect(page.locator('#me-menu [data-me=admin]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = '#card-index'; });
  await expect(page.locator('body')).toHaveAttribute('data-route', 'dashboard');
  await expect(page.locator('.ci-list')).toHaveCount(0);
});
