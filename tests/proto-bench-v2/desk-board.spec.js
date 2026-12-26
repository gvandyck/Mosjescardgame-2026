// Bench v2 desktop battle, "A + fanned hand" (Gandalf, 18 Dec 2026): docs/proto-bench-v2/BATTLE-FACE-OFF.md.
// Real game screen at 1920x1080 and 1366x768: nothing between the two Actives but the VS line, attacks next to your Active,
// the fanned hand with a lifted card, End turn bottom right, the log a closed drawer. Plus a full game vs the bot by clicks
// (a hand card is played from its pop-up's Play button, as on the phone).
// 24 Dec: every spot on the board is fixed (deck, Welloe pile and Place left of the Active), so the Actives' column lies
// 142 px right of the middle and cards are measured without their slight tilt (welloe-setup.js: flat).
import { test, expect } from '@playwright/test';
import { flat } from './welloe-setup.js';

const URL = '/prototypes/bench-v2/index.html?local';
const DESK = { isMobile: false, hasTouch: false, deviceScaleFactor: 1 };

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

/* A vs-bot game played by the bot's choices up to your turn `turn`, no attacks, then a known hand. */
async function midGame(page, seed, turn, hand) {
  await page.goto(URL);
  await page.evaluate(([seed, turn, hand]) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    window.__bench.start(seed, 'bot');
    for (let i = 0; i < 600; i++) {
      const s = UI.st.g;
      if (s.turn >= turn && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.current === 0 && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const me = UI.st.g.players[0];
    if (hand) me.hand = hand.map((id, i) => ({ uid: 'h' + i, id }));
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, [seed, turn, hand || null]);
  await skipPopups(page);
}
const box = (page, sel) => page.locator(sel).first().boundingBox();

for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe(w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, ...DESK });
    const k = Math.min(w / 1920, h / 1080);

    test('the layout: VS line only between the Actives, attacks next to yours, End turn bottom right, log closed', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await midGame(page, 'desk-fan', 5, ['energy-physical', 'energy-digital', 'energy-creative', 'kleine-taks', 'texas-pizza']);
      await expect(page.locator('#app.desk')).toBeVisible();
      for (const gone of ['.mid', '.banner', '.sidelog', '.sheet']) await expect(page.locator('#app ' + gone)).toHaveCount(0);
      await expect(page.locator('#app .ddrawer')).toHaveCount(0);   // the log is closed by default
      await expect(page.locator('#app .dlogtab')).toBeVisible();
      await expect(page.locator('#app [data-do=logOpen]')).toHaveCount(1);   // one Log opener: the edge tab (19 Dec)

      const them = await flat(page, '#app .dact.them .tile'), you = await flat(page, '#app .dact.you .tile'), vs = await box(page, '#app .dvs');
      const stage = await box(page, '#app .stage');
      expect(Math.abs((them.x + them.width / 2) - (stage.x + 1102 * k))).toBeLessThan(2);   // both Actives in one column, x 1004 to 1200 on the table
      expect(Math.abs(them.x - you.x)).toBeLessThan(1);
      expect(them.width).toBeCloseTo(196 * k, 0);
      expect(vs.y).toBeGreaterThanOrEqual(them.y + them.height - 1);
      expect(vs.y + vs.height).toBeLessThanOrEqual(you.y + 1);
      /* Nothing else in the band between the two Actives */
      const between = await page.evaluate(([x0, y0, x1, y1]) => Array.from(document.querySelectorAll('#app .stage *')).filter((el) => {
        const r = el.getBoundingClientRect();
        /* the damage circle on a card's corner sticks out of its card (23 Dec) */
        if (!r.width || !r.height || el.closest('.mats') || el.closest('.dvs') || el.closest('.dbench') || el.closest('.dside') || el.closest('.dplace') || el.closest('.dmgc')) return false;
        return r.left < x1 && r.right > x0 && r.top < y1 && r.bottom > y0 && !el.contains(document.querySelector('.dvs'));
      }).map((el) => el.className), [them.x, them.y + them.height + 1, them.x + them.width, you.y - 1]);
      expect(between).toEqual([]);

      const panel = await box(page, '#app .dattacks');
      expect(panel.x).toBeGreaterThan(you.x + you.width);           // attacks right next to your Active
      expect(panel.x - (you.x + you.width)).toBeCloseTo(32 * k, 0);
      /* The middle of the panel is level with the middle of your Active; a tall panel grows upward and never ends below y 800 (LAYOUT: mats) */
      expect(panel.y + panel.height).toBeCloseTo(Math.min(you.y + you.height / 2 + panel.height / 2, stage.y + 800 * k), 0);
      expect(panel.width).toBeCloseTo(420 * k, 0);
      await expect(page.locator('#app .dattacks [data-do=attack]').first()).toBeVisible();

      /* The resting hand covers neither your Active, the attacks panel nor the bottom corners */
      const hand = await page.evaluate(() => Array.from(document.querySelectorAll('#app .dcard')).map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right]; }));
      const corner = await box(page, '#app .dbl .dturn'), endB = await box(page, '#app [data-do=endTurn]');
      for (const [l, t, r] of hand) {
        expect(t).toBeGreaterThan(Math.max(you.y + you.height, panel.y + panel.height));
        expect(l).toBeGreaterThan(corner.x + corner.width);
        expect(r).toBeLessThan(endB.x);
      }
      const end = await box(page, '#app [data-do=endTurn]');
      expect(w - (end.x + end.width)).toBeCloseTo(32 * k, 0);
      expect(h - (end.y + end.height)).toBeCloseTo(32 * k, 0);
      expect(end.width).toBeCloseTo(260 * k, 0);
      await expect(page.locator('#app [data-do=endTurn]')).toBeEnabled();
      await expect(page.locator('#app .dbl .dturn')).toContainText('Your turn');

      const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight, document.getElementById('app').scrollTop]);
      expect(size).toEqual([w, h, 0]);
      expect(errors).toEqual([]);
    });

    test('the hand fans out along the bottom; a hovered card lifts straight up and its neighbours make room', async ({ page }) => {
      await midGame(page, 'desk-fan', 5, ['energy-physical', 'energy-digital', 'energy-creative', 'kleine-taks', 'texas-pizza']);
      await page.evaluate(() => window.__bench.anim('off'));   // no transition: read the end state at once
      const cards = page.locator('#app .dcard');
      await expect(cards).toHaveCount(5);
      const read = () => page.evaluate(() => Array.from(document.querySelectorAll('#app .dcard')).map((el) => {
        const r = el.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(el).transform);
        return { cx: r.left + r.width / 2, bottom: r.bottom, rot: Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI * 10) / 10, scale: Math.hypot(m.a, m.b), z: +getComputedStyle(el).zIndex };
      }));
      const rest = await read();
      expect(rest.map((c) => c.rot)).toEqual([-14, -7, 0, 7, 14]);
      expect(rest.map((c) => c.z)).toEqual([1, 2, 3, 4, 5]);
      rest.forEach((c) => expect(c.bottom).toBeGreaterThan(h));        // the bottoms run off the screen
      expect(Math.abs(rest[2].cx - w / 2)).toBeLessThan(2);

      await cards.nth(1).hover();
      const up = await read();
      expect(up[1].rot).toBe(0);
      expect(up[1].scale).toBeCloseTo(280 / 230, 2);                    // 230 → 280
      expect(up[1].z).toBe(100);
      expect(h - up[1].bottom).toBeCloseTo(6 * k, 0);                   // 6 px from the bottom edge
      expect(up[0].cx - rest[0].cx).toBeCloseTo(-52 * k, 0);           // neighbours slide 52 px apart
      expect(up[2].cx - rest[2].cx).toBeCloseTo(52 * k, 0);

      /* Keyboard: focus lifts the card */
      await page.mouse.move(5, 5);
      await cards.nth(3).focus();
      await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
      const kb = await read();
      expect(kb[3].rot).toBe(0);
      expect(kb[3].z).toBe(100);
    });

    test('a hand card: click opens its pop-up and Play is there (as on the phone); right-click too', async ({ page }) => {
      await midGame(page, 'desk-play', 5, ['energy-physical', 'energy-digital']);
      await page.evaluate(() => { window.UI.st.g.players[0].attached = false; window.UI.render(); });
      const card = page.locator('#app .dcard[data-uid=h0]');
      await card.click({ button: 'right' });
      await expect(page.locator('#layer .panel [data-do=play]')).toBeVisible();
      await page.locator('#layer [data-do=close]').click();
      await card.hover(); await card.click();
      await expect(page.locator('#layer .panel [data-do=play]')).toBeVisible();   // a click: the pop-up, nothing played yet
      expect(await page.evaluate(() => window.UI.st.g.players[0].attached)).toBe(false);
      await page.locator('#layer [data-do=play]').click();
      await expect(page.locator('#app .dturn.pick')).toContainText('Attach');      // the target prompt, bottom left
      await page.locator('#app .dact.you .tile').click();
      await skipPopups(page);
      expect(await page.evaluate(() => window.UI.st.g.players[0].attached)).toBe(true);
      const other = page.locator('#app .dcard[data-uid=h1]');
      await other.hover(); await other.click();                                    // second Energy this turn: the reason, no Play
      await expect(page.locator('#layer .panel .why')).toBeVisible();
      await expect(page.locator('#layer .panel [data-do=play]')).toHaveCount(0);
    });

    test('the log drawer: tab and button open it, filters, Esc closes; LAST TURN opens it at that turn', async ({ page }) => {
      await midGame(page, 'desk-log', 6);
      await page.locator('#app .dlogtab').click();
      const drawer = page.locator('#app .ddrawer');
      await expect(drawer).toBeVisible();
      const d = await drawer.boundingBox();
      expect(d.width).toBeCloseTo(360 * k, 0);
      expect(w - (d.x + d.width)).toBeLessThan(1);
      await expect(page.locator('#app .dscrim')).toBeVisible();
      await drawer.locator('[data-do=logFilter][data-v=them]').click();
      const mine = await page.evaluate(() => document.querySelectorAll('#app .ddrawer .dlog .me').length);
      expect(mine).toBe(0);
      await page.keyboard.press('Escape');
      await expect(drawer).toHaveCount(0);
      const chip = page.locator('#app .dlast');
      await expect(chip).toBeVisible();
      await expect(chip.locator('.dlast-k')).toHaveText(/last turn/i);
      const t = await chip.getAttribute('data-t');
      await chip.click();
      const head = page.locator('#app .ddrawer [data-turn="' + t + '"]');
      await expect(head).toBeVisible();
      await page.locator('#app .ddrawer [aria-label="Close the log"]').click();
      await expect(drawer).toHaveCount(0);
    });
  });
}

