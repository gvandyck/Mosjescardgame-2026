// Gandalf, 26 Dec: at level 70 only "×7" was left of the 7 Duure packs ("whats that 7?"). Every number on a picture of the
// reward track says what it counts: a small gold pack or a small gold coin in front of it.
// Run: BENCH_PORT=5587 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs level-track-tag-icons
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [['phone', { width: 395, height: 800 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const GOLD = 'rgb(255, 211, 110)';

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: SHOTS ? 2 : 1 });

    test('a number on a picture has its own gold pack or coin, inside the tile', async ({ page }) => {
      await page.goto(URL);
      await page.evaluate(() => {
        const S = window.MosjesSave, R = window.MosjesLevelRules;
        let total = 0;
        for (let i = 1; i < 70; i++) total += R.need(i);
        S.create('Gandalf');
        window.MosjesCollection.giveStarter('sterke-jongens');
        S.changeMe((p) => { window.MosjesLevel.settle(p); Object.assign(p.xp, { total, rewarded: 70, seen: 70 }); });
      });
      await page.goto(URL + '#dashboard');
      await page.reload();
      await page.locator('[data-lvl-line]').first().click();
      await expect(page.locator('#lvl-rewards .lvr-now')).toHaveAttribute('data-level', '70');
      await page.waitForFunction(() => [...document.querySelectorAll('#lvl-rewards img')].every((i) => i.complete));
      if (SHOTS) await page.waitForTimeout(600);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' });

      const tags = await page.evaluate(() => {
        const track = window.MosjesSinks.levelTrack;
        return [...document.querySelectorAll('#lvl-rewards .lvr-item')].filter((li) => li.querySelector('.lvr-tag')).map((li) => {
          const e = track.find((x) => x.level === +li.dataset.level);
          const tile = li.querySelector('.lvr-tile').getBoundingClientRect(), tag = li.querySelector('.lvr-tag').getBoundingClientRect();
          return { level: e.level, coins: !!e.coins, packs: !!e.packs, text: li.querySelector('.lvr-tag').textContent,
            icons: [...li.querySelectorAll('.lvr-tag svg')].map((s) => ({ kind: s.dataset.ico, color: getComputedStyle(s).color, w: s.getBoundingClientRect().width })),
            inside: tag.left >= tile.left && tag.right <= tile.right };
        });
      });
      expect(tags.length).toBeGreaterThan(5);
      expect(tags.find((t) => t.level === 70).text).toBe('×7');
      for (const t of tags) {
        expect(t.icons.map((i) => i.kind), 'level ' + t.level).toEqual([].concat(t.coins ? 'coin' : [], t.packs ? 'pack' : []));
        t.icons.forEach((i) => { expect(i.color).toBe(GOLD); expect(i.w).toBeGreaterThanOrEqual(9); });
        expect(t.inside, 'level ' + t.level + ' fits its tile').toBe(true);
      }
    });
  });
}
