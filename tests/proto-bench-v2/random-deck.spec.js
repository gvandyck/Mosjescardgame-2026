// Bench v2: "Deck: Random deck" on the game's start screen (Gandalf, 2 Dec). Both sides get their own random deck.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs random-deck
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

test('Start screen: Deck "Random deck" gives you and the bot each a random deck', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.__bench.st.decks = null; window.UI.st.mode = 'bot'; window.UI.showStart(); });
  const sheet = page.locator('#layer');
  await expect(sheet.locator('[data-do=deck][data-v=mine]')).toHaveAttribute('aria-pressed', 'true');
  await sheet.locator('[data-do=deck][data-v=random]').click();
  await expect(sheet.locator('[data-do=deck][data-v=random]')).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet).toContainText('also ones you don’t have');
  await sheet.locator('#seed').fill('random-ui-1');
  await sheet.locator('[data-do=start]').click();
  const g = await page.evaluate(() => {
    const s = window.__bench.st.g;
    return { decks: s.players.map((p) => p.deckId), sizes: s.players.map((p) => p.deck.length + p.hand.length), log: s.log.map((l) => l.text || l) };
  });
  expect(g.decks).toEqual(['random', 'random']);
  expect(g.sizes).toEqual([30, 30]);
  expect(g.log.filter((t) => / plays a random deck: /.test(t))).toHaveLength(2);
});
