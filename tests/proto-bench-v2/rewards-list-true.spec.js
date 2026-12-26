// Bench v2: the level rewards list, Looks and what the game really gives say the same thing at every level.
// Gandalf, 26 Dec 2026: "make sure this is fixed/correct too. the player level rewards list".
// Run: BENCH_PORT=5699 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs rewards-list-true
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

for (const [name, viewport] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 402, height: 874 }]]) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: name === 'phone', hasTouch: name === 'phone', deviceScaleFactor: 2 });
    test('levels 5 to 75, one by one', async ({ page }) => {
      await page.goto(URL);
      /* Climb level by level with the real payout, and write down what arrives in the save at each level. */
      const got = await page.evaluate(() => {
        const S = window.MosjesSave, R = window.MosjesLevelRules, out = {};
        S.reset();
        S.create('Gandalf');
        window.MosjesCollection.giveStarter('gamekamer');
        S.changeMe((p) => {
          window.MosjesLevel.settle(p);
          let total = 0;
          for (let lv = 1; lv <= 75; lv++) {
            const own = Object.keys((p.flex || {}).own || {}), coins = p.coins, duure = (p.packs || {}).duure || 0, marks = Object.keys(p.xp.given || {});
            p.xp.total = total;
            window.MosjesLevelReward.pay(p);
            out[lv] = {
              things: Object.keys((p.flex || {}).own || {}).filter((id) => !own.includes(id)).sort(),
              coins: p.coins - coins, packs: ((p.packs || {}).duure || 0) - duure,
              speed: Object.keys(p.xp.given).filter((k) => /^speed:/.test(k) && !marks.includes(k)).map((k) => k.slice(6)).join()
            };
            total += R.need(lv);
          }
          p.xp.total = 0;
          for (let i = 1; i < 36; i++) p.xp.total += R.need(i);
          p.xp.seen = 75;
        });
        return out;
      });
      await page.goto(URL + '#profile');
      await page.reload();
      await page.locator('.pf-level[data-lvl-open]').first().click();
      await expect(page.locator('#lvl-rewards')).toBeVisible();
      const list = await page.locator('#lvl-rewards .lvr-item').evaluateAll((els) => els.map((e) => ({
        level: +e.dataset.level, under: +e.querySelector('.lvr-num').textContent, text: e.querySelector('.lvr-sr').textContent,
        pictures: [...e.querySelectorAll('.lvr-tile img')].map((i) => i.getAttribute('src'))
      })));
      expect(list.map((x) => x.level)).toEqual(Array.from({ length: 71 }, (_, i) => i + 5));
      const items = await page.evaluate(() => window.MosjesSinks.flex.items);
      const dots = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      for (const x of list) {
        const g = got[x.level], where = 'level ' + x.level;
        expect(x.under, where).toBe(x.level);
        const mats = g.things.filter((id) => /^mat-/.test(id)), cases = g.things.filter((id) => /^case-/.test(id));
        const parts = mats.map((id) => items[id].name + (cases.length ? ' playmat' : ''))
          .concat(cases.map((id) => items[id].name + ' display case'));
        if (g.coins) parts.push(dots(g.coins) + ' coins');
        if (g.packs) parts.push(g.packs + (g.packs === 1 ? ' Duure pack' : ' Duure packs'));
        if (g.speed) parts.push('Auto opener ' + g.speed);
        expect(x.text, where).toBe('Level ' + x.level + ': ' + parts.join(' + '));
        expect(x.pictures.length, where).toBe(g.things.length);
        g.things.forEach((id) => {
          expect(x.pictures.some((s) => s.includes('/' + id + (id.startsWith('case-') ? '-s.webp' : '.webp'))), where + ' picture of ' + id).toBe(true);
          if (items[id].reward) expect(items[id].minLevel, where + ' in Looks').toBe(x.level);
        });
      }
      const broken = await page.evaluate(async () => {
        const all = [...document.querySelectorAll('#lvl-rewards .lvr-tile img')];
        await Promise.all(all.map((i) => i.decode().catch(() => {})));
        return all.filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src'));
      });
      expect(broken).toEqual([]);
      if (process.env.SHOTS) {
        await page.locator('#lvl-rewards .lvr-track').evaluate((t) => { t.scrollLeft = t.scrollWidth; });
        await page.waitForTimeout(500);
        await page.screenshot({ path: process.env.SHOTS + '/' + name + '-rewards.png' });
      }
    });
  });
}