/* Gandalf, 18 Dec: "no truncated text anywhere". A long last turn: the chip shows what matters first, never cuts a name,
   never overflows, and ends with "+N more" (the log drawer has the rest). */
for (const [w, h] of [[1920, 1080], [1366, 768]]) {
  test.describe('LAST TURN chip ' + w + 'x' + h, () => {
    test.use({ viewport: { width: w, height: h }, ...DESK });
    test('a long last turn: attack and damage first, whole names only, "+N more", nothing cut or overflowing', async ({ page }) => {
      await midGame(page, 'desk-fan', 5);
      await page.evaluate(() => {
        const UI = window.UI, s = UI.st.g, opp = 1, t = s.turn - 1, add = (text, big) => s.log.push({ n: s.log.length, t, p: opp, text, big: !!big });
        s.log = s.log.filter((l) => l.t !== t);
        add('Turn ' + t + ': Bot', true);
        add('Bot attaches Digital Energy to Jeffrey.');
        add('Bot puts Jeffrey, The Maple Syrup Strongman Of The North on de Bank.');
        add('Bot puts Jantje jantje jantje..., The Endless Storyteller on de Bank.');
        add('Bot plays the Place Circuit Zandvoort.');
        add('Bot plays Broodje Döner Met Extra Knoflooksaus.');
        add('Bot plays Kleine Taks.');
        add('Bot retreats Coert and moves Gandoe, The Cloude Wizard Of Everything up.');
        add('Gandoe attacks with Ongevraagd Advies!');
        add('Ongevraagd Advies 50 + Koksmes 20 + weak 20 = 90 damage to Ronald.', true);
        add('Bot ends the turn.');
        UI.render();
      });
      const chip = page.locator('#app .dlast');
      await expect(chip).toBeVisible();
      await expect(chip).toContainText('Ongevraagd Advies');
      await expect(chip.locator('.dmg')).toHaveText('90');
      await expect(chip).toContainText(/\+\d+ more/);
      const r = await chip.evaluate((el) => {
        const all = [el, ...el.querySelectorAll('*')];
        return {
          overflow: el.scrollWidth - el.clientWidth,
          ellipsis: all.some((e) => getComputedStyle(e).textOverflow === 'ellipsis'),
          text: el.innerText,
          /* the highest things on the board are their deck and their Active */
          board: el.getBoundingClientRect().bottom <= Math.min(...Array.from(document.querySelectorAll('#app .dpiles.them .pile, #app .dact.them > *')).map((x) => x.getBoundingClientRect().top))
        };
      });
      if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/last-turn-' + w + '.png' });
      expect(r.overflow).toBeLessThanOrEqual(0);           // everything shown fits inside the chip
      expect(r.ellipsis).toBe(false);
      expect(r.text).not.toMatch(/…/);                      // no cut word (the card named "Jantje jantje jantje..." keeps its own dots)
      expect(r.text).not.toMatch(/The Maple Syrup/);
      expect(r.text.split('Ongevraagd Advies').length - 1).toBe(1);   // the attack's name once, not "X: X 50 + …"        // the chip uses the short name, the log has the full one
      expect(r.board).toBe(true);                           // never grows into the board
      await chip.click();
      await expect(page.locator('#app .ddrawer')).toContainText('Jeffrey, The Maple Syrup Strongman Of The North');
    });
  });
}

