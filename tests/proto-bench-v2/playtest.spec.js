// Bench v2 prototype: full games played through the real game screen at phone size, by tapping only.
// The human's choices come from the bot's own logic (MosjesBot.next), but every one is made with UI taps:
// hand card → inspect sheet → action button → pulsing target → pay sheet, attack buttons, sheets for
// choose Active / promote / react, and the hot-seat pass cover.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs
import { test, expect } from '@playwright/test';
import { openSettings, menuButton } from './helpers-me-menu.js';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR, shot = new Set();
/* With SHOT_DIR set, save the first screenshot of each screen (for the playtest report). */
async function snap(page, name) {
  if (!SHOTS || shot.has(name)) return;
  shot.add(name);
  await page.waitForTimeout(250);
  await page.screenshot({ path: SHOTS + '/' + name + '.png' });
}

async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await snap(page, (await pop.getAttribute('class')).includes('isko') ? 'popup-ko' : 'popup');
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}

const info = (page) => page.evaluate(() => {
  const st = window.__bench.st, s = st.g, E = window.__bench.E;
  return { phase: s.phase, actor: E.actor(s), viewer: st.viewer, sheet: st.sheetOpen, ended: st.ended, mode: st.mode, pick: !!st.pick, turn: s.turn };
});

async function payIfAsked(page, pay) {
  await page.waitForTimeout(60);
  const sheet = page.locator('#layer .panel:has([data-do=tog])');
  if (!(await sheet.count())) return;
  await snap(page, 'pay-sheet');
  for (const uid of pay) await sheet.locator('[data-do=tog][data-uid="' + uid + '"]').click();
  await sheet.locator('[data-do=ok]').click();
}

async function tapTile(page, uid) {
  await page.locator('#app [data-mos="' + uid + '"]').click();
}

/* Do one action from MosjesBot.next with taps. forceReact: always play a Snelle when offered. */
async function perform(page, a, forceReact) {
  const layer = page.locator('#layer');
  switch (a.type) {
    case 'chooseActive': return layer.locator('[data-do=pick][data-uid="' + a.uid + '"]').click();
    case 'promote': return layer.locator('[data-mos="' + a.uid + '"]').click();
    case 'respond': {
      await snap(page, 'react');
      const use = a.use || forceReact;
      const pay = a.use ? a.pay : await page.evaluate(() => {
        const s = window.__bench.st.g, E = window.__bench.E, r = E.reactInfo(s);
        return window.MosjesBot.pickPayment(s, r.player, r.cost, 'all');
      });
      const id = a.use || (await page.evaluate(() => window.__bench.E.reactInfo(window.__bench.st.g).options[0].id));
      await layer.locator(use ? '[data-do=use][data-id="' + id + '"]' : '[data-do=pass]').click();
      if (use && id === 'bodyguard') {   // more than 1 on the Bench: tap who jumps in
        await page.waitForTimeout(60);
        const t = a.target || (await page.evaluate(() => { const s = window.__bench.st.g; return s.players[s.queue[0].player].bench[0].uid; }));
        const tile = layer.locator('[data-mos="' + t + '"]');
        if (await tile.count()) await tile.click();
      }
      if (use) await payIfAsked(page, pay);
      return;
    }
    case 'double': return layer.locator(a.roll ? '[data-do=roll]' : '[data-do=stop]').click();
    case 'reroll': return layer.locator(a.die === null ? '[data-do=keep]' : '[data-do=die][data-i="' + a.die + '"]').click();
    case 'choose': return layer.locator(a.uid ? '[data-do=pick][data-uid="' + a.uid + '"]' : '[data-do=none]').click();
    case 'attach': case 'bench': case 'place': case 'play': {
      await page.locator('#app .handbtn[data-uid="' + a.uid + '"]').click();
      await snap(page, 'inspect-hand');
      await layer.locator('[data-do=play]').click();
      if (a.type === 'attach') { await snap(page, 'target-pick'); return tapTile(page, a.target); }
      if (a.type !== 'play') return;
      await page.waitForTimeout(60);
      const pickCard = layer.locator('[data-do=pick]');
      if (await pickCard.count()) {
        const want = layer.locator('[data-do=pick][data-uid="' + (a.energyUid || a.toolUid) + '"]');
        await ((await want.count()) ? want : pickCard.first()).click();
      }
      if (a.target) { await page.waitForTimeout(60); if (await page.locator('.banner.pick').count()) await tapTile(page, a.target); }
      return payIfAsked(page, a.pay || []);
    }
    case 'attack': {
      await page.locator('#app [data-do=attack][data-i="' + a.index + '"]').click();
      await page.waitForTimeout(60);
      if (a.target && (await page.locator('.banner.pick').count())) await tapTile(page, a.target);
      return;
    }
    case 'retreat':
      await page.locator('#app [data-do=retreat]').click();
      await tapTile(page, a.target);
      return payIfAsked(page, a.pay || []);
    case 'ability': {
      await page.locator('#app [data-do=ability][data-uid="' + a.uid + '"]').first().click();
      await page.waitForTimeout(60);
      if (a.target && (await page.locator('.banner.pick').count())) await tapTile(page, a.target);
      return;
    }
    case 'endTurn': return page.locator('#app [data-do=endTurn]').click();
    default: throw new Error('Unknown action ' + a.type);
  }
}

