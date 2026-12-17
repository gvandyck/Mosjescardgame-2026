// Bench v2 screen 4: the game linked into the app shell. Player name in the game, #game/bot · #game/watch · #game/pvp,
// coins + wins/losses in the save, "Leave this game?" on Back, Bot vs Bot speeds. Phone and desktop.
// Start coins are 500 (save.js DEFAULTS, Gandalf 29 Nov), so a win shows 700 and a loss leaves it there.
// Run: BENCH_PORT=5523 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs game-link
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;

async function login(page, name) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((n) => { window.MosjesSave.reset(); window.MosjesSave.create(n); window.MosjesCollection.giveStarter('sterke-jongens'); }, name);
  await page.goto(URL + '#dashboard');
  await page.reload();
  return errors;
}
const route = (page) => page.evaluate(() => window.Shell.current());
const me = (page) => page.evaluate(() => window.MosjesSave.me());

/* Seeds where the bot playing both sides ends with player 0 winning, and with player 1 winning (pure engine). */
function findSeeds(page) {
  return page.evaluate(() => {
    const E = window.__bench.E, B = window.MosjesBot, out = {};
    const sim = (seed) => {
      let g = E.newGame({ seed, names: ['a', 'b'], decks: window.UI.decks('bot'), turnLimit: 0 });
      for (let i = 0; i < 4000 && g.phase !== 'over'; i++) {
        const a = B.next(g, E.actor(g)) || { type: 'endTurn' };
        try { g = E.apply(g, a); } catch (e) { g = E.apply(g, { type: 'endTurn' }); }
      }
      return g.winner;
    };
    for (let i = 1; i < 60 && (out.win === undefined || out.loss === undefined); i++) {
      const w = sim('link-' + i);
      if (w === 0 && out.win === undefined) out.win = 'link-' + i;
      if (w === 1 && out.loss === undefined) out.loss = 'link-' + i;
    }
    return out;
  });
}
/* Play the running game to the end at once: our side by the bot's choices, through the real UI.dispatch. */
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

test('Phone: #game/bot starts at once with your name; a win and a loss add coins and stats; Back to the dashboard', async ({ page }) => {
  const errors = await login(page, 'Gandalf');
  await page.goto(URL + '#game/bot');
  await expect.poll(() => route(page)).toBe('game');
  expect(await page.evaluate(() => location.hash)).toBe('#game');
  await expect(page.locator('#app .bar.top')).toContainText('Bot');
  const names = await page.evaluate(() => window.__bench.st.g.players.map((p) => p.name));
  expect(names).toEqual(['Gandalf', 'Bot']);
  expect(await page.evaluate(() => window.__bench.st.mode)).toBe('bot');

  const seeds = await findSeeds(page);
  expect(seeds.win).toBeTruthy();
  expect(seeds.loss).toBeTruthy();

  await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.stats.auto = { wins: 5, losses: 2, draws: 0 }; }));
  await page.evaluate((seed) => window.__bench.start(seed, 'bot'), seeds.win);
  expect(await finish(page)).toBe(0);
  const end = page.locator('#layer .panel.end');
  await expect(end).toContainText('You win!');
  await expect(end.locator('.reward')).toContainText('6 wins, 2 losses');   // the same total as Home: Auto battles count (15 Dec)
  await expect(end.locator('.reward')).toContainText('+200 coins');
  expect(await me(page)).toMatchObject({ coins: 700, stats: { games: 1, wins: 1, losses: 0 } });
  if (SHOTS) await page.screenshot({ path: SHOTS + '/end-phone.png' });
  for (const b of await end.locator('.btn').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

  // Play again still works (same mode), then a loss
  await end.locator('[data-do=again]').click();
  await expect(page.locator('#layer .panel.end')).toHaveCount(0);
  expect(await page.evaluate(() => window.__bench.st.g.phase)).not.toBe('over');
  await page.evaluate((seed) => window.__bench.start(seed, 'bot'), seeds.loss);
  expect(await finish(page)).toBe(1);
  await expect(end).toContainText('The bot wins');
  await expect(end.locator('.reward')).toContainText('No coins');
  await expect(end.locator('.reward')).toContainText('700 coins now');
  expect(await me(page)).toMatchObject({ coins: 700, stats: { games: 2, wins: 1, losses: 1 } });
  await end.locator('[data-do=home]').click();
  await expect.poll(() => route(page)).toBe('dashboard');
  await expect(page.locator('#app')).toBeHidden();
  await page.reload();
  expect(await me(page)).toMatchObject({ coins: 700, stats: { games: 2, wins: 1, losses: 1 } });
  expect(errors).toEqual([]);
});

