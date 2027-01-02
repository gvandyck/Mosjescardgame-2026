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
    s.place = null; s.places = [null, null];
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
      await board(page, { active: { id: 'aad-master-key', energy: ['turblow', 'energy-creative'] }, bench: [{ id: 'chris-beatmaker', energy: ['energy-creative'] }], hand: ['warm-kannetje-melk'] });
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
    test('an ability from de Bank: Checklist draws 2 and the button says it is used', async ({ page }) => {
      await board(page, { active: { id: 'chris-beatmaker', energy: ['energy-creative'] }, bench: [{ id: 'flightsim-coert', energy: ['energy-digital'] }], hand: [], deck: ['gym', 'mouse', 'koksmes'] });
      /* Desktop: the button is in the attack panel. Phone: in the Mosje's pop-up. */
      const open = async () => { if (size === 'phone') await page.locator('#app [data-mos="meb0"]').click(); };
      const btn = page.locator((size === 'phone' ? '#layer' : '#app') + ' [data-do=ability][data-key=checklist]');
      await open();
      await expect(btn).toContainText('Checklist');
      await shot(page, size + '-checklist');
      await btn.click();
      expect(await game(page, () => window.UI.st.g.players[0].hand.map((c) => c.id))).toEqual(['gym', 'mouse']);
      await skip(page);
      await open();
      await expect(btn).toBeDisabled();
      await expect(btn).toContainText('Already used this turn');
    });
    test('Gandoe, The Cloude Wizard: pay 1 of his Energy, pick a Place, and it destroys theirs', async ({ page }) => {
      await board(page, { active: { id: 'gandoe-cloude-wizard', energy: ['energy-digital', 'energy-physical'] }, hand: [], deck: ['gym', 'mouse', 'de-box', 'woonkamer', 'energy-digital'] });
      await page.evaluate(() => { const s = window.UI.st.g; s.place = { uid: 'pl', id: 'arcade', owner: 1 }; s.players[1].discard = []; window.UI.render(); });
      if (size === 'phone') await page.locator('#app [data-mos="me"]').click();
      const btn = page.locator((size === 'phone' ? '#layer' : '#app') + ' [data-do=ability][data-key=place-from-deck]');
      await expect(btn).toContainText('Place from your deck');
      await shot(page, size + '-cloude-button');
      await btn.click();
      await page.locator('#layer .paypip[data-uid="mee1"]').click();
      await shot(page, size + '-cloude-pay');
      await page.locator('#layer [data-do=ok]').click();
      await skip(page);
      await expect(page.locator('#layer .pickbtn')).toHaveCount(3);
      await shot(page, size + '-cloude-pick');
      await page.locator('#layer .pickbtn[data-uid="med2"]').click();
      await shot(page, size + '-cloude-done');
      expect(await game(page, () => { const s = window.UI.st.g; return [window.MosjesEngine.placeOf(s, 0).id, s.players[1].discard.map((c) => c.id), s.players[0].active.energy.map((e) => e.id)]; }))
        .toEqual(['de-box', ['arcade'], ['energy-digital']]);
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
    test('Minimap: look at the top card and put it on the bottom, once each turn', async ({ page }) => {
      await board(page, { active: { id: 'fps-west', energy: ['energy-digital'], tools: ['minimap'] }, bench: [{ id: 'fps-coert' }], hand: [], deck: ['gym', 'mouse', 'woonkamer'] });
      const btn = page.locator((size === 'phone' ? '#layer' : '#app') + ' [data-do=ability][data-key=minimap]');
      if (size === 'phone') await page.locator('#app [data-mos="me"]').click();
      await expect(btn).toContainText('Minimap');
      await shot(page, size + '-minimap-button');
      await btn.click();
      await expect(page.locator('#layer .pickbtn')).toHaveCount(1);
      await expect(page.locator('#layer')).toContainText('The top card of your deck');
      await expect(page.locator('#layer [data-do=none]')).toHaveText('Leave it on top');
      await shot(page, size + '-minimap');
      await page.locator('#layer .pickbtn').click();
      await expect.poll(() => game(page, () => window.UI.st.g.players[0].deck.map((c) => c.id))).toEqual(['mouse', 'woonkamer', 'gym']);
      await skip(page);
      if (size === 'phone') await page.locator('#app [data-mos="me"]').click();
      await expect(btn).toBeDisabled();
    });
    test('Sniper: FPS West picks their Mosje on de Bank for 40 with Flank', async ({ page }) => {
      await board(page, { active: { id: 'fps-west', energy: ['energy-digital', 'energy-digital'], tools: ['sniper'] } }, { bench: [{ id: 'ming-natural' }, { id: 'gandoe-destroyer' }] });
      expect(await page.evaluate(() => window.MosjesEngine.BENCH_HIT.Flank(window.UI.st.g, 0))).toBe(40);
      await page.evaluate(() => window.UI.flow.attack(0));
      await expect(page.locator('body')).toContainText('Flank: pick their Mosje on de Bank (40 damage)');
      await shot(page, size + '-sniper');
      await page.locator('#app [data-mos="opb1"]').click();
      await expect.poll(() => game(page, () => window.UI.st.g.players[1].bench.map((m) => m.damage))).toEqual([0, 40]);
    });
    test('Hart van Goud heals Michelle and asks nothing', async ({ page }) => {
      await board(page, { active: { id: 'michelle-iron-tuk', damage: 50 }, bench: [{ id: 'gandoe-destroyer', damage: 60 }], hand: ['hart-van-goud'] });
      await page.evaluate(() => window.UI.dispatch({ type: 'attach', uid: 'meh0', target: 'me' }));
      await skip(page);
      expect(await game(page, () => { const p = window.UI.st.g.players[0]; return [p.active.damage, ...p.bench.map((m) => m.damage)]; })).toEqual([10, 60]);
      await page.locator('#app [data-mos="me"]').click();
      await expect(page.locator('#layer')).toContainText('Takes 20 less damage from attacks');
      await shot(page, size + '-hart');
    });
    test('Shadowboxen: his attacks show one Energy less', async ({ page }) => {
      await board(page, { active: { id: 'gandoe-destroyer', energy: ['energy-physical', 'shadowboxen'] } });
      const atk = (i) => page.locator('#app [data-do=attack][data-i="' + i + '"]');
      await expect(atk(0)).toBeEnabled(); await expect(atk(1)).toBeEnabled();
      expect([await atk(0).locator('.pips > *').count(), await atk(1).locator('.pips > *').count()]).toEqual([0, 2]);
      await shot(page, size + '-shadowboxen');
    });
    test('the FPS duo: Airdrop asks for a tool, Perfect Shot for their Mosje on de Bank', async ({ page }) => {
      await board(page, { active: { id: 'fps-west', energy: ['energy-digital'] }, bench: [{ id: 'fps-coert' }], hand: ['airdrop', 'perfect-shot'], deck: ['glock-18c', 'red-rebel', 'energy-digital'] }, { bench: [{ id: 'ming-natural' }, { id: 'gandoe-destroyer' }] });
      await page.evaluate(() => window.UI.dispatch({ type: 'attach', uid: 'meh0', target: 'meb0' }));
      await skip(page);
      await expect(page.locator('#layer .panel')).toContainText('Pick a tool from your deck');
      await shot(page, size + '-airdrop');
      await page.locator('#layer [data-do=pick][data-uid=med0]').click();
      expect(await game(page, () => window.UI.st.g.players[0].hand.map((c) => c.id).sort())).toEqual(['glock-18c', 'perfect-shot']);
      await skip(page);
      await page.evaluate(() => window.UI.dispatch({ type: 'attach', uid: 'meh1', target: 'me' }));
      await skip(page);
      await expect(page.locator('#layer .panel')).toContainText('It takes 30 damage');
      await shot(page, size + '-perfect-shot');
      await page.locator('#layer [data-do=pick][data-uid=opb1]').click();
      expect(await game(page, () => window.UI.st.g.players[1].bench.map((m) => m.damage))).toEqual([0, 30]);
    });
    test('a tool on The Strongman is free, on another Mosje it asks for its Energy', async ({ page }) => {
      const me = { active: { id: 'jeffrey-strongman', energy: ['energy-physical'] }, bench: [{ id: 'gandoe-destroyer', energy: ['energy-physical', 'energy-digital'] }], hand: ['boxing-gloves', 'boxing-gloves'] };
      await board(page, me);
      await page.evaluate(() => window.UI.flow.playHand('meh0'));
      await page.locator('#app [data-mos="me"]').click();
      expect(await game(page, () => { const a = window.UI.st.g.players[0]; return [a.active.tools.length, a.active.energy.length, a.bench[0].energy.length]; })).toEqual([1, 1, 2]);
      await skip(page);
      await page.evaluate(() => window.UI.flow.playHand('meh1'));
      await page.locator('#app [data-mos="meb0"]').click();
      await expect(page.locator('#layer .paypip').first()).toBeVisible();
    });
    test('Circuit Zandvoort: a West switches out and in again for free', async ({ page }) => {
      await board(page, { active: { id: 'parkour-west' }, bench: [{ id: 'gandoe-destroyer' }], hand: [] });
      await page.evaluate(() => { const UI = window.UI; UI.st.g.place = { uid: 'pl', id: 'circuit-zandvoort', owner: 0 }; UI.render(); });
      const btn = page.locator('#app [data-do=retreat]').first();
      const active = () => game(page, () => window.UI.st.g.players[0].active.id);
      await expect(btn).toContainText('Switch · free (Circuit Zandvoort)');
      await shot(page, size + '-circuit');
      await btn.click(); await page.locator('#app [data-mos="meb0"]').click(); await skip(page);
      expect(await active()).toBe('gandoe-destroyer');
      await btn.click(); await page.locator('#app [data-mos="me"]').click(); await skip(page);
      expect(await active()).toBe('parkour-west');
    });
    test('the Tarkovia maps: a card opens with its own picture, and an FPS Mosje shows what he brought back', async ({ page }) => {
      await board(page, { active: { id: 'fps-west', energy: ['energy-digital'] }, hand: ['tarkovia', 'tarkovia-woods', 'tarkovia-icebreaker', 'tarkovia-labs'] });
      const src = (uid) => page.locator('#app .handbtn[data-uid="' + uid + '"] .art img').first().evaluate((i) => decodeURIComponent(i.src).split('/').pop());
      expect([await src('meh0'), await src('meh1'), await src('meh2'), await src('meh3')]).toEqual(['Tarkovia Factory.webp', 'Tarkovia Woods.webp', 'Tarkovia Icebreaker.webp', 'Tarkovia Labs.webp']);
      await page.evaluate(() => { window.UI.flow.playHand('meh1'); });
      await skip(page);
      expect(await game(page, () => { const p = window.UI.st.g.place; return p && p.id; })).toBe('tarkovia-woods');
      await page.evaluate(() => { const s = window.UI.st.g; s.players[0].active.woods = 2; s.players[0].active.raids = 1; s.players[0].active.ice = 1; window.UI.render(); window.UI.inspectMos('me'); });
      await expect(page.locator('#layer')).toContainText('Takes 20 less damage from attacks');
      await expect(page.locator('#layer')).toContainText('Attacks do +20');
      await expect(page.locator('#layer')).toContainText('it takes another 10 less from attacks');
      await expect(page.locator('#layer')).toContainText('+20 HP (130 HP)');
      await shot(page, size + '-tarkovia');
    });
    test('Glock 18C: attached by hand, FPS Coert does 90 with Rush B', async ({ page }) => {
      await board(page, { active: { id: 'fps-coert', energy: ['energy-digital', 'energy-digital', 'energy-digital', 'energy-digital'] }, hand: ['glock-18c'] });
      await page.evaluate(() => window.UI.dispatch({ type: 'play', uid: 'meh0', target: 'me', pay: [window.UI.st.g.players[0].active.energy[0].uid] }));
      await skip(page);
      expect(await game(page, () => { const g = window.UI.st.g, a = g.players[0].active; return [a.tools.map((t) => t.id), window.MosjesEngine.calcAttack(g, a, g.players[1].active, 0).parts.slice(0, 2)]; })).toEqual([['glock-18c'], [['Rush B', 60], ['Glock 18C', 30]]]);
      await page.evaluate(() => window.UI.inspectMos('me'));
      await shot(page, size + '-glock');
    });
    test('AS Val: +20 and no Snelle against his attack', async ({ page }) => {
      await board(page, { active: { id: 'fps-coert', energy: ['energy-digital', 'energy-digital', 'energy-digital'], tools: ['as-val'] } }, { hand: ['protector'], active: { id: 'jeffrey-strongman', energy: ['energy-physical', 'energy-physical'] } });
      await page.evaluate(() => window.UI.inspectMos('me'));
      await expect(page.locator('#layer')).toContainText("can't play Snelle while he attacks");
      await shot(page, size + '-as-val');
      await page.evaluate(() => { window.UI.closeSheet(); window.UI.dispatch({ type: 'attack', index: 0 }); });
      await skip(page);
      expect(await game(page, () => { const m = window.UI.st.g.players[1].active; return m.damage; })).toBe(80);
    });
    test('Ginyu Scam: after their attack, the damage of both Actives trades places', async ({ page }) => {
      await board(page, { active: { id: 'alyssa-bulldozer', energy: ['energy-physical', 'energy-physical'], damage: 40 }, hand: ['ginyu-scam'] }, { active: { id: 'jeffrey-strongman', energy: ['energy-physical', 'energy-physical', 'energy-physical'], damage: 10 } });
      const before = await game(page, () => { const U = window.UI, E = window.MosjesEngine; U.st.g.current = 1; U.st.g = E.apply(U.st.g, { type: 'attack', index: 0 }); U.render(); U.reactSheet(); return U.st.g.players.map((p) => p.active.damage); });
      expect(before[0]).toBeGreaterThan(40);
      await expect(page.locator('#layer')).toContainText('With Ginyu Scam:');
      await shot(page, size + '-ginyu-ask');
      await page.locator('#layer [data-do=use]').click();
      const ok = page.locator('#layer [data-do=ok]');
      if (await ok.count()) { await shot(page, size + '-ginyu-pay'); if (await ok.isDisabled()) await page.locator('#layer .paypip').first().click(); await ok.click(); }
      await shot(page, size + '-ginyu-popup');
      await skip(page);
      expect(await game(page, () => window.UI.st.g.players.map((p) => p.active.damage))).toEqual([before[1], before[0]]);
      await shot(page, size + '-ginyu-after');
    });
    test('Lichten Aan!: you see their hand, and the board says how long they can’t attack', async ({ page }) => {
      const P = 'energy-physical', foe = { active: { id: 'jeffrey-strongman', energy: [P, P, P] }, bench: [{ id: 'gandoe-destroyer' }], hand: ['gym', 'mouse', 'koksmes'] };
      await board(page, { active: { id: 'alyssa-bulldozer', energy: [P, P, P] }, hand: ['lichten-aan'] }, foe);
      await page.evaluate(() => { window.UI.flow.playHand('meh0'); });
      const play = page.locator('#layer [data-do=play]');
      if (await play.count()) await play.click();
      await skip(page);
      await expect(page.locator('#layer')).toContainText('Their hand.');
      for (const name of ['Gym', 'Mouse', 'Koksmes']) await expect(page.locator('#layer')).toContainText(name);
      await shot(page, size + '-lights-hand');
      await page.locator('#layer button').last().click();
      await skip(page);
      const note = page.locator('#app .lasting');
      await expect(note).toContainText('can’t attack (3 left)');
      const fits = await note.evaluate((n) => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
      expect(fits).toBe(true);
      await shot(page, size + '-lights-board');
      expect(await game(page, () => { const E = window.MosjesEngine, s = E.apply(window.UI.st.g, { type: 'endTurn' }); return E.attackInfo(s, 1).map((x) => x.reason); }))
        .toEqual(expect.arrayContaining(['Lichten Aan!: can’t attack this turn']));
    });
    test('Red Rebel: attached by hand, it hits back', async ({ page }) => {
      await board(page, { active: { id: 'fps-west', energy: ['energy-digital'] }, bench: [{ id: 'fps-coert' }], hand: ['red-rebel'] });
      await page.evaluate(() => { window.UI.flow.playHand('meh0'); });
      await page.locator('#app [data-mos="me"]').click(); await skip(page);
      expect(await game(page, () => { const g = window.UI.st.g; return [g.players[0].active.tools.map((t) => t.id)]; })).toEqual([['red-rebel']]);
      await page.evaluate(() => window.UI.inspectMos('me'));
      await expect(page.locator('#layer')).toContainText('put 30 damage on the attacking Mosje');
      await shot(page, size + '-red-rebel');
    });
    test('Elites: attached by hand, every attack can be used this turn', async ({ page }) => {
      await board(page, { active: { id: 'ming-natural' }, hand: ['elites'] });
      await page.evaluate(() => { window.UI.flow.playHand('meh0'); });
      await page.locator('#app [data-mos="me"]').click(); await skip(page);
      await expect(page.locator('#app [data-do=attack][data-i="1"]')).toBeEnabled();   // C** with one card
      await shot(page, size + '-elites-battle');
      await page.evaluate(() => window.UI.inspectMos('me'));
      await expect(page.locator('#layer')).toContainText('Can use any of its attacks this turn');
      await shot(page, size + '-elites-detail');
    });
    test('Elites: last in the Collection, #1337, with the Top Tier label', async ({ page }) => {
      await page.goto('/prototypes/bench-v2/index.html?local');
      await page.evaluate(() => {
        const S = window.MosjesSave; S.reset(); S.create('Tester');
        S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 't', at: 0 }; ['protector', 'elites', 'hospitality-awards', 'instant-dining'].forEach((id) => window.MosjesCopies.add(p, id, id === 'elites' ? 'coderegen' : 'holo')); });
      });
      await page.goto('/prototypes/bench-v2/index.html?local#collection');
      const cell = page.locator('#screen .cell').last();
      await cell.scrollIntoViewIfNeeded();
      await expect(cell).toContainText(/1337.*#1337/s);
      await expect(cell.locator('.top-tier')).toHaveText('Top Tier');
      await shot(page, size + '-elites-collection');
      await cell.locator('button').first().click(); await page.waitForTimeout(1500);
      /* The Elite foil and the gold code in the name are drawn, move, and stand still with Animations off. */
      const mc = page.locator('.coll-view-card .mc.fin-coderegen').first();
      const sum = (sel) => mc.locator(sel).evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n = (n * 31 + d[i] + d[i + 3]) % 1000003; return n; });
      await page.evaluate(() => { delete document.documentElement.dataset.anim; document.dispatchEvent(new Event('pointermove')); });   // Animations on
      const code = await sum('canvas.codename'), foil = await sum('canvas.fxc');
      expect(code).toBeGreaterThan(0); expect(foil).toBeGreaterThan(0);
      await expect.poll(() => sum('canvas.codename')).not.toBe(code);
      await shot(page, size + '-elites-viewer');
      await page.evaluate(() => { document.documentElement.dataset.anim = 'off'; }); await page.waitForTimeout(400);
      const still = await sum('canvas.codename'); await page.waitForTimeout(500);
      expect(await sum('canvas.codename')).toBe(still);
      /* 13:37 in Amsterdam: the huge 1337 lights up and the picture round it goes darker, until 13:38, and never with Animations off. */
      const at = (min) => page.evaluate((m) => { const real = window.__now || (window.__now = Date.now.bind(Date)), d = Date.UTC(2027, 0, 1, 12, m, 10) - real(); Date.now = () => real() + d; }, min);
      const light = () => mc.locator('canvas.fxc').evaluate((c) => { const h = c.height, d = c.getContext('2d').getImageData(0, Math.round(h * .55), c.width, Math.round(h * .15)).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i]; return n / d.length; });
      await at(37); await page.waitForTimeout(400); const off = await sum('canvas.fxc'); await page.waitForTimeout(300); expect(await sum('canvas.fxc')).toBe(off);
      await at(36); await page.evaluate(() => { delete document.documentElement.dataset.anim; document.dispatchEvent(new Event('pointermove')); }); await page.waitForTimeout(800);
      const plain = await light();
      await at(37); await expect.poll(light, { timeout: 15000 }).toBeLessThan(plain * .8);
      await page.waitForTimeout(2500); await shot(page, size + '-1337-moment');
      await at(38); await expect.poll(light, { timeout: 15000 }).toBeGreaterThan(plain * .92);
    });
    test('Elites: The Protector in the code rain has no 1337 in it, and 1337 also comes as Holo', async ({ page }) => {
      await page.goto('/prototypes/bench-v2/index.html?local');
      await page.evaluate(() => {
        const S = window.MosjesSave; S.reset(); S.create('Tester');
        S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 't', at: 0 }; window.MosjesCopies.add(p, 'protector', 'coderegen'); window.MosjesCopies.add(p, 'elites', 'holo'); });
      });
      for (const [i, id, fin] of [[0, 'protector', 'coderegen'], [1, 'elites', 'holo']]) {
        await page.goto('/prototypes/bench-v2/index.html?local=' + i + '#collection');
        const cell = page.locator('#screen .cell').filter({ has: page.locator('.top-tier') })[i ? 'last' : 'first']();
        await cell.scrollIntoViewIfNeeded(); await cell.locator('button').first().click();
        const mc = page.locator('.coll-view-card .mc.fin-' + fin).first(); await expect(mc).toBeVisible(); await page.waitForTimeout(1500);
        await expect(mc.locator('canvas.codename')).toHaveCount(0);
        await expect(mc.locator('canvas.fxc[data-fx="coderegen"]')).toHaveCount(i ? 0 : 1);
        await expect(mc.locator('[data-codename]')).toHaveCount(0);
        await shot(page, size + '-' + id + '-' + fin);
      }
    });
    test('Elites: both Top Tier cards come in every foil but Common (Gandalf, 1 Jan 2027)', async ({ page }) => {
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto('/prototypes/bench-v2/index.html?local');
      const all = ['holo', 'woozy', 'grinna', 'confetti', 'wavey', 'dubbel', 'coderegen'];
      const r = await page.evaluate((list) => ['protector', 'elites'].map((id) => {
        const d = window.MOSJES_DECK.cards.find((c) => c.id === id);
        return [d.foils.join(), list.every((f) => window.MosjesCards.renderCard(d, { art: window.UI.art(d), width: '200px', finish: f }).includes('fin-' + f))];
      }), all);
      expect(r).toEqual([[all.join(), true], [all.join(), true]]);
      await page.evaluate((list) => {
        const S = window.MosjesSave; S.reset(); S.create('Tester');
        S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 't', at: 0 }; list.forEach((f) => window.MosjesCopies.add(p, 'elites', f)); });
      }, all);
      await page.goto('/prototypes/bench-v2/index.html?local=2#collection');
      const cell = page.locator('#screen .cell').last(); await cell.scrollIntoViewIfNeeded(); await cell.locator('button').first().click();
      await expect(page.locator('.coll-view-card .mc.fin-coderegen').first()).toBeVisible();   // the best foil is on top
      await expect(page.locator('body')).toContainText('You own 7 copies');
      await shot(page, size + '-elites-all-foils');
      expect(errors).toEqual([]);
    });
    test('Instant Dining: played by hand, Ming hits 30 harder', async ({ page }) => {
      await board(page, { active: { id: 'ming-natural', energy: ['energy-creative'] }, hand: ['instant-dining'] });
      const hit = () => game(page, () => { const g = window.UI.st.g; return window.MosjesEngine.calcAttack(g, g.players[0].active, g.players[1].active, 0).total; });
      const before = await hit();
      await page.evaluate(() => { window.UI.flow.playHand('meh0'); });
      await skip(page);
      expect(await game(page, () => { const p = window.UI.st.g.place; return p && p.id; })).toBe('instant-dining');
      expect(await hit()).toBe(before + 30);
      await expect.poll(() => page.locator('#app').evaluate((el) => [...el.querySelectorAll('img')].some((i) => /instant.dining/i.test(decodeURIComponent(i.src)) && i.naturalWidth > 0))).toBe(true);
      await shot(page, size + '-instant-dining');
    });
    test('De Belt: only The Destroyer gets the tool, so nothing is asked', async ({ page }) => {
      await board(page, { active: { id: 'cless-grinder', energy: ['energy-digital', 'energy-digital'] }, bench: [{ id: 'ming-natural' }, { id: 'gandoe-destroyer' }], hand: ['de-belt'] }, { active: { id: 'jeffrey-strongman', tools: ['koksmes'] } });
      await page.evaluate(() => { window.UI.flow.playHand('meh0'); });
      await page.locator('#app [data-mos="op"]').click(); await skip(page);
      expect(await game(page, () => window.MosjesEngine.mosjesOf(window.UI.st.g.players[0]).map((m) => m.tools.length))).toEqual([0, 0, 1]);
    });
    test('Hospitality Awards: attached by hand, Ming hits 30 harder with a Place in play', async ({ page }) => {
      await board(page, { active: { id: 'ming-natural', energy: ['energy-creative'] }, hand: ['hospitality-awards'] });
      await page.evaluate(() => { window.UI.st.g.place = { uid: 'pl', id: 'instant-dining', owner: 0 }; window.UI.render(); window.UI.flow.playHand('meh0'); });
      await page.locator('#app [data-mos="me"]').click(); await skip(page);
      expect(await game(page, () => { const g = window.UI.st.g; return window.MosjesEngine.calcAttack(g, g.players[0].active, g.players[1].active, 0).parts.map((p) => p[0]); })).toContain('Hospitality Awards');
      await page.evaluate(() => window.UI.inspectMos('me'));
      await expect(page.locator('#layer')).toContainText('Attacks do +30');
      await expect(page.locator('#layer')).toContainText('Hospitality Awards');
      await shot(page, size + '-hospitality-awards');
    });
    test('Bong Hit Demolition: pick an Energy or a tool', async ({ page }) => {
      await board(page, { active: { id: 'alyssa-bulldozer', energy: ['energy-physical'] }, hand: ['bong-hit-demolition'] }, { active: { id: 'jeffrey-strongman', energy: ['energy-physical', 'energy-digital'], tools: ['koksmes'] } });
      await page.evaluate(() => window.UI.flow.playHand('meh0'));
      await page.locator('#app [data-mos="op"]').click();
      await expect(page.locator('#layer h2')).toHaveText('Bong Hit Demolition: which card?');
      await shot(page, size + '-bong-hit');
      await page.locator('#layer .pickbtn[data-uid="ope1"]').click();
      expect(await game(page, () => { const a = window.UI.st.g.players[1].active; return [a.energy.map((e) => e.id), a.tools.length]; })).toEqual([['energy-physical'], 1]);
    });
  });
});