async function playGame(page, { seed, mode, forceReact, shotDir }) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(([seed, mode]) => window.__bench.start(seed, mode), [seed, mode]);
  let shots = 0, steps = 0;
  for (; steps < 1500; steps++) {
    await skipPopups(page);
    const i = await info(page);
    if (i.ended || i.phase === 'over') break;
    if (i.sheet === 'cover') await snap(page, 'cover');
    if (i.sheet === 'cover') { await page.locator('#layer [data-do=flip]').click(); continue; }
    if (i.mode === 'bot' && i.actor === 1) { await page.waitForTimeout(120); continue; }
    if (i.sheet === 'sheet') { await page.locator('#layer [data-do=close]').first().click(); continue; }
    if (shotDir && i.phase === 'main' && i.sheet === null && !i.pick && i.turn >= 5 && shots < 1) {
      shots++; await page.screenshot({ path: shotDir + '/board-' + mode + '.png', fullPage: true });
    }
    const a = await page.evaluate(() => { const s = window.__bench.st.g; return window.MosjesBot.next(s, window.__bench.E.actor(s)); });
    await perform(page, a || { type: 'endTurn' }, forceReact);
  }
  await skipPopups(page);
  await expect(page.locator('#layer .panel.end')).toBeVisible({ timeout: 10000 });
  const s = await page.evaluate(() => { const g = window.__bench.st.g; return { phase: g.phase, winner: g.winner, reason: g.reason, turn: g.turn, log: g.log.map((l) => l.text) }; });
  return { s, errors, steps };
}

test('vs Bot: a full game by taps, to the end screen (Play again, Home, Battle log)', async ({ page }) => {
  const { s, errors } = await playGame(page, { seed: 'phone-1', mode: 'bot', shotDir: process.env.SHOT_DIR });
  expect(errors).toEqual([]);
  expect(s.phase).toBe('over');
  expect(s.winner === 0 || s.winner === 1).toBe(true);
  await expect(page.locator('#layer .panel button')).toHaveText(['Play again', 'Home', 'Battle log']);
  const summary = await page.evaluate(() => window.UI.summaryText());
  expect(summary).toContain('Seed: phone-1');
});

test('Hot-seat: pass cover, Snelle reactions and Knock Outs + promote, by taps', async ({ page }) => {
  const { s, errors } = await playGame(page, { seed: 'hot-5', mode: 'hot', forceReact: true });
  expect(errors).toEqual([]);
  expect(s.phase).toBe('over');
  expect(s.log.some((t) => / is Knocked Out!/.test(t))).toBe(true);
  expect(s.log.some((t) => / moves .* up to Active\./.test(t))).toBe(true);
  expect(s.log.some((t) => / plays (The Protector|Ff Haaltje Nemen|Bodyguard|Aansteker|Jensen|Nog Niet Klaar|Je Weet Niet|Jammertje Gepakt)!/.test(t))).toBe(true);
});

