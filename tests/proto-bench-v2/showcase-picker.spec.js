// Bench v2 showcase picker (Profile → Choose slabs): every slab you own is in the list and can be picked
// (Gandalf, 14 Dec: "this doesnt show ALL slabs. it needs ALL slabs i can put up.").
// Run: BENCH_PORT=5691 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs showcase-picker
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';
import { menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['phone', { width: 395, height: 780 }, true], ['desktop', { width: 1920, height: 1080 }, false]];
const COUNT = 150;

async function seed(page) {
  await page.goto(URL);
  await page.evaluate((n) => {
    const S = window.MosjesSave;
    const ids = Object.keys(window.MOSJES_PACKS.rarity).filter((id) => window.MosjesEngine.def(id));
    const fins = ['holo', 'normal', 'confetti', 'wavey'];
    S.reset();
    window.localStorage.removeItem('mosjes.benchv2.numbered');
    S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 5000, collection: {}, copies: {} });
      p.slabs = Array.from({ length: n }, (_, i) => ({ id: 'sl' + i, cardId: ids[i % ids.length], grade: i % 3 ? 9 : 10, finish: fins[i % 4], cert: 100 + i, at: i + 1 }));
    });
  }, COUNT);
  await page.goto(URL + '#profile');
}

for (const [name, viewport, mobile] of SIZES) {
  test.describe(name + ' sort', () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the Collection sort buttons order the list and keep your picks', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      await menuButton(page, 'Showcase', 'Choose slabs');
      const chips = page.locator('#screen .sc-pick .coll-sort [data-sort]');
      await expect(chips).toHaveText([/New/, /#/, /Value/, /Rarity/, /Grade/, /No\./, /Name/]);
      const chip = (key) => page.locator('#screen .sc-pick [data-sort=' + key + ']');
      const shown = () => page.locator('#screen [data-pf-pick]').evaluateAll((all) => {
        const slabs = window.MosjesSave.me().slabs;
        return all.map((b) => slabs.find((s) => s.id === b.dataset.pfPick)).map((s) =>
          ({ id: s.id, at: s.at, grade: s.grade, worth: window.MosjesWorth.slabNow(s), no: window.MosjesEngine.def(s.cardId).number }));
      });
      const sorted = (list, f) => list.every((x, i) => !i || f(list[i - 1], x));
      await expect(chip('value')).toHaveAttribute('aria-pressed', 'true');   // best first to start
      expect(sorted(await shown(), (a, b) => a.worth >= b.worth)).toBe(true);
      const last = (await shown()).at(-1).id;
      await page.locator('#screen [data-pf-pick=' + last + ']').click();
      await chip('value').click();   // turned: cheapest first
      expect(sorted(await shown(), (a, b) => a.worth <= b.worth)).toBe(true);
      await chip('grade').click();
      expect(sorted(await shown(), (a, b) => a.grade >= b.grade)).toBe(true);
      await chip('number').click();
      expect(sorted(await shown(), (a, b) => a.no <= b.no)).toBe(true);
      await chip('new').click();
      expect(sorted(await shown(), (a, b) => a.at >= b.at)).toBe(true);
      expect((await shown()).length).toBe(COUNT);
      await expect(page.locator('#screen [data-pf-pick=' + last + ']')).toHaveAttribute('aria-pressed', 'true');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await chip('value').click();
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/picker-sort-' + name + '.png' });
      expect(errors).toEqual([]);
    });
  });

  test.describe(name, () => {
    test.use({ viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });

    test('the picker has all ' + COUNT + ' slabs and the last one can be picked', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await seed(page);
      await menuButton(page, 'Showcase', 'Choose slabs');
      const all = page.locator('#screen [data-pf-pick]');
      await expect(all).toHaveCount(COUNT);
      const last = page.locator('#screen [data-pf-pick=sl' + (COUNT - 1) + ']');
      // the real way a person gets there: wheel / swipe, not scrollIntoView
      for (let i = 0; i < 200; i++) {
        const b = await last.boundingBox();
        if (b && b.y + b.height / 2 < viewport.height - 90) break;
        await page.mouse.move(viewport.width / 2, viewport.height / 2);
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(30);
      }
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/picker-bottom-' + name + '.png' });
      await expect(last).toBeInViewport();
      await last.click();
      await expect(last).toHaveAttribute('aria-pressed', 'true');
      // Done stays in reach all the way down: nothing (the desktop top menu) lies over it
      const done = page.locator('#screen [data-pf=done]');
      await expect.poll(() => done.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), { message: 'Done can be clicked at the bottom of the list', timeout: 5000 }).toBe(true);
      await done.click();
      await expect(all).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
}