test('Phone: Back during a game asks first; Stay keeps it, Leave goes home and nothing counts', async ({ page }) => {
  const errors = await login(page, 'Gandalf');
  await page.goto(URL + '#game/bot');
  await expect(page.locator('#app .bar.top')).toBeVisible();
  const seed = await page.evaluate(() => window.__bench.st.g.seed);

  await page.goBack();
  const ask = page.locator('#layer .panel.leave');
  await expect(ask).toContainText('Leave this game?');
  await expect(ask).toContainText('won’t count');
  expect(await route(page)).toBe('game');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/leave-phone.png' });
  await ask.locator('[data-do=stay]').click();
  await expect(ask).toHaveCount(0);
  expect(await page.evaluate(() => window.__bench.st.g && window.__bench.st.g.seed)).toBe(seed);

  await page.goBack(); // asks again after Stay
  await expect(ask).toBeVisible();
  await ask.locator('[data-do=leave]').click();
  await expect.poll(() => route(page)).toBe('dashboard');
  expect(await page.evaluate(() => window.__bench.st.g)).toBeNull();
  expect(await me(page)).toMatchObject({ coins: 500, stats: { games: 0, wins: 0, losses: 0 } });

  // After the end screen Back doesn't ask: it just goes home
  await page.goto(URL + '#game/bot');
  await expect(page.locator('#app .bar.top')).toBeVisible();
  await finish(page);
  await expect(page.locator('#layer .panel.end')).toBeVisible();
  await page.goBack();
  await expect.poll(() => route(page)).toBe('dashboard');
  expect(errors).toEqual([]);
});

test('Phone: #game/watch is Bot vs Bot: look only, 4 speeds, never counts', async ({ page }) => {
  const errors = await login(page, 'Gandalf');
  await page.goto(URL + '#game/watch');
  await expect(page.locator('#app .bar.top')).toBeVisible();
  const names = await page.evaluate(() => window.__bench.st.g.players.map((p) => p.name));
  expect(names).toEqual(['Bot 1', 'Bot 2']);
  await expect(page.locator('#app [data-do=endTurn]')).toBeDisabled();
  await expect(page.locator('#app [data-do=attack]')).toHaveCount(0);

  await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); window.UI.render(); });
  await page.locator('#app [data-do=menu]').click();
  const speeds = page.locator('#layer [data-do=speed]');
  await expect(speeds).toHaveText(['Very slow', 'Slow', 'Regular', 'Fast']);
  await page.locator('#layer [data-do=speed][data-v=fast]').click();
  expect(await page.evaluate(() => window.__bench.st.speed)).toBe('fast');
  await page.locator('#layer [data-do=close]').click();
  // The bots play on by themselves
  const t0 = await page.evaluate(() => window.__bench.st.actions.length);
  await expect.poll(() => page.evaluate(() => window.__bench.st.actions.length), { timeout: 20000 }).toBeGreaterThan(t0 + 2);
  await page.evaluate(() => window.UI.clearPopups());
  if (SHOTS) await page.screenshot({ path: SHOTS + '/watch-phone.png' });

  await finish(page);
  await expect(page.locator('#layer .panel.end .reward')).toContainText('don’t count');
  expect(await me(page)).toMatchObject({ coins: 500, stats: { games: 0, wins: 0, losses: 0 } });
  expect(errors).toEqual([]);
});

test('Phone: there is no start screen: #game goes Home, #game/pvp to the friend screen; the game menu has How to play and New game', async ({ page }) => {
  const errors = await login(page, 'Gandalf');
  await page.goto(URL + '#game');
  await expect.poll(() => route(page)).toBe('dashboard');
  await expect(page.locator('#layer .panel')).toHaveCount(0);
  await page.goto(URL + '#game/pvp');
  await expect.poll(() => route(page)).toBe('play');
  await page.locator('#screen .app-back').click();
  await expect.poll(() => route(page)).toBe('dashboard');

  await page.locator('#screen [data-do=bot]').click();
  await expect(page.locator('#app .bar.top')).toBeVisible();
  const seed = await page.evaluate(() => window.__bench.st.g.seed);
  await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); window.UI.render(); });
  await page.locator('#app [data-do=menu]').click();
  await page.locator('#layer summary', { hasText: 'More' }).click();
  await page.locator('#layer [data-do=rules]').click();
  await expect(page.locator('#layer .rules li')).toHaveCount(5);
  await page.locator('#layer [data-do=close]').click();
  await page.locator('#app [data-do=menu]').click();
  await page.locator('#layer summary', { hasText: 'More' }).click();
  await page.locator('#layer [data-do=newGame]').click();
  expect(await page.evaluate(() => [window.__bench.st.mode, !!window.__bench.st.g])).toEqual(['bot', true]);
  expect(await page.evaluate(() => window.__bench.st.g.seed)).not.toBe(seed);
  expect(await route(page)).toBe('game');
  expect(errors).toEqual([]);
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false });
  test('#game/bot fits without scrolling, shows your name, end screen goes back to the dashboard', async ({ page }) => {
    const errors = await login(page, 'Gandalf');
    await page.goto(URL + '#game/bot');
    await expect(page.locator('#app .bar.top')).toBeVisible();
    expect(await page.evaluate(() => window.__bench.st.g.players.map((p) => p.name))).toEqual(['Gandalf', 'Bot']);
    await page.evaluate(() => window.UI.clearPopups());
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(size).toEqual([1920, 1080]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/game-desktop.png' });
    await finish(page);
    await expect(page.locator('#layer .panel.end .reward')).toContainText('coins');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/end-desktop.png' });
    await page.locator('#layer [data-do=home]').click();
    await expect.poll(() => route(page)).toBe('dashboard');
    expect((await me(page)).stats.games).toBe(1);
    expect(errors).toEqual([]);
  });
});
