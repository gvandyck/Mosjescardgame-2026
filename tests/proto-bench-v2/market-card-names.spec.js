// Bench v2: a card's Market page never cuts a name with "…" on a phone (Gandalf, 8 Dec).
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market-card-names
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

// Every visible element that is cutting its own text with "…" right now.
const cut = () => [...document.querySelectorAll('#screen *')]
  .filter((n) => getComputedStyle(n).textOverflow === 'ellipsis' && n.clientWidth && n.scrollWidth > n.clientWidth)
  .map((n) => (n.className || n.tagName) + ': ' + n.textContent.trim());

for (const width of [320, 390]) {
  test(`every card's Market page shows its names in full at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(URL);
    await page.evaluate(() => { const S = window.MosjesSave; S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
    await page.goto(URL + '#market');
    await page.reload();
    await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('market');
    const ids = await page.evaluate(() => window.MOSJES_DECK.cards.map((c) => c.id));
    const found = [];
    for (const id of ids) {
      await page.evaluate((x) => window.MosjesMarketScreens.open(x), id);
      await page.locator('.mk-card-page .mk-card-big').waitFor();
      // A slab label only shows when one is for sale: hang a 10 of this card on the page as well.
      await page.evaluate((x) => {
        const li = document.createElement('div');
        li.className = 'glass mk-offer';
        li.innerHTML = window.MosjesSlabs.slab(window.MosjesMarketUI.asSlab({ cardId: x, grade: 10, finish: 'normal' }), { width: 'var(--offer-w)' });
        document.querySelector('.mk-card-side').appendChild(li);
      }, id);
      const r = await page.evaluate(cut);
      if (r.length) found.push(id + ' → ' + r.join(' | '));
      await page.evaluate(() => window.Shell.go('market'));
      await page.locator('.mk-board').waitFor();
    }
    expect(found).toEqual([]);
  });
}
