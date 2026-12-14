// Bench v2 end to end: one new player goes through every screen by tapping, at phone and desktop size.
// Login → Dashboard → Collection → Vs bot (a whole game, coins) → Store (buy a pack) → Pack opening → Slab a card → Slab Vault.
// SHOT_DIR=<folder> saves one screenshot per screen: <nn>-<screen>-<phone|desktop>.png.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;
const route = (page) => page.evaluate(() => window.Shell.current());
const me = (page) => page.evaluate(() => window.MosjesSave.me());

/* Play the running game to the end: our side makes the bot's choices, through the real UI.dispatch. */
function finish(page) {
  return page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    for (let i = 0; i < 4000 && UI.st.g.phase !== 'over'; i++) {
      UI.closeSheet();
      const s = UI.st.g, a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    UI.clearPopups(); UI.closeSheet(); UI.tick();
    return UI.st.g.winner;
  });
}

for (const size of ['phone', 'desktop']) {
  test.describe(size, () => {
    if (size === 'desktop') test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
    else test.use({ viewport: { width: 412, height: 915 } }); // Pixel 8 Pro

    test('a new player goes through every screen: login, dashboard, collection, vs bot, store, pack, slab', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      let n = 0;
      const shot = async (name) => { n++; if (SHOTS) { await page.waitForTimeout(300); await page.screenshot({ path: SHOTS + '/' + String(n).padStart(2, '0') + '-' + name + '-' + size + '.png' }); } };
      const noSideScroll = async () => {
        const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
        expect(sw).toBeLessThanOrEqual(cw);
      };

      // 1. Login: a new device, a new player.
      await page.goto(URL);
      await page.evaluate(() => window.MosjesSave.reset());
      await page.goto(URL + '#login');
      await page.reload();
      await expect.poll(() => route(page)).toBe('login');
      await page.locator('#screen #name').fill('Gandalf');
      await shot('login');
      await page.locator('#screen .newplayer [type=submit]').click();

      // 2. Pick a starter deck (2 Dec): one of two, for good. Its 30 cards go into the collection.
      await expect.poll(() => route(page)).toBe('starter');
      await expect(page.locator('#screen .st-deck .mc')).toHaveCount(6);
      await noSideScroll();
      await shot('starter');
      await page.locator('#screen [data-do=pick][data-deck=gamekamer]').click();
      await shot('starter-sure');
      await page.locator('#screen [data-do=yes]').click();

      // 3. Dashboard: 500 start coins, and the starter deck is counted straight away.
      await expect.poll(() => route(page)).toBe('dashboard');
      expect((await me(page)).coins).toBe(500);
      const [total, mine] = await page.evaluate(() => [window.MOSJES_DECK.cards.length, Object.keys(window.MOSJES_DECK.decks.find((d) => d.id === 'gamekamer').cards).length]);
      if (size !== 'desktop') await expect(page.locator('#screen [data-k=collection]')).toHaveText(mine + ' / ' + total + ' cards');   // the wide Lobby (7 Dec) has no tiles
      await expect(page.locator('#screen')).toContainText('Gamekamer');
      await noSideScroll();
      await shot('dashboard');

      // 3. Collection: the starter deck is yours.
      await page.locator('#screen [data-tile=collection], #screen .dnav a[href="#collection"]').first().click();   // the wide Lobby (7 Dec) has no tiles: the menu
      await expect.poll(() => route(page)).toBe('collection');
      const owned = Object.values((await me(page)).collection).reduce((a, b) => a + b, 0);
      expect(owned).toBeGreaterThan(0);
      await noSideScroll();
      await shot('collection');
      await page.locator(size === 'desktop' ? '.dash-top .dnav-i[href="#dashboard"]' : '#screen .app-back').click();
      await expect.poll(() => route(page)).toBe('dashboard');

      // 4. Vs bot: a whole game, then coins on the end screen.
      await page.locator('#screen [data-do=bot]').click();
      await expect.poll(() => route(page)).toBe('game');
      await expect(page.locator('#app .bar').first()).toBeVisible();
      // You play your own deck (deck-builder, 2 Dec): at first it is your starter deck, Gamekamer.
      expect(await page.evaluate(() => window.UI.st.g.players[0].deckId)).toBe('my-deck');
      expect(await page.evaluate(() => window.UI.st.decksUsed[0].cards)).toEqual(await page.evaluate(() => window.MOSJES_DECK.decks.find((d) => d.id === 'gamekamer').cards));
      const q = page.locator('#layer [data-do=pick]').first();
      if (await q.count()) await q.click(); // choose your Active
      await page.evaluate(() => { window.UI.clearPopups(); window.UI.render(); });
      await shot('game');
      const winner = await finish(page);
      const end = page.locator('#layer .panel.end');
      await expect(end).toBeVisible();
      const coins = winner === 0 ? 700 : 500;   // a win pays 200, a loss nothing (js/app/game-rewards.js, 7 Dec)
      await expect(end.locator('.reward')).toContainText(coins + ' coins now');
      await shot('game-end');
      await end.locator('[data-do=home]').click();
      await expect.poll(() => route(page)).toBe('dashboard');
      expect(await me(page)).toMatchObject({ coins, stats: { games: 1 } });

      // 5. Store: buy one booster (100 coins).
      await page.locator('#screen .dshop-go, #screen .dnav a[href="#store"]').first().click();   // the wide Lobby (7 Dec) has no Shop panel: the menu
      await expect.poll(() => route(page)).toBe('store');
      await noSideScroll();
      await shot('store');
      await page.locator('#screen [data-pack=obby-crew] [data-do=buy]').click();
      await page.locator('.buy-pop [data-c=yes]').click();

      // 6. Pack opening: rip it, show every card, the haul.
      await expect.poll(() => route(page)).toBe('packs');
      expect((await me(page)).coins).toBe(coins - 100);
      await shot('pack-sealed');
      await page.locator('#screen [data-do=rip]').click();
      await page.locator('#screen [data-do=all]').click();
      await expect(page.locator('#screen')).toHaveAttribute('data-step', 'summary');
      expect(Object.values((await me(page)).collection).reduce((a, b) => a + b, 0)).toBe(owned + 5);
      await noSideScroll();
      await shot('pack-haul');

      // 7. Slab a card (a Common: 200 coins; the fee goes by rarity x finish), then the vault.
      await page.goto(URL + '#slabs');
      await expect.poll(() => route(page)).toBe('slabs');
      await page.locator('#screen [data-do=grade]').click();
      await expect.poll(() => route(page)).toBe('slabs-grade');
      const common = await page.evaluate(() => Object.keys(MosjesSave.me().collection).find((id) => MOSJES_PACKS.rarity[id] === 'common' && MosjesSave.me().collection[id] > 0));
      await page.locator('#screen [data-pick="' + common + '"]').click();
      await expect(page.locator('#screen [data-do=seal]')).toBeEnabled();
      await noSideScroll();
      await shot('slab-pick');
      await page.locator('#screen [data-do=seal]').click(); await page.evaluate(() => window.MosjesSlabs.rush()); await page.locator('#screen [data-reveal]').first().click();   // grading takes a day: bring it back, reveal
      await expect(page.locator('#screen .reveal-text h2')).not.toHaveText('Grading…', { timeout: 6000 });
      await shot('slab-result');
      await page.locator('#screen [data-do=view]').click();
      await expect.poll(() => route(page)).toBe('slabs');
      await expect(page.locator('#screen .slab-tile')).toHaveCount(1);
      { const after = await me(page); expect(after.coins).toBe(coins - 100 - await page.evaluate((sl) => MosjesSlabs.fee(sl.cardId, sl.finish), after.slabs[0])); }
      await shot('slab-vault');

      // Back on the dashboard everything adds up after a reload.
      await page.goto(URL + '#dashboard');
      await page.reload();
      await expect.poll(() => route(page)).toBe('dashboard');
      await shot('dashboard-after');
      expect(errors).toEqual([]);
    });
  });
}
