// Bench v2: "Needs changes" ticks in the admin's Card index, and "Copy to Claude" (Gandalf, 17 Dec 2026).
// Run: BENCH_PORT=5593 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs card-ticks
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local&godmode';
const SIZES = [['phone', { width: 412, height: 630 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
// The copied lines (format since the notes, 20 Dec: js/app/card-notes.js), by card number
const TEXT = (page) => page.evaluate(() => {
  const l = ['michelle-iron-tuk', 'jeffrey-strongman'].map((id) => MOSJES_DECK.cards.find((c) => c.id === id)).concat(MOSJES_DECK.cards.find((c) => c.number === 1))
    .sort((a, b) => a.number - b.number).map((c) => '#' + String(c.number).padStart(3, '0') + ' ' + c.name + (c.epithet ? ' · ' + c.epithet : '') + ' (id ' + c.id + '): ');
  return 'MOSJES cards that need changes (3):\n\n' + l.join('\n');
});

async function index(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf');
    window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
    location.hash = '#card-index';
  });
  await expect(page.locator('.ci-list tbody tr').first()).toBeVisible();
}
const tick = (page, id) => page.locator('.ci-tick[data-tick="' + id + '"]');

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('tick, search, reload, copy, clear', async ({ page, context }, info) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await index(page);
      const copy = page.locator('.ci-copy'), clear = page.locator('.ci-clear'), on = page.locator('.ci-tick[aria-pressed=true]');
      const n = await page.evaluate(() => window.MOSJES_DECK.cards.length);
      await expect(page.locator('.ci-tick')).toHaveCount(n);
      await expect(copy).toHaveText('Copy notes (0)');
      await expect(copy).toBeDisabled();
      await expect(clear).toBeDisabled();

      // Every tick is a 44px target, fits on the screen and lies over nothing else of its card
      const bad = await page.locator('.ci-list tbody tr').evaluateAll((rows) => rows.filter((tr) => {
        const t = tr.querySelector('.ci-tick').getBoundingClientRect();
        const hit = [...tr.querySelectorAll('td:not(.ci-check)')].some((td) => {
          const g = document.createRange(); g.selectNodeContents(td);
          return [...g.getClientRects()].some((r) => r.width && r.left < t.right - 1 && r.right > t.left + 1 && r.top < t.bottom - 1 && r.bottom > t.top + 1);
        });
        return hit || t.height < 44 || t.width < 44 || t.right > innerWidth;
      }).length);
      expect(bad).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

      // Ticked out of order; a tick never opens the card, and a second one takes it off
      const first = await page.evaluate(() => window.MOSJES_DECK.cards.find((c) => c.number === 1).id);
      await tick(page, 'jeffrey-strongman').click();
      await tick(page, first).click();
      await tick(page, 'alyssa-bulldozer').click();
      await tick(page, 'alyssa-bulldozer').click();
      await expect(page.locator('.czoom')).toHaveCount(0);
      await expect(page).toHaveURL(/#card-index$/);
      await expect(on).toHaveCount(2);

      // In a search: the tick stays, and the count holds the hidden ones too
      await page.fill('.ci-search', 'iron tuk');
      await tick(page, 'michelle-iron-tuk').click();
      await expect(copy).toHaveText('Copy notes (3)');
      await page.fill('.ci-search', '');
      await expect(on).toHaveCount(3);

      await page.reload();
      await expect(on).toHaveCount(3);
      expect(await page.evaluate(() => JSON.stringify(window.MosjesSave.me()))).not.toContain('cardTicks');
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: info.outputPath('ticks.png') });

      await copy.scrollIntoViewIfNeeded();
      await copy.click();
      await expect(page.locator('#toast')).toContainText('Copied');
      expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(await TEXT(page));
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await page.screenshot({ path: info.outputPath('end.png') });

      // The browser refuses every way to copy: the text is shown, to copy by hand
      await page.evaluate(() => {
        navigator.clipboard.writeText = () => Promise.reject(new Error('no'));
        document.execCommand = () => false;
      });
      await copy.click();
      await expect(page.locator('#layer textarea')).toHaveValue(await TEXT(page));
      await page.screenshot({ path: info.outputPath('by-hand.png') });
      await page.locator('#layer [data-do=close]').click();

      // Light look
      await page.evaluate(() => { localStorage.setItem('mosjes.bench.theme', 'light'); });
      await page.reload();
      await expect(on).toHaveCount(3);
      await page.screenshot({ path: info.outputPath('light.png') });

      // Clear asks first
      await clear.click();
      await page.locator('.mk-confirm [data-c=no]').click();
      await expect(on).toHaveCount(3);
      await clear.click();
      await page.screenshot({ path: info.outputPath('clear.png') });
      await page.locator('.mk-confirm [data-c=yes]').click();
      await expect(on).toHaveCount(0);
      await expect(copy).toBeDisabled();
      await page.reload();
      await expect(copy).toHaveText('Copy notes (0)');
      await expect(on).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
