// Bench v2, the abilities that work from de Bank (Gandalf, 25 Dec 2026) on screen: pressing one, picking a target, and the three
// picks of Pakje Openen. Desktop and phone. SHOT_DIR=<folder> saves screenshots.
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
    s.place = null; s.places = [null, null];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, { me, opp });
}
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); } };
/* The card pop-ups close at once, so what is under them can be tapped. */
const skip = async (page) => { for (let i = 0; i < 20 && await page.locator('#popup .popup').count(); i++) { await page.locator('#popup .popup').click({ timeout: 1000 }).catch(() => {}); await page.waitForTimeout(50); } };
const C = 'energy-creative', D = 'energy-digital', P = 'energy-physical';
const state = (page) => page.evaluate(() => { const s = window.UI.st.g; return { hand: s.players[0].hand.map((c) => c.id), them: [s.players[1].active.damage].concat(s.players[1].bench.map((m) => m.damage)), flow: s.flow, mine: s.players[0].bench.map((m) => m.energy.length) }; });

[['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', { viewport: { width: 390, height: 844 } }]].forEach(([size, use]) => {
  test.describe(size, () => {
    test.use(use);
    test('Pakje Openen: pay, pick 3 of 5', async ({ page }) => {
      await board(page, { active: { id: 'coert-tech-savant', energy: [D, D] }, bench: [{ id: 'coert-kasteluck', energy: [P] }, { id: 'fps-coert', energy: [D] }, { id: 'flightsim-coert' }], deck: ['gym', 'koksmes', 'jensen', 'mouse', 'boxing-gloves', P, P] });
      await shot(page, size + '-digital-board');
      await expect(page.locator('#app [data-do=ability][data-key=checklist]').first()).toBeDisabled();
      await page.locator('#app [data-do=ability][data-key=pakje-openen]').first().click();
      await skip(page);
      await expect(page.locator('#layer .pickbtn')).toHaveCount(5);
      await shot(page, size + '-pakje-openen');
      await page.locator('#layer .pickbtn').nth(1).click();
      await expect(page.locator('#layer .pickbtn')).toHaveCount(4);
      await page.locator('#layer .pickbtn').nth(3).click();
      await expect(page.locator('#layer .pickbtn')).toHaveCount(3);
      await expect(page.locator('#layer')).toContainText('Pick the third one');
      await page.locator('#layer .pickbtn').nth(0).click();
      await skip(page);
      expect(await state(page)).toMatchObject({ hand: ['koksmes', 'boxing-gloves', 'gym'], flow: null, mine: [0, 1, 0] });
    });
    test('Headshot: no question, 50 on their Active', async ({ page }) => {
      await board(page, { active: { id: 'coert-tech-savant' }, bench: [{ id: 'fps-coert', energy: [D] }] });
      await page.locator('#app [data-do=ability][data-key=headshot]').first().click();
      expect((await state(page)).them).toEqual([50]);
    });
    test('Binti Brandt: pick one of their Mosjes, de Bank too', async ({ page }) => {
      await board(page, { active: { id: 'ronald-dr-phill-osoof', energy: [C, C] }, bench: [{ id: 'binti-sharp-tongue', energy: [C, 'kannetje-melk'] }, { id: 'tuk-healing-spirit' }] }, { bench: [{ id: 'ming-natural' }] });
      await shot(page, size + '-creative-board');
      await page.locator('#app [data-do=ability][data-key=binti-brandt]').first().click();
      await expect(page.locator('.tile.target')).toHaveCount(2);
      await shot(page, size + '-binti-pick');
      await page.locator('.tile.target', { hasText: 'Ming' }).click();
      await page.locator('#layer .paypip').first().click();   // two Energy on her: which one
      await page.locator('#layer [data-do=ok]').click();
      expect(await state(page)).toMatchObject({ them: [0, 40], mine: [1, 0] });
    });
    test('Tech Savant: a third Energy shows and does 40 (26 Dec 2026)', async ({ page }) => {
      await board(page, { active: { id: 'coert-tech-savant', energy: [D, D, D] }, bench: [{ id: 'coert-kasteluck' }] });
      const attack = page.locator('#app [data-do=attack][data-i="0"]').first();
      await expect(attack).toContainText('40');
      await shot(page, size + '-savant-board');
      await page.evaluate(() => window.UI.readCard('coert-tech-savant', () => {}));
      await expect(page.locator('#layer')).toContainText('+20 for each extra Energy');
      await shot(page, size + '-savant-card');
      await page.evaluate(() => window.UI.closeSheet());
      await attack.click();
      expect((await state(page)).them[0]).toBe(40);
    });
    test('the longest ability text fits the look-closer card', async ({ page }) => {
      await board(page, { active: { id: 'coert-tech-savant' }, bench: [{ id: 'coert-kasteluck', energy: [P] }] });
      await page.evaluate(() => window.UI.inspectMos('meb0', true));
      await shot(page, size + '-kasteluck');
      await page.evaluate(() => { window.UI.closeSheet(); window.UI.readCard('coert-kasteluck', () => {}); });
      await expect(page.locator('#layer .ability p')).toContainText('during your next turn');
      await shot(page, size + '-kasteluck-card');
      const cut = await page.evaluate(() => [...document.querySelectorAll('#layer .ability p')].filter((p) => p.scrollHeight > p.clientHeight + 2).length);
      expect(cut).toBe(0);
    });
  });
});
