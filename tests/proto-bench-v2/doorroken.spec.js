// Bench v2 "Doorroken" (Gandalf, 20 Dec 2026): Dikke Jonko → Affoe → Straffoe in the real game screen at 1920x1080:
// tap the card (its face shows the new text), play it, pick one of your Mosjes, pay, pick the next stage from the deck.
// Then the three in a pack reveal. Run: BENCH_PORT=5693 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs doorroken   (SHOT_DIR=... for pictures)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOT = process.env.SHOT_DIR;
const shot = async (page, name) => { if (SHOT) await page.screenshot({ path: SHOT + '/' + name + '.png' }); };

test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

/* A vs-bot game at our turn 3+: a hurt Ming with 3 Energy, a hurt Jeffrey on de Bank, Dikke Jonko in hand,
   an Affoe and a Straffoe in the deck. */
async function setUp(page) {
  await page.goto(URL);
  await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('doorroken', 'bot');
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
    p0.hand = [{ uid: 'jonko', id: 'dikke-jonko' }, { uid: 'extra', id: 'gym' }];
    p0.deck = ['energy-creative', 'affoe', 'energy-creative', 'straffoe', 'energy-creative'].map((id, i) => ({ uid: 'd' + i, id }));
    p0.active = Object.assign(E.toPlay({ uid: 'ming', id: 'ming-natural' }), { damage: 70 });
    p0.active.energy = [1, 2, 3].map((n) => ({ uid: 'e' + n, id: 'energy-creative' }));
    p0.bench = [Object.assign(E.toPlay({ uid: 'jef', id: 'jeffrey-strongman' }), { damage: 70 })];
    opp.active = E.toPlay({ uid: 'oa', id: 'jeffrey-strongman' });
    opp.bench = []; opp.hand = [];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  });
  await skipPopups(page);
}
const state = (page) => page.evaluate(() => {
  const s = window.__bench.st.g, p = s.players[0];
  return { ming: p.active.damage, jef: p.bench[0].damage, hand: p.hand.map((c) => c.id), deck: p.deck.length, oppDmg: s.players[1].active.damage };
});

/* Tap the hand card: the big card shows its text. Then Play, the target, the Energy to pay. */
async function playCard(page, uid, text, { target, pay = [], toss } = {}) {
  await page.locator('#app .handbtn[data-uid="' + uid + '"]').click();
  await expect(page.locator('#layer')).toContainText(text);
  await shot(page, 'inspect-' + uid);
  await page.locator('#layer [data-do=play]').click();
  if (target) await page.locator('#app .tile.target[data-mos="' + target + '"]').click();
  if (pay.length && await page.locator('#layer .paypip').count()) {   // one Energy left: the game pays it by itself
    for (const p of pay) await page.locator('#layer .paypip[data-uid="' + p + '"]').click();
    await page.locator('#layer [data-do=ok]').click();
  }
  if (toss) await page.locator('#layer .pickbtn[data-uid="' + toss + '"]').click();   // Dikke Jonko also costs 1 card (2 Jan 2027)
}
async function pickFromDeck(page, title) {
  await skipPopups(page);   // "X heals 40. Tap to continue" comes first
  await expect(page.locator('#layer')).toContainText(title);
  const picks = page.locator('#layer .pickbtn[data-do=pick]');
  await expect(picks).toHaveCount(1);   // only the next stage, not the Energy
  await shot(page, 'search-' + title.split(' ')[2].toLowerCase());
  await picks.first().click();
  await skipPopups(page);
}

test('the chain in one turn: Jonko heals 60 and finds Affoe, Affoe heals 20 and finds Straffoe, Straffoe rolls', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await setUp(page);

  await playCard(page, 'jonko', 'Search your deck for an Affoe', { target: 'jef', pay: ['e1'], toss: 'extra' });
  await pickFromDeck(page, 'Pick an Affoe from your deck');
  let st = await state(page);
  expect(st.jef).toBe(10);
  expect(st.hand).toEqual(['affoe']);

  const affoe = await page.evaluate(() => window.__bench.st.g.players[0].hand[0].uid);
  await playCard(page, affoe, 'Search your deck for a Straffoe', { target: 'ming', pay: ['e2'] });
  await pickFromDeck(page, 'Pick a Straffoe from your deck');
  st = await state(page);
  expect(st.ming).toBe(50);
  expect(st.hand).toEqual(['straffoe']);

  const straffoe = await page.evaluate(() => { window.__bench.E.die = () => 5; return window.__bench.st.g.players[0].hand[0].uid; });
  await playCard(page, straffoe, '4–6: remove 10 damage from one of your Mosjes', { target: 'ming' });
  await skipPopups(page);
  await expect.poll(async () => (await state(page)).ming).toBe(40);
  st = await state(page);
  expect(st.oppDmg).toBe(0);
  expect(st.hand).toEqual([]);
  await shot(page, 'chain-done');
  expect(errors).toEqual([]);
});

test('pack reveal: Dikke Jonko, Affoe (no picture yet) and Straffoe', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 1 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  await page.evaluate(() => { window.MosjesStore.roll = () => ['dikke-jonko', 'affoe', 'straffoe', 'energy-physical', 'energy-digital'].map((id) => ({ id, finish: 'normal' })); });
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('reveal');
  const cards = page.locator('#screen .rcard');
  for (let i = 0; i < 5; i++) await cards.nth(i).click();
  await expect.poll(() => page.locator('#screen').getAttribute('data-step')).toBe('summary');
  await expect(page.locator('#screen')).toContainText('Dikke Jonko');
  await expect(page.locator('#screen')).toContainText('Affoe');
  await expect(page.locator('#screen')).toContainText('Straffoe');
  await page.waitForTimeout(1500);   // let the last flip finish for the picture
  await shot(page, 'pack-reveal');
  expect(errors).toEqual([]);
});
