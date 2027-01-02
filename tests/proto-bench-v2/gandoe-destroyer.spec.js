// Bench v2: Gandoe, The Destroyer's Gekke highkick in the real game screen (Gandalf, 20 Dec 2026). No more 1-turn cooldown:
// the attack discards 1 Energy from Gandoe instead, and he can use it again next turn if he still has P P + 1.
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
/* Play on to our next turn; the bot never attacks, so Gandoe stays put. */
const toOurTurn = (page, start) => page.evaluate((start) => {
  const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
  if (start) window.__bench.start('gandoe-destroyer', 'bot');
  for (let i = 0; i < 400; i++) {
    const s = UI.st.g;
    if (s.turn >= (start ? 3 : 2) && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
    UI.closeSheet();
    const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
    if (!UI.dispatch(a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
  }
  UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
}, start);

// The same for the other big hits (Gandalf, 20 Dec): Cless, The Grinder's Hoogste Level and Jeffrey, The Maple's Bossen.
const CARDS = [['gandoe-destroyer', 'energy-physical', 'Gekke highkick', 'Gandoe', 110], ['cless-grinder', 'energy-digital', 'Hoogste Level', 'Cless', 90], ['jeffrey-maple', 'energy-digital', 'Bossen', 'Jeffrey', 80]];
for (const [id, en, name, who, dmg] of CARDS) for (const [n, again] of [[4, true], [3, false]]) {
  test(name + ' with ' + n + ' Energy: ' + dmg + ' damage, discards 1, ' + (again ? 'can' : 'can’t') + ' use it next turn', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL);
    await toOurTurn(page, true);
    await page.evaluate(({ n, id, en, foe }) => {
      const UI = window.UI, E = window.__bench.E, s = UI.st.g, me = s.players[0], opp = s.players[1];
      me.active = E.toPlay({ uid: 'act-g', id });
      me.active.energy = Array.from({ length: n }, (_, i) => ({ uid: 'en' + i, id: en }));
      me.hand = []; me.bench = [];
      opp.active = E.toPlay({ uid: 'opp', id: foe }); opp.hand = [];
      UI.render(); UI.tick();
    }, { n, id, en, foe: id === 'gandoe-destroyer' ? 'jeffrey-maple' : 'ronald-master-chef' });   // a foe with HP to spare
    await skipPopups(page);
    const btn = page.locator('#app [data-do=attack][data-i="1"]');
    await expect(btn).toContainText(name);
    expect(await page.evaluate((id) => window.MOSJES_DECK.cards.find((c) => c.id === id).attacks[1].text, id)).toBe('Discard 1 Energy from this Mosje.');
    await btn.click();
    await skipPopups(page);
    const after = await page.evaluate(() => { const s = window.__bench.st.g; return { dmg: s.players[1].active.damage, en: s.players[0].active.energy.length, log: s.log.map((l) => l.text).join('\n') }; });
    expect(after.dmg).toBe(dmg);   // Gandoe 90 + weak 20 (Jeffrey, The Maple); the Digital ones hit Ronald, The Master Chef
    expect(after.en).toBe(n - 1);
    expect(after.log).toContain(name + ': ' + who);
    await toOurTurn(page, false);
    const st = await page.evaluate(() => { const s = window.__bench.st.g; return { mine: s.players[0].active.id, en: s.players[0].active.energy.length, lock: s.players[0].active.lock || null, ok: window.__bench.E.attackInfo(s, 0)[1].ok }; });
    expect(st.mine).toBe(id);
    expect(st.lock).toBeNull();
    expect(st.ok).toBe(again);
    if (again) {
      await page.locator('#app [data-do=attack][data-i="1"]').click();
      await skipPopups(page);
      expect(await page.evaluate(() => window.__bench.st.g.players[0].active.energy.length)).toBe(st.en - 1);
    }
    expect(errors).toEqual([]);
  });
}
