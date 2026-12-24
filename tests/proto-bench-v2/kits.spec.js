// Bench v2, the kits of 24 Dec 2026 on screen: Turblow counts as 2 (two pips on the tile and in the pay pop-up), the new ability
// buttons, and MagicPrompt's choice of a whole deck. Desktop and phone. SHOT_DIR=<folder> saves screenshots.
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
async function board(page, me, opp = {}) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(({ me, opp }) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('kits', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g;
    const mos = (x, u) => { const m = E.toPlay({ uid: u, id: x.id }); m.energy = (x.energy || []).map((id, i) => ({ uid: u + 'e' + i, id })); m.tools = (x.tools || []).map((id, i) => ({ uid: u + 't' + i, id })); m.damage = x.damage || 0; return m; };
    const side = (pl, x, u) => { pl.active = mos(x.active, u); pl.bench = (x.bench || []).map((b, i) => mos(b, u + 'b' + i)); pl.hand = (x.hand || []).map((id, i) => ({ uid: u + 'h' + i, id })); if (x.deck) pl.deck = x.deck.map((id, i) => ({ uid: u + 'd' + i, id })); pl.ko = []; };
    side(s.players[0], me, 'me');
    side(s.players[1], Object.assign({ active: { id: 'jeffrey-strongman' } }, opp), 'op');
    s.place = null;
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, { me, opp });
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
/* The card pop-ups close at once, so what is under them can be tapped. */
const skip = async (page) => { for (let i = 0; i < 20 && await page.locator('#popup .popup').count(); i++) { await page.locator('#popup .popup').click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(50); } };
const game = (page, fn) => page.evaluate(fn);

[['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', { viewport: { width: 390, height: 844 } }]].forEach(([size, use]) => {
  test.describe(size, () => {
    test.use(use);
    test('Turblow: two pips, one tap pays 2', async ({ page }) => {
      await board(page, { active: { id: 'aad-master-key', energy: ['turblow', 'energy-creative'] }, bench: [{ id: 'chris-beatmaker', energy: ['energy-creative'] }], hand: ['dikke-taks'] });
      await expect(page.locator('#app [data-do=attack][data-i="0"]')).toBeEnabled();   // C + Turblow pays Op Slot's C**
      await shot(page, size + '-turblow-tile');
      await page.evaluate(() => window.UI.flow.playHand('meh0'));
      const pay = page.locator('#layer .paypip[data-uid="mee0"]');
      expect(await pay.locator(':scope > *').count()).toBe(2);
      await page.locator('#layer .paypip[data-uid="mee1"]').click();
      await pay.click();   // the Basic Energy picked first is not needed any more
      await expect(page.locator('#layer [data-do=ok]')).toHaveText('Confirm · 2/2');
      await shot(page, size + '-turblow-pay');
      await page.locator('#layer [data-do=ok]').click();
      expect(await game(page, () => window.UI.st.g.players[0].active.energy.map((e) => e.id))).toEqual(['energy-creative']);
    });
    test('an ability from de Bank: Checklist draws 1 and the button says it is used', async ({ page }) => {
      await board(page, { active: { id: 'chris-beatmaker', energy: ['energy-creative'] }, bench: [{ id: 'flightsim-coert' }], hand: [], deck: ['gym', 'mouse', 'koksmes'] });
      /* Desktop: the button is in the attack panel. Phone: in the Mosje's pop-up. */
      const open = async () => { if (size === 'phone') await page.locator('#app [data-mos="meb0"]').click(); };
      const btn = page.locator((size === 'phone' ? '#layer' : '#app') + ' [data-do=ability][data-key=checklist]');
      await open();
      await expect(btn).toContainText('Checklist');
      await shot(page, size + '-checklist');
      await btn.click();
      expect(await game(page, () => window.UI.st.g.players[0].hand.map((c) => c.id))).toEqual(['gym']);
      await skip(page);
      await open();
      await expect(btn).toBeDisabled();
      await expect(btn).toContainText('Already used this turn');
    });
    test('MagicPrompt: each card once, all of them can be reached', async ({ page }) => {
      const deck = ['gym', 'mouse', 'koksmes', 'dumbbells', 'gandoe-destroyer', 'jensen', 'protector', 'kan-het', 'tony', 'pot-of-weed', 'energy-digital', 'energy-digital', 'energy-physical', 'arcade', 'texas-pizza', 'harde-didde', 'youri-speedrunner'];
      await board(page, { active: { id: 'gandoe-cloude-wizard', energy: ['energy-digital'] }, hand: ['magicprompt'], deck });
      await page.evaluate(() => window.UI.flow.playHand('meh0'));
      await skip(page);
      const picks = page.locator('#layer .pickbtn');
      await expect(picks).toHaveCount(16);
      await shot(page, size + '-magicprompt');
      await picks.last().scrollIntoViewIfNeeded();
      await picks.last().click();
      expect(await game(page, () => window.UI.st.g.players[0].hand.map((c) => c.id))).toEqual(['energy-physical']);
    });
  });
});
