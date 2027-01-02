// Bench v2: a trophy's pop-up says exactly what you still need for its next tier: which cards, in which foil, and how many
// more (Gandalf, 1 Jan 2027: "tell a player what cards they need in what foil"). Only in the pop-up, only on your own.
// Run: BENCH_PORT=5572 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trophy-needs
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const WEST = ['martin-precision-driver', 'martin-senor-west', 'parkour-west', 'fps-west'];

async function seed(page, trophies, more) {
  await page.goto(URL);
  await page.evaluate(([trophies, more]) => {
    const S = window.MosjesSave; S.reset(); S.create('Gandalf');
    const ids = window.MOSJES_DECK.cards.map((c) => c.id);
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000 }, more);
      if (more.holos) { p.copies = {}; ids.slice(0, more.holos).forEach((id) => { p.copies[id] = [{ finish: 'holo' }]; }); delete p.holos; }
      p.flex = { trophies };
      p.stats = Object.assign({}, p.stats, more.stats);
    });
  }, [trophies, more || {}]);
  await page.goto(URL + '#profile');
}
const ten = (cardId, finish, grade) => ({ id: cardId + finish, cardId, finish, grade: grade || 10 });

for (const [name, viewport, mobile] of [['desktop', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));
    const next = (page) => page.locator('.sc-sheet .sc-next');
    const open = (page, id) => page.locator('#screen .cab [data-tr=' + id + ']').click();
    async function done(page, n) {
      const s = page.locator('.sc-sheet section');
      expect(await s.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);   // only the card list may scroll
      expect(await page.locator('.sc-need, .sc-need > *').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length)).toBe(0);
      if (process.env.SHOT_DIR) { await page.waitForTimeout(300); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-' + n + '.png' }); }
    }

    test('Top Tier: the card and its foil', async ({ page }) => {
      await seed(page, { toptier: 1 });
      await open(page, 'toptier');
      await expect(next(page)).toContainText('Next: Zilver');
      await expect(next(page)).toContainText('You need The Protector as a Confetti or rarer.');
      await done(page, 'toptier');
    });

    test('a set: every Mosje, ticked or still needed', async ({ page }) => {
      await seed(page, { 'set-west': 2 }, { slabs: [ten(WEST[0], 'confetti'), ten(WEST[1], 'holo'), ten(WEST[2], 'wavey', 9), ten(WEST[3], 'wavey')] });
      await open(page, 'set-west');
      await expect(next(page)).toContainText('Next: Goud');
      await expect(next(page)).toContainText('2 of 4');
      await expect(next(page)).toContainText('Each as a grade 10 slab, Confetti or rarer:');
      await expect(next(page).locator('.sc-need')).toHaveText([/Señor West.*Needed/, /Parkour West.*Needed/, /The Precision Driver.*Got it/, /FPS West.*Got it/]);
      await done(page, 'set');
    });

    test('Collection: the cards you miss, in that foil', async ({ page }) => {
      await seed(page, { collection: 1 }, { holos: 140 });
      await open(page, 'collection');
      const all = await page.evaluate(() => window.MOSJES_DECK.cards.length);
      await expect(next(page)).toContainText('Still needed as a Holo:');
      await expect(next(page).locator('.sc-need')).toHaveCount(all - 140);
      await expect(next(page)).not.toContainText('Got it');
      await done(page, 'collection');
    });

    test('a number: how many more', async ({ page }) => {
      await seed(page, { wins: 1 }, { stats: { wins: 380 } });
      await open(page, 'wins');
      await expect(next(page)).toContainText('380 of 500 wins');
      await expect(next(page)).toContainText('120 more wins to go.');
      await done(page, 'wins');
    });

    test('the top tier reached: nothing left to ask', async ({ page }) => {
      await seed(page, { toptier: 3 });
      await open(page, 'toptier');
      await expect(page.locator('.sc-sheet .sc-tier')).toHaveCount(3);
      await expect(next(page)).toHaveCount(0);
    });
  });
}