test('Pop-ups set to "Close by themselves": a bot move shows for about 2.5 s, then goes by itself', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.UI.popWait('auto'));
  await page.evaluate(() => window.__bench.start('pop-3', 'bot'));
  for (let n = 0; n < 200; n++) {
    const pop = page.locator('#popup .popup.them');
    if (await pop.count()) {
      const t0 = Date.now();
      await pop.waitFor({ state: 'detached', timeout: 5000 });
      const ms = Date.now() - t0;
      expect(ms).toBeGreaterThan(2000);
      expect(ms).toBeLessThan(4000);
      return;
    }
    const i = await info(page);
    if (i.actor === i.viewer && i.sheet === 'queue') await page.locator('#layer [data-do=pick]').first().click();
    else if (i.actor === i.viewer && i.phase === 'main' && !(await page.locator('#popup .popup').count())) await page.locator('#app [data-do=endTurn]').click();
    await page.waitForTimeout(50);
  }
  throw new Error('No bot pop-up seen');
});

test('Inspect a Mosje: attached cards and What is active', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    const b = window.__bench, E = b.E;
    b.start('inspect-1', 'hot');
    const s = b.st.g;
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    const mk = (id, n) => ({ uid: 'x' + n, id });
    const m = E.toPlay(mk('jeffrey-strongman', 1));
    m.energy = [mk('energy-physical', 2), mk('energy-physical', 3), mk('ronald-kip', 4)];
    m.tools = [mk('bowie-stormey', 5)]; m.damage = 40;
    s.players[0].active = m; s.players[0].bench = [];
    s.players[1].active = E.toPlay(mk('gandoe-cloude-wizard', 6));
    s.place = { uid: 'x7', id: 'gym', owner: 0 };
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  });
  await page.locator('#app [data-mos=x1]').click();
  const panel = page.locator('#layer .panel');
  await expect(panel).toContainText('Attached to Jeffrey');
  await expect(panel).toContainText('Takes 20 less damage from attacks');   // Bowie & Stormey, 18 Dec: was 10
  await expect(panel).toContainText('Enough for Opdrukken, Deadlift');
  await expect(panel).toContainText('40 damage');
  await expect(panel.locator('.md-pick')).toHaveCount(4);
  await snap(page, 'inspect-mosje');
  await panel.locator('.md-pick').first().click();
  await expect(page.locator('#layer [data-do=back]')).toBeVisible();
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false });
  test('desktop board (18 Dec, A + fanned hand): Actives face off, attacks beside yours, log a closed drawer, no scrolling', async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => {
      const B = window.__bench, E = B.E;
      B.start('desk-1', 'hot');
      for (let i = 0; i < 400 && B.st.g.turn < 8; i++) {
        const s = B.st.g, a = window.MosjesBot.next(s, E.actor(s)) || { type: 'endTurn' };
        try { B.st.g = E.apply(s, a); } catch (e) { B.st.g = E.apply(s, { type: 'endTurn' }); }
      }
      B.st.viewer = E.actor(B.st.g); window.UI.clearPopups(); window.UI.closeSheet(); window.UI.render();
    });
    await expect(page.locator('#app .sidelog')).toHaveCount(0);
    await expect(page.locator('#app .ddrawer')).toHaveCount(0);
    await expect(page.locator('#app .dlogtab')).toBeVisible();
    const box = (sel) => page.locator(sel).first().boundingBox();
    const side = await box('#app .dattacks'), you = await box('#app .dact.you .tile');
    expect(side.x).toBeGreaterThan(you.x + you.width);
    for (const sel of ['#app .dbl', '#app [data-do=endTurn]', '#app [data-do=attack]']) {
      const b = await box(sel);
      expect(b.y + b.height).toBeLessThanOrEqual(1080);
    }
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(size).toEqual([1920, 1080]);
  });
});

test('Inspect your own Active: its attacks are there to tap (Alyssa with P, Kannetje Melk, D can Charge!)', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => {
    const B = window.__bench, E = B.E;
    B.start('repro-charge', 'hot');
    const s = B.st.g; s.queue = []; s.phase = 'main'; s.turn = 11; s.current = 0;
    const mk = (id, n) => ({ uid: 'r' + n, id });
    const a = E.toPlay(mk('alyssa-bulldozer', 1)); a.damage = 10;
    a.energy = [mk('energy-physical', 2), mk('kannetje-melk', 3), mk('energy-digital', 4)];
    s.players[0].active = a; s.players[0].bench = [E.toPlay(mk('michelle-iron-tuk', 5))]; s.players[0].attached = true;
    s.players[1].active = E.toPlay(mk('alyssa-bulldozer', 6)); s.players[1].active.damage = 30;
    s.players[1].bench = [E.toPlay(mk('youri-speedrunner', 7))];
    window.UI.clearPopups(); window.UI.closeSheet(); B.st.viewer = 0; window.UI.render();
  });
  await page.locator('#app [data-mos=r1]').click();
  const atk = page.locator('#layer .panel [data-do=attack]');
  await expect(atk).toHaveCount(1);
  await expect(atk).toContainText('Charge!');
  await expect(atk).toBeEnabled();
  await atk.click();
  await expect(page.locator('#layer .panel [data-do=attack]')).toHaveCount(0);
  const log = await page.evaluate(() => window.__bench.st.g.log.map((l) => l.text));
  expect(log.some((t) => /^Alyssa attacks with Charge!/.test(t))).toBe(true);
});

