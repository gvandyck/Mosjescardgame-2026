// Bench v2 friend match (Gandalf, 2 Jan 2027: "michelle ko'd my opp but i didnt even see the attack"). A friend's attack is
// always shown (the hit, the Knock Out, its pop-ups) before "Move a Mosje up", also when the two screens run different
// versions of the game: that used to swap the board at once, without showing the move.
// The database is a stand-in here (Store.watch); two real browsers on the emulator: cloud/live-pvp.spec.js.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs live-foe-ko.spec.js
import { test, expect } from '@playwright/test';
import { login } from './fx-helpers.js';

const VIEWS = [['desktop', { width: 1920, height: 1080 }], ['phone', { width: 390, height: 844 }]];
const shot = (page, name) => (process.env.SHOT_DIR ? page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' }) : null);

/* Open a friend match just before `back` of your friend's last moves, of which the last one is the move `want` looks for. */
const openMatch = (page, want, back = 1) => page.evaluate(({ want, back }) => {
  const E = __bench.E, B = MosjesBot, L = MosjesLiveRules, S = MosjesLiveStore;
  const starters = MOSJES_DECK.decks.filter((d) => d.starter);
  const side = (name, i) => ({ name, cards: starters[i].cards, finishes: {}, look: {} });
  UI.animSetting('normal'); UI.popWait('tap');
  S.uid = () => 'me';
  S.watch = (id, cb) => { window.__push = cb; return () => {}; };
  S.send = () => Promise.resolve();
  const v = MosjesLiveGame.version();
  for (let n = 0; n < 80; n++) {
    let m = { id: 'foe-' + n, players: ['me', 'tuk'], host: side('Gandalf', 0), guest: side('Tuk', 1), joinedAt: 1798855000000, status: 'playing', moves: [], state: '', turnOf: -1, turn: 0, winner: null, end: '' };
    let g = L.start(E, m);
    const before = [];
    for (let i = 0; i < 400 && g.phase !== 'over'; i++) {
      const p = E.actor(g);
      let a = B.next(g, p) || { type: 'endTurn' }, next;
      try { next = E.apply(g, a); } catch (e) { a = { type: 'endTurn' }; next = E.apply(g, a); }
      before.push(m);
      m = Object.assign({}, m, L.after(E, m, next, a, p, v));
      const theirs = m.moves.slice(-back).every((x) => x.p === 1) && m.moves.length > back;
      const q = next.queue[0];
      const ko = a.type === 'attack' && q && q.type === 'promote' && q.player === 0 && next.players[0].bench.length > 1;
      const hit = a.type === 'attack' && next.phase === 'main' && next.turn === g.turn + 1 && next.players[0].active.damage > g.players[0].active.damage;
      const dice = next.log.slice(g.log.length).some((l) => l.roll);   // dice have their own moment first
      if (theirs && !dice && (want === 'ko' ? ko : hit)) {
        window.__after = m;
        return MosjesLiveGame.open(before[before.length - back]);
      }
      g = next;
    }
  }
  return false;
}, { want, back });

/* Your friend's moves arrive. other: their game is another version, in which the attack has another name. */
const arrive = (page, other, back = 1) => page.evaluate(({ other, back }) => {
  const m = JSON.parse(JSON.stringify(window.__after));
  if (other) {
    m.moves.slice(-back).forEach((x) => { x.v = 'other'; });
    const g = JSON.parse(m.state);
    const l = g.log.filter((x) => / damage to /.test(x.text)).pop();
    l.text = 'Other name: ' + l.text;
    m.state = JSON.stringify(g);
    window.__after = m;
  }
  UI.fxLog.length = 0;
  window.__push(m);
}, { other, back });

const settled = (page) => page.evaluate(() => JSON.stringify(UI.st.g) === JSON.stringify(JSON.parse(window.__after.state)));

for (const [view, size] of VIEWS) {
  test.describe(view, () => {
    test.use({ viewport: size });
    for (const other of [false, true]) {
      const which = other ? 'another version' : 'the same version';
      test('a friend on ' + which + ' Knocks Out your Active: you see the attack first', async ({ page }) => {
        const errors = await login(page, 'Gandalf');
        expect(await openMatch(page, 'ko')).toBe(true);
        await arrive(page, other);
        expect(await page.evaluate(() => UI.fxNow && UI.fxNow.kind)).toBe('attack');
        expect(await page.evaluate(() => UI.fxLog.slice())).toContain('ko');
        await expect(page.locator('#layer')).not.toContainText('Move a Mosje up');
        await page.waitForTimeout(450);
        await shot(page, view + '-attack-' + (other ? 'other' : 'same'));
        const pop = page.locator('#popup .popup');
        await expect(pop).toContainText('damage to');
        if (other) await expect(pop).toContainText('Other name');
        await expect(page.locator('#layer')).not.toContainText('Move a Mosje up');
        await shot(page, view + '-popup-' + (other ? 'other' : 'same'));
        await pop.click();
        await expect(pop).toContainText('is Knocked Out!');
        await pop.click();
        await expect(page.locator('#layer')).toContainText('Move a Mosje up');
        expect(await settled(page)).toBe(true);
        expect(errors).toEqual([]);
      });
    }

    test('another version, an attack that ends their turn: the hit first, then your turn', async ({ page }) => {
      const errors = await login(page, 'Gandalf');
      expect(await openMatch(page, 'hit')).toBe(true);
      await arrive(page, true);
      expect(await page.evaluate(() => [UI.fxNow && UI.fxNow.kind, !!UI.st.held])).toEqual(['attack', true]);
      await page.locator('#popup .popup').click();
      await expect.poll(() => page.evaluate(() => !UI.st.held && !UI.fxBusy())).toBe(true);
      expect(await settled(page)).toBe(true);
      expect(errors).toEqual([]);
    });

    test('another version, two moves at once: both are shown, one after the other', async ({ page }) => {
      const errors = await login(page, 'Gandalf');
      expect(await openMatch(page, 'ko', 2)).toBe(true);
      await arrive(page, true, 2);
      await expect.poll(async () => {
        const pop = page.locator('#popup .popup');
        if (await pop.count()) await pop.click().catch(() => {});
        return page.evaluate(() => UI.fxLog.indexOf('attack') >= 0 && UI.fxLog.indexOf('ko') >= 0 && UI.st.sheetOpen === 'queue');
      }, { timeout: 20000 }).toBe(true);
      expect(await settled(page)).toBe(true);
      expect(errors).toEqual([]);
    });

    test('another version whose move this game can’t play: still shown from the boards', async ({ page }) => {
      const errors = await login(page, 'Gandalf');
      expect(await openMatch(page, 'ko')).toBe(true);
      await page.evaluate(() => { const m = window.__after, x = m.moves[m.moves.length - 1]; x.a = JSON.stringify({ type: 'attack', index: 9 }); });
      await arrive(page, true);
      expect(await page.evaluate(() => UI.fxNow && UI.fxNow.kind)).toBe('attack');
      await expect(page.locator('#popup .popup')).toContainText('damage to');
      expect(await settled(page)).toBe(true);
      expect(errors).toEqual([]);
    });
  });
}
