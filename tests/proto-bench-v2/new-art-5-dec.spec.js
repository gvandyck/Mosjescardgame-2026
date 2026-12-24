// Bench v2: the art linked on 5 Dec 2026 (6 Mosjes, 4 Piecies) and the two draft Mosjes (Aad, Chris, Widestance) in the real
// game screen at Full HD. Every new art card shows in the hand, on the field (Mosjes) and in the popup; the new attacks are
// played by tapping. SHOT_DIR=<folder> saves the screenshots for a look by eye.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
const MOSJES = ['parkour-west', 'fps-coert', 'tuk-healing-spirit', 'flightsim-coert', 'aad-master-key', 'chris-widestance', 'cless-grinder', 'jeffrey-maple'];
const PIECIES = ['hawaiishirt', 'dumbbells', 'shhh-popo', 'laat-me-chillen'];

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}
/* A vs-bot game at our turn (turn 3+), then the board as the test wants it: our Active, hand and deck. */
async function setBoard(page, { active, energy, hand, deck, bench }) {
  await page.evaluate(({ active, energy, hand, deck, bench }) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    if (!UI.st.g || UI.st.g.phase === 'over') window.__bench.start('art5dec', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, me = s.players[0], opp = s.players[1];
    me.active = E.toPlay({ uid: 'act-' + active, id: active });
    me.active.energy = (energy || []).map((id, i) => ({ uid: 'en' + i, id }));
    me.bench = (bench || []).map((id) => E.toPlay({ uid: 'b-' + id, id }));
    me.hand = hand.map((id) => ({ uid: 'h-' + id, id }));
    if (deck) me.deck = deck.map((id, i) => ({ uid: 'd' + i + '-' + id, id }));
    opp.active = E.toPlay({ uid: 'opp', id: 'jeffrey-strongman' }); opp.hand = [];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, { active, energy, hand, deck, bench });
  await skipPopups(page);
}
const shot = async (page, name, loc) => { if (SHOTS) await (loc || page).screenshot({ path: SHOTS + '/' + name + '.png' }); };
/* Press an ability in the Active's own pop-up (Sleuteltje Bijmaken and Stepchart are abilities since the kits of 24 Dec 2026). */
async function ability(page, id, key) {
  await page.locator('#app [data-mos="act-' + id + '"]').click();
  await page.locator('#layer [data-do=ability][data-key="' + key + '"]').click();
}
/* The art box of a card face: its image has loaded and is not the empty wave pattern. */
const artLoaded = async (loc) => {
  const img = loc.locator('img[src*="-art/"]').first();
  for (let i = 0; i < 50; i++) {
    if (await img.evaluate((el) => el.complete && el.naturalWidth > 0).catch(() => false)) return true;
    await loc.page().waitForTimeout(100);
  }
  return false;
};

test('the 12 new art cards show their art in the hand, on the field and in the popup', async ({ page }) => {
  const errors = [], missing = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400 && /assets\//.test(r.url())) missing.push(r.url()); });
  await page.goto(URL);
  for (const id of MOSJES) {
    await setBoard(page, { active: id, hand: [id].concat(PIECIES) });
    const tile = page.locator('#app [data-mos="act-' + id + '"]');
    expect(await artLoaded(tile), id + ' on the field').toBe(true);
    await shot(page, 'field-' + id, page);
    const card = page.locator('#app .handbtn[data-uid="h-' + id + '"]');
    expect(await artLoaded(card), id + ' in the hand').toBe(true);
    await card.click();
    const sheet = page.locator('#layer .panel').first();
    await expect(sheet).toBeVisible();
    expect(await artLoaded(sheet), id + ' in the popup').toBe(true);
    await shot(page, 'popup-' + id, sheet);
    await page.evaluate(() => window.UI.closeSheet());
  }
  for (const id of PIECIES) {
    const card = page.locator('#app .handbtn[data-uid="h-' + id + '"]');
    expect(await artLoaded(card), id + ' in the hand').toBe(true);
    await card.click();
    const sheet = page.locator('#layer .panel').first();
    expect(await artLoaded(sheet), id + ' in the popup').toBe(true);
    await shot(page, 'popup-' + id, sheet);
    await page.evaluate(() => window.UI.closeSheet());
  }
  expect(missing).toEqual([]);
  expect(errors).toEqual([]);
});

test('Aad and Chris, Widestance: their attacks work by tapping', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  const log = () => page.evaluate(() => window.__bench.st.g.log.map((l) => l.text).join('\n'));

  /* Sleuteltje Bijmaken: pick Dumbbells from the deck, then the Benched Mosje. */
  await setBoard(page, { active: 'aad-master-key', energy: ['energy-creative'], bench: ['fps-coert'], hand: [], deck: ['energy-physical', 'dumbbells', 'koksmes'] });
  await ability(page, 'aad-master-key', 'sleuteltje');
  await skipPopups(page);
  await expect(page.locator('#layer h2')).toHaveText('Sleuteltje Bijmaken');
  await shot(page, 'sleuteltje-tool', page);
  await page.locator('#layer [data-do=pick][data-uid="d1-dumbbells"]').click();
  await expect(page.locator('#layer')).toContainText('Pick the Mosje that gets the tool');
  await shot(page, 'sleuteltje-mosje', page);
  await page.locator('#layer [data-do=pick][data-uid="b-fps-coert"]').click();
  await skipPopups(page);
  expect(await log()).toContain('Sleuteltje Bijmaken: Dumbbells from the deck onto FPS Coert.');

  /* Op Slot. */
  await setBoard(page, { active: 'aad-master-key', energy: ['energy-creative', 'energy-creative', 'energy-creative'], bench: ['gandoe-destroyer'], hand: [] });
  await expect(page.locator('#app [data-do=attack][data-i="0"]')).toContainText('90');   // 50 + Gandoe 20 + weak 20 (Jeffrey)
  await page.locator('#app [data-do=attack][data-i="0"]').click();
  await skipPopups(page);
  expect(await log()).toMatch(/Op Slot: .* can’t play Snelle/);

  /* Stepchart (Widestance): no dice, pick the new order. */
  await setBoard(page, { active: 'chris-widestance', energy: ['energy-physical'], hand: [], deck: ['energy-physical', 'dumbbells', 'koksmes', 'mouse'] });
  await ability(page, 'chris-widestance', 'stepchart');
  await skipPopups(page);
  await expect(page.locator('#layer h2')).toHaveText('Stepchart');
  await shot(page, 'stepchart', page);
  await page.locator('#layer [data-do=pick][data-uid="d2-koksmes"]').click();
  await page.locator('#layer [data-do=pick][data-uid="d1-dumbbells"]').click();
  await skipPopups(page);
  const top = await page.evaluate(() => window.__bench.st.g.players[0].deck.slice(0, 3).map((c) => c.id));
  expect(top.slice(0, 2)).toEqual(['koksmes', 'dumbbells']);

  /* Full Combo. */
  await setBoard(page, { active: 'chris-widestance', energy: ['energy-physical', 'energy-physical'], hand: [] });
  await page.locator('#app [data-do=attack][data-i="0"]').click();
  await skipPopups(page);
  expect(await log()).toMatch(/Full Combo dice: [\d ·]+\./);   // up to 5 dice; stops early on a 3 or lower
  expect(errors).toEqual([]);
});
