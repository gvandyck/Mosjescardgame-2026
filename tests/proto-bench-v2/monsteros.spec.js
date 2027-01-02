// Bench v2, Blikje Monsteros and five more cards (7 Dec 2026) in the real game screen: tap the card, tap the target, see the result.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIX = ['blikje-monsteros', 'broodje-doner', 'chefs-special', 'dikke-taks', 'dubbele-dosis', 'afblijven'];

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

/* A vs-bot game at our turn 3+: a hurt Jeffrey (Scroll Gokken, a dice attack) with 6 Energy, a Ronald on de Bank,
   the six cards in hand, two Mosjes on their side and no Snelle there. */
async function setUp(page) {
  await page.goto(URL);
  const me = await page.evaluate((six) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('monsteros', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.phase === 'main' && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, p0 = s.players[0], opp = s.players[1];
    s.place = null; s.places = [null, null];
    p0.hand = six.map((id) => ({ uid: id, id })).concat([{ uid: 'spare', id: 'energy-digital' }]);
    p0.active = Object.assign(E.toPlay({ uid: 'jef', id: 'jeffrey-maple' }), { damage: 70 });
    p0.active.energy = [1, 2, 3, 4, 5, 6].map((n) => ({ uid: 'e' + n, id: 'energy-digital' }));
    p0.bench = [E.toPlay({ uid: 'ron', id: 'ronald-master-chef' })];
    opp.active = E.toPlay({ uid: 'oa', id: 'jeffrey-strongman' });
    opp.bench = [E.toPlay({ uid: 'ob', id: 'michelle-iron-tuk' })];
    opp.hand = ['mouse', 'tikker', 'energy-physical'].map((id, i) => ({ uid: 'h' + i, id }));
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
    return p0.active.uid;
  }, SIX);
  await skipPopups(page);
  return me;
}
const state = (page) => page.evaluate(() => {
  const s = window.__bench.st.g, p = s.players[0], o = s.players[1];
  return { damage: p.active.damage, energy: p.active.energy.length, hand: p.hand.length, them: [o.active, ...o.bench].map((m) => m.damage), log: s.log.map((l) => l.text).join('\n') };
});
async function playCard(page, id, { target, pay = [], toss } = {}) {
  await page.locator('#app .handbtn[data-uid="' + id + '"]').click();
  await page.locator('#layer [data-do=play]').click();
  if (target) await page.locator('#app .tile.target[data-mos="' + target + '"]').click();
  if (pay.length) {
    for (const uid of pay) await page.locator('#layer .paypip[data-uid="' + uid + '"]').click();
    await page.locator('#layer [data-do=ok]').click();
  }
  if (toss) await page.locator('#layer .pickbtn[data-uid="' + toss + '"]').click();
  await skipPopups(page);
}

test('the six new cards can be played by tapping and do what they say', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const me = await setUp(page);

  await playCard(page, 'broodje-doner', { target: me });
  await expect.poll(async () => (await state(page)).damage).toBe(0);   // heals 120 since 18 Dec (heal-triple)
  await page.evaluate(() => { window.UI.st.g.players[0].active.damage = 70; window.UI.render(); });   // hurt again, so Chef's Special has work

  await playCard(page, 'chefs-special', { target: me });
  await expect(page.locator('#layer')).toContainText('Their hand.');
  await page.screenshot({ path: test.info().outputPath('1-chefs-their-hand.png') });
  await page.locator('#layer [data-do=none]').click();
  await skipPopups(page);
  expect((await state(page)).damage).toBe(10);          // 2 Piecies in their hand: 2 × 30

  await playCard(page, 'dikke-taks', { pay: ['e1'], toss: 'spare' });   // 1 Energy and 1 card (2 Jan 2027)
  await expect.poll(async () => (await state(page)).them).toEqual([50, 50]);   // Dikke Taks 50 each since 24 Dec
  expect((await state(page)).energy).toBe(5);

  await playCard(page, 'blikje-monsteros');
  await expect(page.locator('#app')).toContainText('Attacks twice, then 20 dmg');
  await playCard(page, 'dubbele-dosis', { pay: ['e3'] });
  await expect(page.locator('#app')).toContainText('Dice are 6');
  await page.screenshot({ path: test.info().outputPath('2-monsteros-and-dosis.png') });
  await playCard(page, 'afblijven');
  await expect(page.locator('#app .tile[data-mos="ron"]')).toContainText('Hands off');
  await page.screenshot({ path: test.info().outputPath('3-hands-off.png') });

  await page.evaluate(() => { window.__bench.E.die = () => 2; });
  await page.locator('#app [data-do=attack][data-i="0"]').first().click();
  await expect.poll(async () => (await state(page)).log).toContain('Dubbele Dosis: every die of Scroll Gokken counts as a 6.');
  await skipPopups(page);
  await expect.poll(async () => (await state(page)).log).toContain('attacks do +30 next turn');   // a 2 hit
  expect(errors).toEqual([]);
});

test('Monsteros on its own: the tile stays readable', async ({ page }) => {
  await setUp(page);
  await playCard(page, 'blikje-monsteros');
  await expect(page.locator('#app')).toContainText('Attacks twice, then 20 dmg');
  await page.screenshot({ path: test.info().outputPath('monsteros-tile.png') });
});

test('the six card faces', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 900 });
  await page.goto(URL);
  await page.evaluate((six) => {
    const box = document.createElement('div');
    box.id = 'sheet';
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b0f1c;display:flex;flex-wrap:wrap;gap:18px;align-content:center;justify-content:center;padding:20px';
    box.innerHTML = six.map((id) => window.UI.card({ uid: id, id }, '270px')).join('');
    document.body.appendChild(box);
  }, SIX);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: test.info().outputPath('faces.png') });
});

test('Warm Kannetje Melk: tap it, their Active is hurt and its big attack is blocked', async ({ page }) => {
  await setUp(page);
  await page.evaluate(() => {
    const UI = window.UI;
    UI.st.g.players[0].hand = [{ uid: 'milk', id: 'warm-kannetje-melk' }];
    UI.render();
  });
  await playCard(page, 'milk', { pay: ['e1', 'e2'] });
  await expect.poll(async () => (await state(page)).them[0]).toBe(30);   // 18 Dec: 30 (was 10)
  await expect(page.locator('#app')).toContainText('next turn');
  await page.screenshot({ path: test.info().outputPath('milk-played.png') });
  await page.evaluate(() => {
    const box = document.createElement('div');
    box.id = 'sheet';
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b0f1c;display:flex;align-items:center;justify-content:center';
    box.innerHTML = window.UI.card({ uid: 'm', id: 'warm-kannetje-melk' }, '320px');
    document.body.appendChild(box);
  });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: test.info().outputPath('milk-face.png') });
});
