// Bench v2, Dubbele Dosis (Gandalf, 2 Jan 2027) in the real game screen: play it, then a Substance at twice the cost.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const HAND = ['dubbele-dosis', 'pot-of-weed', 'rebouleh', 'sleutelpuntje', 'gym', 'jensen'];

async function setUp(page) {
  await page.goto(URL);
  await page.evaluate((ids) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('dosis', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.phase === 'main' && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, p0 = s.players[0], opp = s.players[1];
    s.place = null;
    p0.hand = ids.map((id) => ({ uid: id, id }));
    p0.active = E.toPlay({ uid: 'jef', id: 'jeffrey-strongman' });
    p0.active.energy = [1, 2, 3].map((n) => ({ uid: 'e' + n, id: 'energy-physical' }));
    p0.bench = [E.toPlay({ uid: 'ron', id: 'ronald-master-chef' })];
    opp.active = E.toPlay({ uid: 'oa', id: 'coert-tech-savant' });
    opp.bench = [E.toPlay({ uid: 'ob', id: 'michelle-iron-tuk' })];
    opp.hand = [{ uid: 'h1', id: 'energy-physical' }];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, HAND);
  await skipPopups(page);
}
async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}
const shot = (page, n) => page.screenshot({ path: test.info().outputPath(n + '.png') });
const me = (page) => page.evaluate(() => { const p = window.__bench.st.g.players[0]; return { hand: p.hand.length, dose: !!p.dose, boost: p.active.boosts.reduce((n, b) => n + b[1], 0) }; });
const open = (page, id) => page.locator('#app .handbtn[data-uid="' + id + '"]').click();

for (const [name, size] of [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]]) {
  test.describe(name, () => {
    test.use(name === 'desktop' ? { viewport: size, isMobile: false, hasTouch: false, deviceScaleFactor: 1 } : { viewport: size });
    test('Dubbele Dosis, then Pot of Weed for 2 cards: draw 6', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await setUp(page);
      await open(page, 'dubbele-dosis');
      await page.waitForTimeout(500);
      await shot(page, name + '-1-card');
      await page.locator('#layer [data-do=play]').click();
      await page.locator('#layer .paypip[data-uid="e3"]').click();
      await page.locator('#layer [data-do=ok]').click();
      await skipPopups(page);
      await expect(page.locator('#app .tile[data-mos="jef"]')).toContainText('Next Substance ×2');
      await shot(page, name + '-2-waiting');
      await open(page, 'pot-of-weed');
      await expect(page.locator('#layer [data-do=play]')).toHaveText('Play · discard 2 cards');
      await page.waitForTimeout(500);
      await shot(page, name + '-3-price');
      await page.locator('#layer [data-do=play]').click();
      await expect(page.locator('#layer')).toContainText('discard card 1 of 2');
      await page.locator('#layer .pickbtn[data-uid="gym"]').click();
      await expect(page.locator('#layer')).toContainText('discard card 2 of 2');
      await page.locator('#layer .pickbtn[data-uid="jensen"]').click();
      await skipPopups(page);
      await expect.poll(() => me(page)).toEqual({ hand: 8, dose: false, boost: 0 });   // Redbouleh, Sloepoe and the 6 drawn
      await expect(page.locator('#app .tile[data-mos="jef"]')).not.toContainText('Next Substance');
      expect(errors).toEqual([]);
    });
  });
}
test('Redbouleh after Dubbele Dosis: the tile counts the three attacks down', async ({ page }) => {
  await setUp(page);
  await page.evaluate(() => { const s = window.UI.st.g; s.players[0].dose = true; s.players[1].active.damage = -900; window.UI.render(); });
  await open(page, 'rebouleh');
  await page.locator('#layer [data-do=play]').click();
  await skipPopups(page);
  const tile = page.locator('#app .tile[data-mos="jef"]');
  await expect(tile).toContainText('Attacks 3 times');
  await shot(page, 'three-attacks');
  await page.locator('#app [data-do=attack]:not([disabled])').first().click();
  await skipPopups(page);
  await expect(tile).toContainText('Attacks twice');
});
