// Bench v2: a click on any trophy says in plain words what it is for and how each tier is earned, on your own Profile and on
// a friend's (Gandalf, 29 Dec 2026: "show what the trophy means/does when anyone click it, now its hard to know").
// Run: BENCH_PORT=5571 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs trophy-explained
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
/* id → what its pop-up must say. */
const SAYS = {
  packs: ['opening packs', '100 packs'],
  wins: ['against the bot', 'Auto battle', 'friends do not count', '50 wins'],
  graded: ['graded', '25 slabs'],
  collection: ['all 170 cards', 'Every card, any version', 'Every card as a Holo', 'Every card as a Confetti', 'Shiny versions'],
  toptier: ['The Protector, 1337 or Lichten Aan!', 'As a Holo', 'As a Confetti', 'As a Wavey', 'Shiny versions'],
  tycoon: ['selling to the shop', '100.000 coins'],
  'casino-won': ['ObbyCasino', 'won', '100.000 coins'],
  'casino-lost': ['ObbyCasino', 'lost', '100.000 coins'],
  'set-west': ['grade 10', 'Martin · The Precision Driver', 'Martin · Señor West', 'Parkour West', 'FPS West', 'Any version', 'Shiny versions'],
  'set-aad': ['grade 10', 'Aad · The Master Key']
};

async function seed(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, R = window.MosjesTrophyRules; S.reset();
    for (const name of ['Coert', 'Gandalf']) {
      S.create(name);
      S.changeMe((p) => {
        Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 't', at: 0 }, coins: 5000 });
        p.flex = { mos: 1, trophies: Object.fromEntries(R.ids().map((id, i) => [id, 1 + i % 3])), own: { 'mat-night-wave': 1 }, wear: { mat: 'mat-night-wave' } };
        p.stats = Object.assign({}, p.stats, { trophiesOn: R.ids() });
      });
    }
  });
  await page.goto(URL + '#profile');
}
const toFriend = async (page) => {
  await page.evaluate(() => window.Shell.go('friends'));
  await page.locator('#screen .pf-friend', { hasText: 'Coert' }).click();
  await expect(page.locator('#screen .friend .cab')).toBeVisible();
};

for (const [name, viewport, mobile] of [['desktop', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 2 });
    let errors;
    test.beforeEach(({ page }) => { errors = []; page.on('pageerror', (e) => errors.push(String(e))); });
    test.afterEach(() => expect(errors).toEqual([]));
    const pop = (page) => page.locator('.sc-sheet');
    const shot = async (page, n) => { if (process.env.SHOT_DIR) { await page.waitForTimeout(300); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-' + n + '.png' }); } };
    const fits = async (page) => {
      expect(await page.locator('.sc-sheet section, .sc-sheet .sc-tier, .sc-sheet .sc-tier > *:not(svg)').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent))).toEqual([]);
      const s = page.locator('.sc-sheet section');
      expect(await s.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);   // all of it in view, no scrolling
    };

    for (const who of ['own', 'friend']) {
      test('every trophy explains itself: ' + who, async ({ page }) => {
        await seed(page);
        if (who === 'friend') await toFriend(page);
        for (const id of await page.evaluate(() => window.MosjesTrophyRules.ids())) {
          await page.locator('#screen .cab [data-tr=' + id + ']').click();
          for (const words of SAYS[id] || ['grade 10', 'Any version']) await expect(pop(page), id).toContainText(words);
          await expect(pop(page).locator('.sc-tier.on em')).toHaveText(who === 'own' ? 'Yours' : 'Theirs');
          if (who === 'friend') await expect(pop(page).locator('.sc-switch, .sc-price, .sc-next')).toHaveCount(0);   // theirs: nothing to buy or switch
          await fits(page);
          if (['toptier', 'set-west', 'casino-won', 'wins', 'collection'].includes(id)) await shot(page, who + '-' + id);
          await page.keyboard.press('Escape');
        }
      });

      test('De Gouden Mos too: ' + who, async ({ page }) => {
        await seed(page);
        if (who === 'friend') await toFriend(page);
        await page.locator('#screen .cab .cab-top').click();
        await expect(pop(page)).toContainText('1.000.000');
        await expect(pop(page)).toContainText('Everyone sees it');
        await expect(pop(page)).toContainText('The first one ever bought');
        await expect(pop(page).locator('[data-c=yes]')).toBeHidden();   // nothing to buy here
        await fits(page);
        await shot(page, who + '-mos');
      });
    }

    test('the coins in a tier are explained, and the list says what Top Tier still asks', async ({ page }) => {
      await seed(page);
      await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.flex.trophies = { toptier: 1 }; }));
      await menuButton(page, 'Showcase', 'All trophies');
      await expect(page.locator('.sc-sheet [data-tr-row=toptier]')).toContainText('Zilver: The Protector, 1337 or Lichten Aan! as a Confetti');
      await page.locator('.sc-sheet [data-tr-row=toptier]').click();
      await expect(pop(page)).toContainText('The coins put a reached tier in your cabinet');
      await expect(pop(page)).not.toContainText('Not yet');
    });
  });
}
