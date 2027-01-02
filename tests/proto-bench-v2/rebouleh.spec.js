// Bench v2 Rebouleh in the real game screen (Gandalf, 5 Dec 2026): it used to put 10 damage on your own Mosje
// (the price for an extra Energy), which felt wrong for a Red Bull. Now it makes your Active hyper:
// attack twice this turn, then a sugar crash (no attacks during your next turn). Played by tapping, at Full HD.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

test('Rebouleh: tap it, attack twice in one turn, then the Active can’t attack during your next turn', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  /* Vs-bot game, played by the bot's choices (no attacks yet) up to our turn 3 or 4, then Rebouleh in hand and Energy to attack. */
  const setup = await page.evaluate(() => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start('rebouleh', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.phase === 'main' && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, me = s.players[s.current], opp = s.players[1 - s.current], d = E.def(me.active);
    const sym = { P: 'energy-physical', D: 'energy-digital', C: 'energy-creative' }, own = sym[d.type[0]];
    me.active.energy = d.attacks[0].cost.map((c, i) => ({ uid: 'en' + i, id: sym[c] || own }));
    me.hand.push({ uid: 'rb1', id: 'rebouleh' });
    opp.active.damage = 0; me.active.damage = 0;
    E.mosjesOf(opp).forEach((m) => { m.energy = []; });   // the bot can't hit hard next turn: this test is about the sugar crash, so the hyper Mosje has to live through it
    s.place = null; s.places = [null, null];   // no Gym: with +30 the second hit Knocks Out the bot's only Mosje and the game is over (24 Dec)
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
    return { p: s.current, turn: s.turn, uid: me.active.uid };
  });
  expect(setup.p).toBe(0);
  await skipPopups(page);
  const g = () => page.evaluate(() => { const s = window.__bench.st.g, E = window.__bench.E; return { current: s.current, turn: s.turn, phase: s.phase,
    oppDamage: s.players[1 - s.current].active ? s.players[1 - s.current].active.damage : null, myDamage: s.players[s.current].active.damage }; });

  await page.locator('#app .handbtn[data-uid="rb1"]').click();
  await expect(page.locator('#layer')).toContainText('attack twice');
  await page.locator('#layer [data-do=play]').click();
  await skipPopups(page);
  expect((await g()).myDamage).toBe(0);                       // no self-damage any more
  await expect(page.locator('#app')).toContainText('Attacks twice');
  await page.screenshot({ path: test.info().outputPath('rebouleh-hyper.png') });

  await page.locator('#app [data-do=attack][data-i="0"]').click();
  await skipPopups(page);
  const one = await g();
  expect(one.turn).toBe(setup.turn);                                    // still the same turn
  expect(one.oppDamage).toBeGreaterThan(0);
  await page.locator('#app [data-do=attack][data-i="0"]').click();
  await skipPopups(page);
  const two = await g();
  expect(two.turn).toBe(setup.turn + 1);                                    // the second attack ends the turn
  expect(await page.evaluate(() => { const s = window.__bench.st.g; return [s.phase, s.players[1].active.damage]; })).toEqual(['main', 2 * one.oppDamage]);   // both hits landed
  expect(errors).toEqual([]);

  /* The bot plays its turn; on our next turn the hyper Mosje has a sugar crash. */
  await expect.poll(async () => { await skipPopups(page); return page.evaluate(() => window.__bench.st.g.turn); }, { timeout: 60000 }).toBeGreaterThanOrEqual(setup.turn + 2);
  const crash = await page.evaluate((uid) => {
    const s = window.__bench.st.g, E = window.__bench.E, m = E.findMos(s, uid);
    return { crashOn: m && m.mos.crashOn, turn: s.turn, active: s.players[0].active && s.players[0].active.uid,
      reasons: E.attackInfo(s, 0).map((x) => x.reason) };
  }, setup.uid);
  expect(crash.crashOn).toBe(setup.turn + 2);
  if (crash.turn === setup.turn + 2 && crash.active === setup.uid) crash.reasons.forEach((r) => expect(r).toMatch(/Sugar crash|Not your turn/));
  await page.screenshot({ path: test.info().outputPath('rebouleh-crash.png') });
});