test.describe('1920x1080 selection', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, ...DESK });
  test('clicking your benched Mosje shows its attacks (greyed, on de Bank); a second click inspects it', async ({ page }) => {
    await midGame(page, 'desk-sel', 5);
    const bench = await page.evaluate(() => { const pl = window.UI.st.g.players[0]; return pl.bench.length ? window.__bench.E.nm(pl.bench[0]) : null; });
    test.skip(!bench, 'no Mosje on de Bank in this seed');
    const tile = page.locator('#app .dbench.you .tile[data-mos]').first();
    await tile.click();
    await expect(page.locator('#app .dattacks header')).toContainText(bench + ' attacks');
    await expect(page.locator('#app .dattacks [data-do=attack]').first()).toBeDisabled();
    await expect(page.locator('#app .dattacks')).toContainText('On de Bank');
    await expect(page.locator('#layer .panel')).toHaveCount(0);
    await page.locator('#app .dbench.you .tile[data-mos]').first().click();
    await expect(page.locator('#layer .panel')).toBeVisible();
    await page.locator('#layer [data-do=close]').first().click();
    await expect(page.locator('#layer .panel')).toHaveCount(0);
    /* Right-click opens your Active's pop-up without selecting it first */
    await page.locator('#app .dact.you .tile').click({ button: 'right' });
    await expect(page.locator('#layer .panel')).toBeVisible();
    await page.locator('#layer [data-do=close]').first().click();
    /* Keyboard: Enter selects, Enter again opens the pop-up */
    const active = page.locator('#app .dact.you .tile');
    await active.focus(); await page.keyboard.press('Enter');
    await expect(page.locator('#app .dattacks header')).not.toContainText(bench + ' attacks');
    await page.locator('#app .dact.you .tile').focus(); await page.keyboard.press('Enter');
    await expect(page.locator('#layer .panel')).toBeVisible();
  });
});