test('Copy for Claude: the debug report has the board, the log and a replay line that rebuilds the same game', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.__bench.start('dbg-2', 'hot'));
  for (let i = 0; i < 120; i++) {
    const done = await page.evaluate(() => {
      const B = window.__bench, s = B.st.g; window.UI.clearPopups();
      if (s.turn >= 6 || s.phase === 'over') return true;
      B.st.viewer = B.E.actor(s); window.UI.closeSheet();
      window.UI.dispatch(window.MosjesBot.next(s, B.E.actor(s)) || { type: 'endTurn' });
      return false;
    });
    if (done) break;
  }
  await page.evaluate(() => { window.UI.clearPopups(); window.UI.closeSheet(); window.UI.render(); });
  await menuButton(page, 'Battle', 'More');
  await expect(page.locator('#layer [data-do=copyDebug]')).toBeVisible();
  await page.locator('#layer [data-do=close]').click();
  await menuButton(page, 'Battle', 'Battle log');
  await expect(page.locator('#layer .log > div').first()).toBeVisible();
  const r = await page.evaluate(() => {
    const rep = window.UI.debugReport(), before = window.__bench.st.g;
    const replay = JSON.parse(rep.split('\n').pop());
    window.__bench.replay(replay);
    const after = window.__bench.st.g;
    return { rep, same: JSON.stringify(after.log) === JSON.stringify(before.log) && after.turn === before.turn, n: replay.actions.length };
  });
  expect(r.rep).toContain('== Board ==');
  expect(r.rep).toContain('== What P');
  expect(r.rep).toContain('Seed: dbg-2');
  expect(r.rep).toMatch(/Active: .+ HP/);
  expect(r.n).toBeGreaterThan(5);
  expect(r.same).toBe(true);
});

// Gandalf, 29 Nov playtest: "Sometimes the cards stayed too short for me to read them fully. I think 'tap to skip'
// should be the default action (or a setting you can change in menu)." So by default a pop-up waits for a tap.
test('Pop-ups wait for a tap by default; the menu switch "Close by themselves" is saved', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => { localStorage.removeItem('mosjes.bench.popups'); window.__bench.start('pop-wait', 'bot'); });
  const them = page.locator('#popup .popup.them');
  for (let n = 0; n < 200 && !(await them.count()); n++) {
    const i = await info(page);
    if (await page.locator('#popup .popup').count()) await page.locator('#popup .popup').click();
    else if (i.actor === i.viewer && i.sheet === 'queue') await page.locator('#layer [data-do=pick]').first().click();
    else if (i.actor === i.viewer && i.phase === 'main') await page.locator('#app [data-do=endTurn]').click();
    await page.waitForTimeout(50);
  }
  await expect(them).toHaveCount(1);
  await expect(them).toContainText('Tap to continue');
  await page.waitForTimeout(5000); // far past the old 2.5-3.5 s
  await expect(them).toHaveCount(1);
  await them.click();
  await expect(them).toHaveCount(0);

  // Menu: switch to "Close by themselves"; it sticks after a reload.
  for (let n = 0; n < 40 && (await page.locator('#popup .popup').count()); n++) await page.locator('#popup .popup').click();
  await openSettings(page, 'Battle');
  await expect(page.locator('#me-menu [data-do=popups][data-v=tap]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#me-menu [data-do=popups][data-v=auto]').click();
  await expect(page.locator('#me-menu [data-do=popups][data-v=auto]')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  expect(await page.evaluate(() => window.UI.popWait())).toBe('auto');
});
