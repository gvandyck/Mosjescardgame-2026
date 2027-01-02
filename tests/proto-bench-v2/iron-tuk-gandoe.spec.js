// Bench v2 battle, in the real game on desktop and phone (Gandalf, 2 Jan 2027): Michelle, Iron Tuk takes 10 less only while a
// Gandoe is in play on her side, and her new attack Grote mond (20 for 1 Energy, same as Grinden).
// SHOTS=folder saves pictures.
import { test, expect } from '@playwright/test';
import { board, change } from './welloe-setup.js';

const SHOTS = process.env.SHOTS;
const TEXT = 'While you have a Gandoe in play, Michelle and your Gandoes take 10 less damage from attacks.';
const setUp = (page, bank) => change(page, (s, UI, bank) => {
  const E = window.__bench.E, mk = (uid, id) => E.toPlay({ uid, id });
  const m = mk('a0', 'michelle-iron-tuk');
  m.energy = [{ uid: 'e0', id: 'energy-physical' }];
  s.place = null; s.places = [null, null];
  s.players[0].active = m;
  s.players[0].bench = [mk('b00', bank)];
  s.players[0].discard = [{ uid: 'd0', id: 'gym' }, { uid: 'd1', id: 'energy-physical' }];
  s.players[1].active.energy = [{ uid: 'f0', id: 'energy-physical' }];
}, bank);
const me = (page) => page.evaluate(() => { const [a, b] = window.UI.st.g.players; return { energy: a.active.energy.length, discard: a.discard.map((c) => c.id), them: b.active.damage }; });

for (const [name, use] of [['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: SHOTS ? 2 : 1 }], ['phone', { viewport: { width: 390, height: 844 } }]]) {
  test.describe(name, () => {
    test.use(use);
    test('the card shows the new ability and both attacks; Grote mond does 20 and brings an Energy back', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { hand: 3 });
      await setUp(page, 'gandoe-destroyer');
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-board.png' });
      await page.evaluate(() => window.UI.inspectMos('a0'));
      const layer = page.locator('#layer');
      await expect(layer).toContainText(TEXT);
      const btn = layer.locator('[data-do="attack"]');
      await expect(btn).toHaveCount(2);
      await expect(btn.nth(0)).toContainText('Grote mond');
      await expect(btn.nth(0)).toBeEnabled();
      await expect(btn.nth(1)).toContainText('Ironman');
      await expect(btn.nth(1)).toBeDisabled();
      const cut = await layer.evaluate((l) => Array.from(l.querySelectorAll('.btn span, .btn b')).some((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline'));
      expect(cut).toBe(false);
      if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/' + name + '-card.png' }); }
      await btn.nth(0).click();
      await expect.poll(() => me(page)).toEqual({ energy: 2, discard: ['gym'], them: 20 });
      expect(errors).toEqual([]);
    });

    for (const [bank, dmg] of [['gandoe-destroyer', 10], ['alyssa-bulldozer', 20]]) {
      test('Opdrukken 20 on Michelle with ' + bank + ' on de Bank: ' + dmg, async ({ page }) => {
        await board(page, { hand: 3 });
        await setUp(page, bank);
        const got = await page.evaluate(() => {
          const s = window.UI.st.g; s.current = 1;
          window.UI.dispatch({ type: 'attack', index: 0 });
          return window.UI.st.g.players[0].active.damage;
        });
        expect(got).toBe(dmg);
      });
    }
  });
}