/* ---------- A full game vs the bot, every move by mouse on the desktop board ---------- */
const info = (page) => page.evaluate(() => {
  const st = window.__bench.st, s = st.g, E = window.__bench.E;
  return { phase: s.phase, actor: E.actor(s), viewer: st.viewer, sheet: st.sheetOpen, ended: st.ended, pick: !!st.pick };
});
async function payIfAsked(page, pay) {
  await page.waitForTimeout(60);
  const sheet = page.locator('#layer .panel:has([data-do=tog])');
  if (!(await sheet.count())) return;
  for (const uid of pay) await sheet.locator('[data-do=tog][data-uid="' + uid + '"]').click();
  await sheet.locator('[data-do=ok]').click();
}
const picking = (page) => page.evaluate(() => !!window.__bench.st.pick);
const tapTile = (page, uid) => page.locator('#app [data-mos="' + uid + '"]').click();
async function perform(page, a) {
  const layer = page.locator('#layer');
  switch (a.type) {
    case 'chooseActive': return layer.locator('[data-do=pick][data-uid="' + a.uid + '"]').click();
    case 'promote': return layer.locator('[data-mos="' + a.uid + '"]').click();
    case 'respond': {
      if (!a.use) return layer.locator('[data-do=pass]').click();
      await layer.locator('[data-do=use][data-id="' + a.use + '"]').click();
      return payIfAsked(page, a.pay || []);
    }
    case 'double': return layer.locator(a.roll ? '[data-do=roll]' : '[data-do=stop]').click();
    case 'reroll': return layer.locator(a.die === null ? '[data-do=keep]' : '[data-do=die][data-i="' + a.die + '"]').click();
    case 'choose': return layer.locator(a.uid ? '[data-do=pick][data-uid="' + a.uid + '"]' : '[data-do=none]').click();
    case 'attach': case 'bench': case 'place': case 'play': {
      const card = page.locator('#app .dcard[data-uid="' + a.uid + '"]');
      await card.hover({ force: true });
      await card.click();
      await layer.locator('[data-do=play]').click();   // the pop-up's Play button
      if (a.type === 'attach') return tapTile(page, a.target);
      if (a.type !== 'play') return;
      await page.waitForTimeout(60);
      const pickCard = layer.locator('[data-do=pick]');
      if (await pickCard.count()) {
        const want = layer.locator('[data-do=pick][data-uid="' + (a.energyUid || a.toolUid) + '"]');
        await ((await want.count()) ? want : pickCard.first()).click();
      }
      if (a.target) { await page.waitForTimeout(60); if (await picking(page)) await tapTile(page, a.target); }
      if (a.dest) { await page.waitForTimeout(60); if (await picking(page)) await tapTile(page, a.dest); }
      return payIfAsked(page, a.pay || []);
    }
    case 'attack':
      await page.locator('#app .dattacks [data-do=attack][data-i="' + a.index + '"]').click();
      await page.waitForTimeout(60);
      if (a.target && (await picking(page))) await tapTile(page, a.target);
      return;
    case 'retreat':
      await page.locator('#app .dattacks [data-do=retreat]').click();
      await tapTile(page, a.target);
      return payIfAsked(page, a.pay || []);
    case 'ability':
      await page.locator('#app [data-do=ability][data-uid="' + a.uid + '"]').first().click();
      await page.waitForTimeout(60);
      if (a.target && (await picking(page))) await tapTile(page, a.target);
      return;
    case 'endTurn': return page.locator('#app [data-do=endTurn]').click();
    default: throw new Error('Unknown action ' + a.type);
  }
}

test.describe('1920x1080 full game', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, ...DESK });
  test('vs Bot: a full game by mouse on the desktop board, to the end screen', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    await page.evaluate(() => window.__bench.start('desk-full-1', 'bot'));
    for (let steps = 0; steps < 1500; steps++) {
      await skipPopups(page);
      const i = await info(page);
      if (i.ended || i.phase === 'over') break;
      if (i.actor === 1) { await page.waitForTimeout(120); continue; }
      if (i.sheet === 'sheet') { await page.locator('#layer [data-do=close]').first().click(); continue; }
      const a = await page.evaluate(() => { const s = window.__bench.st.g; return window.MosjesBot.next(s, window.__bench.E.actor(s)); });
      await perform(page, a || { type: 'endTurn' });
    }
    await skipPopups(page);
    await expect(page.locator('#layer .panel.end')).toBeVisible({ timeout: 10000 });
    const s = await page.evaluate(() => { const g = window.__bench.st.g; return { phase: g.phase, winner: g.winner, errs: window.__bench.st.errors }; });
    expect(errors).toEqual([]);
    expect(s.errs).toEqual([]);   // no move was refused by the engine
    expect(s.phase).toBe('over');
    expect(s.winner === 0 || s.winner === 1).toBe(true);
  });
});
