// Bench v2 (Gandalf, 2 Jan 2027): "add a small hand of the opponent, i cant see how many cards they have".
// Then: "flip it vertically so it looks like the opponents hand!"
// Card backs hang upside down from the top edge, mirrored like your own hand, with the number; never what the cards are.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

const deal = (page, n) => change(page, (s, UI, n) => { s.players[1].hand = Array.from({ length: n }, (_, i) => ({ uid: 'foe' + i, id: 'energy-physical' })); }, n);

for (const [name, use] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }], ['desktop 1100 x 700', { viewport: { width: 1100, height: 700 }, ...DESK }],
  ['phone 390 x 844', { viewport: { width: 390, height: 844 } }], ['phone 360 x 740', { viewport: { width: 360, height: 740 } }]]) {
  test.describe(name, () => {
    test.use(use);

    test('one card back per card, the number next to it, in sight and clear of everything else', async ({ page }) => {
      await board(page, { place: null, hand: 4 });
      for (const n of [0, 1, 4, 7, 12]) {
        await deal(page, n);
        await expect(page.locator('#app .bar.top .foefan i')).toHaveCount(n);
        await expect(page.locator('#app .bar.top :is(.foehand, .who) strong:visible')).toHaveText(String(n));
        expect(await page.locator('#app .bar.top :is(.foehand, .who) strong:visible').evaluate((el) => { const b = el.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === el; }), 'the number is not cut off').toBe(true);
        const r = await page.evaluate(() => {
          const box = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
          const hand = [...document.querySelectorAll('#app .foefan i, #app .foehand strong')].filter((e) => e.offsetWidth).map(box);
          const others = [...document.querySelectorAll('#app .bar.top :is(.av, .dkos, .dlast, .ko, .me-pic), #app :is(.dwho, .who) b, #app .tile, #app .pile')].filter((e) => e.offsetWidth).map(box);
          return { hand, hits: hand.filter((a) => others.some((b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1)).length,
            wide: document.documentElement.scrollWidth - innerWidth };
        });
        expect(r.hits, n + ' cards touch something').toBe(0);
        expect(r.wide).toBeLessThanOrEqual(0);
        r.hand.forEach((b) => { expect(b.b).toBeGreaterThan(10); expect(b.l).toBeGreaterThanOrEqual(0); });
      }
    });

    test('upside down, the middle card lowest, the outer ones turned outward', async ({ page }) => {
      await board(page, { place: null, hand: 4 });
      await deal(page, 5);
      const c = await page.evaluate(() => [...document.querySelectorAll('#app .foefan i')].map((el) => { const m = new DOMMatrix(getComputedStyle(el).transform), b = el.getBoundingClientRect(); return { up: m.d, turn: m.b, mid: (b.top + b.bottom) / 2, top: b.top }; }));
      c.forEach((x) => expect(x.up).toBeLessThan(-.9));          // 180 degrees
      expect(c[0].turn).toBeLessThan(0); expect(c[4].turn).toBeGreaterThan(0);
      expect(c[2].mid).toBeGreaterThan(c[0].mid); expect(Math.abs(c[0].mid - c[4].mid)).toBeLessThan(1);
    });

    test('a long name and a long last turn stay clear of it', async ({ page }) => {
      await board(page, { place: null, hand: 4 });
      await change(page, (s) => {
        s.players[1].name = 'Alexander van der Grootenhuizen'; s.players[1].hand = Array.from({ length: 10 }, (_, i) => ({ uid: 'foe' + i, id: 'mouse' }));
        s.log.push({ p: 1, t: 2, big: true, text: 'Turn 2: Alexander' });
        for (let i = 0; i < 8; i++) s.log.push({ p: 1, t: 2, text: 'Alexander plays Hospitality Awards number ' + i + '.' });
      });
      const r = await page.evaluate(() => {
        const hand = document.querySelector('#app .foehand').getBoundingClientRect(), chip = document.querySelector('#app .dlast'), ko = document.querySelector('#app .bar.top :is(.dkos, .ko)').getBoundingClientRect();
        return { desk: !!document.querySelector('#app.desk'), chip: chip && chip.getBoundingClientRect().left - hand.right, ko: Math.max(ko.left - hand.right, hand.left - ko.right) };
      });
      if (r.desk) expect(r.chip).toBeGreaterThan(0);
      expect(r.ko).toBeGreaterThanOrEqual(0);
    });

    test('it never gives away which cards they hold', async ({ page }) => {
      await board(page, { place: null, hand: 4 });
      await deal(page, 5);
      const html = await page.locator('#app .foehand').evaluate((el) => el.outerHTML);
      expect(html).not.toMatch(/foe\d|energy/);
      await expect(page.locator('#app .foehand')).toHaveAttribute('aria-label', 'Their hand: 5 cards');
    });
  });
}
