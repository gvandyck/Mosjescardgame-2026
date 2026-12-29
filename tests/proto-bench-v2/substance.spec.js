// Bench v2, the six Substance Piecies (7 Dec 2026) in the real game screen: tap the card, tap the target, see the result.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIX = ['larry-zegeltje', 'pot-of-weed', 'stripje-bennies', 'tikker', 'grammetje-pieter', 'sleutelpuntje'];

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

/* A vs-bot game at our turn 3+, with the six cards in hand, no Snelle on the other side and a hurt Active. */
async function setUp(page) {
  await page.goto(URL);
  const me = await page.evaluate((six) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('substance', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.phase === 'main' && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, p0 = s.players[0], opp = s.players[1];
    opp.hand = opp.hand.filter((c) => E.def(c).kind !== 'snelle');
    E.mosjesOf(opp).forEach((m) => { m.energy = []; });   // a big hit from the bot would end the game here
    s.place = null;
    p0.hand = six.map((id) => ({ uid: id, id })).concat([{ uid: 'spare', id: 'energy-digital' }]);
    p0.active.damage = 40;
    p0.active.energy = [{ uid: 'e1', id: 'energy-physical' }, { uid: 'e2', id: 'energy-physical' }];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
    return p0.active.uid;
  }, SIX);
  await skipPopups(page);
  return me;
}
const state = (page) => page.evaluate(() => {
  const s = window.__bench.st.g, p = s.players[0];
  return { turn: s.turn, damage: p.active && p.active.damage, hand: p.hand.map((c) => c.id), deck: p.deck.length };
});
async function playCard(page, id, target) {
  await page.locator('#app .handbtn[data-uid="' + id + '"]').click();
  await page.locator('#layer [data-do=play]').click();
  if (target) await page.locator('#app .tile.target[data-mos="' + target + '"]').click();
  await skipPopups(page);
}
const die = (page, n) => page.evaluate((v) => { window.__bench.E.die = () => v; }, n);

test('each Substance Piecie can be played by tapping and does what it says', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const me = await setUp(page);
  await page.screenshot({ path: test.info().outputPath('1-hand.png') });

  /* 19 Dec 2026: Grammetje Pieter, Larry and Stripje Bennies go onto the Mosje and work at the start of your next 3 turns. */
  let was = await state(page);
  await playCard(page, 'grammetje-pieter', me);
  await expect(page.locator('#app .tile[data-mos="' + me + '"] .subbadge')).toHaveText('3');
  await playCard(page, 'larry-zegeltje', me);
  await playCard(page, 'stripje-bennies', me);
  expect((await state(page)).damage).toBe(was.damage);   // nothing yet
  await page.screenshot({ path: test.info().outputPath('2-three-on-it.png') });

  was = await state(page);
  await playCard(page, 'pot-of-weed');
  if (await page.locator('#layer [data-do]').count()) {      // two Energy attached, 1 to pay: pick it
    await page.locator('#layer [data-uid="e1"]').first().click();
    const ok = page.locator('#layer [data-do=ok], #layer [data-do=confirm], #layer [data-do=pay]');
    if (await ok.count()) await ok.first().click();
    await skipPopups(page);
  }
  await expect.poll(async () => (await state(page)).deck).toBe(was.deck - 3);

  /* Tikker since 29 Dec 2026: you discard 1, the bot discards 1, you draw 1. */
  was = await state(page);
  const theirs = await page.evaluate(() => { const o = window.__bench.st.g.players[1]; if (!o.hand.length) o.hand.push({ uid: 'their-gym', id: 'gym' }); return o.hand.length; });
  await playCard(page, 'tikker');
  await expect(page.locator('#layer')).toContainText('Pick 1 card from your hand to discard.');
  await page.screenshot({ path: test.info().outputPath('2b-tikker.png') });
  await page.locator('#layer [data-uid="spare"]').first().click();
  const okay = page.locator('#layer [data-do=ok], #layer [data-do=confirm]');
  if (await okay.count()) await okay.first().click();
  await expect.poll(async () => { await skipPopups(page); return (await state(page)).deck; }).toBe(was.deck - 1);
  expect((await state(page)).hand).not.toContain('spare');
  expect(await page.evaluate(() => window.__bench.st.g.players[1].hand.length)).toBe(theirs - 1);

  await playCard(page, 'sleutelpuntje');
  await expect(page.locator('#app')).toContainText('then 20 dmg');
  await page.screenshot({ path: test.info().outputPath('3-after-playing.png') });
  was = await state(page);
  await page.evaluate(() => window.UI.dispatch({ type: 'endTurn' }));
  expect((await state(page)).damage).toBe(was.damage + 20);
  /* Back at our turn: each of the three works once (Larry and Grammetje roll), then 2 turns are left. */
  await page.evaluate(() => { window.__bench.E.die = () => 6; });
  await expect.poll(async () => { await skipPopups(page); return page.evaluate(() => { const s = window.__bench.st.g; return s.current === 0 && s.phase === 'main' && !s.flow ? s.log.map((l) => l.text).join('\n') : ''; }); }, { timeout: 30000 })
    .toMatch(/Larry die: 6[\s\S]*Stripje Bennies: |Stripje Bennies: [\s\S]*Larry die: 6/);
  await skipPopups(page);
  await expect(page.locator('#app .tile[data-mos="' + me + '"] .subbadge')).toHaveText('2');
  expect(errors).toEqual([]);
});

test('Sloepoe on its own: the tile stays readable', async ({ page }) => {
  await setUp(page);
  await playCard(page, 'sleutelpuntje');
  await expect(page.locator('#app')).toContainText('+60, then 20 dmg');   // 19 Dec: +60 (18 Dec: +90)
  await page.screenshot({ path: test.info().outputPath('sleutelpuntje.png') });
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
