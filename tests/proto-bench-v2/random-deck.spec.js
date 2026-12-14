// Bench v2: "Play with a random deck", Home's way out when your deck can't be played (Gandalf, 2 Dec; the start screen's
// Deck choice went on 14 Dec). Both sides get their own random deck.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs random-deck
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

test('Home: "Play with a random deck" gives you and the bot each a random deck', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); window.MosjesSave.changeMe((p) => { p.deck = []; }); });
  await page.goto(URL + '#dashboard');
  await page.reload();
  await page.locator('#screen [data-do=bot]').click();
  await page.locator('#screen .deck-note [data-do=bot-random]').click();
  await page.waitForFunction(() => window.__bench.st.g);
  const g = await page.evaluate(() => {
    const s = window.__bench.st.g;
    return { decks: s.players.map((p) => p.deckId), sizes: s.players.map((p) => p.deck.length + p.hand.length), log: s.log.map((l) => l.text || l) };
  });
  expect(g.decks).toEqual(['random', 'random']);
  expect(g.sizes).toEqual([30, 30]);
  expect(g.log.filter((t) => / plays a random deck: /.test(t))).toHaveLength(2);
});
