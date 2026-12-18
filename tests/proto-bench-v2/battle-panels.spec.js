// Bench v2 (Gandalf, 17 Dec 2026, "ui fix here pls", "same for this one"): the in-battle Menu and the Game over pop-up. Nothing shows through it, mint is only for the
// chosen settings, no borders, big enough buttons, and it fits without scrolling on Full HD and on a Pixel 8 Pro.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs battle-panels.spec
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html';
const SHOTS = process.env.SHOT_DIR;
const SIZES = { desktop: { width: 1920, height: 1080 }, phone: { width: 412, height: 820 } };

async function openMenu(page, kind) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((k) => {
    if (k === 'live') {   // a friend match without the database
      const starters = window.MOSJES_DECK.decks.filter((d) => d.starter), side = (name, i) => ({ name, cards: starters[i].cards, finishes: {}, look: {} });
      Object.assign(window.MosjesLiveStore, { uid: () => 'gan', watch: () => () => {} });
      window.MosjesLiveGame.open({ id: 'abc', players: ['gan', 'san'], host: side('Gandalf', 0), guest: side('Sander', 1), joinedAt: 1765700000000, status: 'playing', moves: [], state: '' });
    } else window.__bench.start('49210', k === 'bot' ? 'bot' : 'watch', 30);
    if (k === 'auto') window.UI.st.auto = window.UI.st.auto || {};
    clearTimeout(window.UI.st.botTimer);
    window.UI.clearPopups(); window.UI.closeSheet(); window.UI.menuSheet();
  }, kind);
  await expect(page.locator('#layer .panel h2')).toHaveText('Menu');
  return errors;
}

/* What the player sees, measured: not which class it has. */
const look = (page) => page.evaluate(() => {
  const panel = document.querySelector('#layer .panel'), px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { px.clearRect(0, 0, 1, 1); px.fillStyle = c; px.fillRect(0, 0, 1, 1); return Array.from(px.getImageData(0, 0, 1, 1).data); };
  const green = (c) => { const [r, g, b, a] = rgba(c); return a > 20 && g > r + 30 && g > b + 10; };
  const edge = (el) => { const s = getComputedStyle(el); return parseFloat(s.borderTopWidth) > 0 && rgba(s.borderTopColor)[3] > 0; };
  const buttons = Array.from(panel.querySelectorAll('button, summary')).filter((b) => b.checkVisibility()), name = (b) => (b.textContent || b.getAttribute('aria-label')).trim();
  return {
    solid: rgba(getComputedStyle(panel).backgroundColor)[3],
    mintActions: buttons.filter((b) => !b.hasAttribute('aria-pressed') && green(getComputedStyle(b).backgroundColor)).map(name),
    edges: [panel].concat(buttons).filter(edge).map((e) => (e === panel ? 'panel' : name(e))),
    small: buttons.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(name),
    cut: buttons.filter((b) => b.scrollWidth > b.clientWidth + 1).map(name),
    scrolls: panel.scrollHeight > panel.clientHeight + 1
  };
});
/* In sight: the way out. Behind More (Gandalf, 17 Dec: "make the lesser used buttons hidden"): the rest, nothing removed. */
const OUT = { auto: ['home'], bot: ['home'], watch: ['home'], live: ['games', 'giveUp'] };
const MORE = { auto: ['rules', 'log', 'restart', 'stop', 'copyDebug'], bot: ['rules', 'log', 'newGame', 'restart', 'stop', 'copyDebug'], live: ['rules', 'log'] };
MORE.watch = MORE.bot;

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport, deviceScaleFactor: 1, isMobile: size === 'phone', hasTouch: size === 'phone' });
    for (const kind of ['auto', 'bot', 'watch', 'live']) {
      test('Menu (' + kind + '): solid, calm, nothing missing, fits', async ({ page }) => {
        const errors = await openMenu(page, kind);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/menu-' + kind + '-' + size + '.png' });
        expect(await look(page)).toEqual({ solid: 255, mintActions: [], edges: [], small: [], cut: [], scrolls: false });
        const shown = (d) => page.locator('#layer [data-do=' + d + ']');
        for (const d of OUT[kind]) await expect(shown(d)).toBeVisible();
        for (const d of MORE[kind]) await expect(shown(d)).toBeHidden();
        await page.locator('#layer summary').click();
        for (const d of MORE[kind]) await expect(shown(d)).toBeVisible();
        if (SHOTS) await page.screenshot({ path: SHOTS + '/menu-' + kind + '-more-' + size + '.png' });
        expect(await look(page)).toEqual({ solid: 255, mintActions: [], edges: [], small: [], cut: [], scrolls: false });
        await page.locator('#layer [data-do=anim][data-v=fast]').click();   // drawn again: More stays open
        await expect(shown('rules')).toBeVisible();
        await expect(page.locator('#layer [data-do=speed]')).toHaveCount(kind === 'bot' || kind === 'live' ? 0 : 4);
        if (kind === 'live') await expect(page.locator('#layer .panel p').first()).toContainText('Friend match vs Sander');
        await page.locator('#layer').getByRole('button', { name: 'Close', exact: true }).click();
        await expect(page.locator('#layer .panel')).toHaveCount(0);
        expect(errors).toEqual([]);
      });
    }
  });
}

/* The Game over pop-up, with the numbers of Gandalf's screenshot. → what the spec expects to read. */
const LEVEL = { level: 8, into: 820, need: 2300 }, WORN = [{ id: 'energy-physical', part: 'print', from: 10, to: 9 }];
const ENDS = {
  'auto-win': { mode: 'watch', auto: true, winner: 0, title: 'Your deck wins!', reward: { auto: true, coins: 200, perfect: true, packs: 1, left: 8, total: 41500, xp: [{ xp: 60, why: 'auto battle' }], level: LEVEL }, wear: WORN,
    tiles: ['+200 coins', '+1 pack for 3-0', '+60 XP auto battle'], text: ['41.500 coins now · 8 paid fights left today', 'Wear:', '820 XP', 'KOs'] },
  'auto-capped': { mode: 'watch', auto: true, winner: 1, title: 'Your deck lost', reward: { auto: true, coins: 0, capped: true, left: 0, total: 41500, xp: [], level: LEVEL }, wear: [],
    tiles: [], text: ['No coins: you had your 10 paid fights today.', '0 paid fights left today', 'without a scratch'] },
  'auto-draw': { mode: 'watch', auto: true, winner: null, title: 'A draw', reward: { auto: true, coins: 0, left: 1, total: 900, xp: [{ xp: 40, why: 'draw' }], level: LEVEL }, wear: [],
    tiles: ['+40 XP draw'], text: ['No coins · 900 coins now · 1 paid fight left today'] },
  'bot-challenge': { mode: 'bot', winner: 0, title: 'You win!', reward: { coins: 200, perfect: true, challenge: true, packs: 6, wins: 6, losses: 2, total: 1700, xp: [{ xp: 100, why: 'win' }], level: LEVEL }, wear: WORN,
    tiles: ['+200 coins', '+1 pack for 3-0', '+5 packs Daily challenge', '+100 XP win'], text: ['1.700 coins now · 6 wins, 2 losses'] },
  'bot-loss': { mode: 'bot', winner: 1, title: 'The bot wins', reward: { coins: 0, wins: 6, losses: 3, total: 700, xp: [{ xp: 40, why: 'game played' }], level: LEVEL }, wear: [],
    tiles: ['+40 XP game played'], text: ['No coins · 700 coins now · 6 wins, 3 losses'] },
  watch: { mode: 'watch', winner: 1, title: 'Bot 2 wins!', reward: null, wear: null, tiles: [], text: ['Bot vs Bot games don’t count for coins or wins.'] },
  stopped: { mode: 'bot', stopped: true, winner: null, title: 'Stopped', reward: null, wear: null, tiles: [], text: ['Stopped before the end.'] },
  'live-win': { mode: 'live', winner: 0, title: 'You win!', claim: { kind: 'paid', paid: 500, packs: 1, total: 41500, xp: [{ xp: 100, why: 'win' }], level: LEVEL, wear: WORN },
    tiles: ['+500 coins', '+1 pack', '+100 XP win'], text: ['41.500 coins now', 'Wear:'], main: 'Rematch' },
  'live-limit': { mode: 'live', winner: 1, title: 'Sander wins', claim: { kind: 'limit', total: 900, xp: [], level: LEVEL, wear: [] }, tiles: [], text: ['No coins: you had your', 'paid matches with Sander today.'], main: 'Rematch' }
};

async function openEnd(page, o) {
  const errors = await openMenu(page, o.mode === 'live' ? 'live' : o.mode === 'bot' ? 'bot' : o.auto ? 'auto' : 'watch');
  await page.evaluate((o) => {
    const st = window.UI.st, g = st.g;
    window.UI.closeSheet();
    if (!o.stopped) Object.assign(g, { phase: 'over', winner: o.winner, reason: o.winner === null ? 'Turn limit: a draw.' : g.players[o.winner].name + ' Knocked Out 3 Mosjes.' });
    g.turn = 22; g.startedAt = Date.now();
    Object.assign(st, { reward: o.reward || null, wear: o.wear || null });
    if (o.claim) window.MosjesLiveReward.claim = () => o.claim;
    window.UI.showEnd(!!o.stopped);
  }, o);
  return errors;
}

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe('Game over, ' + size, () => {
    test.use({ viewport, deviceScaleFactor: 1, isMobile: size === 'phone', hasTouch: size === 'phone' });
    for (const [kind, o] of Object.entries(ENDS)) {
      test(kind + ': the result big, rewards as numbers, one main button', async ({ page }) => {
        const errors = await openEnd(page, o), end = page.locator('#layer .panel.end');
        if (SHOTS) await page.screenshot({ path: SHOTS + '/end-' + kind + '-' + size + '.png' });
        await expect(end.locator('h2')).toHaveText(o.title);
        expect(await look(page)).toEqual({ solid: 255, mintActions: [o.main || 'Play again'], edges: [], small: [], cut: [], scrolls: false });
        expect((await end.locator('.end-tile').allTextContents()).map((t) => t.trim())).toEqual(o.tiles);
        for (const t of o.text) await expect(end).toContainText(t);
        const shape = await end.evaluate((el) => {
          const px = (n) => parseFloat(getComputedStyle(n).fontSize), all = (q) => Array.from(el.querySelectorAll(q)), x = (n) => Math.round(n.getBoundingClientRect().left);
          const wide = (n) => n.scrollWidth > n.clientWidth + 1;
          return { title: px(el.querySelector('h2')), numbers: all('.end-tile b').map(px), lefts: new Set(all('h2, p, .end-tiles, .lvl-line, .row').map(x)).size, spill: all('.end-tile').filter(wide).length,
            wearBox: all('.wear-note').some((n) => getComputedStyle(n).boxShadow !== 'none') };
        });
        expect(shape.title).toBeGreaterThanOrEqual(34);
        for (const n of shape.numbers) expect(n).toBeGreaterThanOrEqual(30);
        expect([shape.lefts, shape.spill, shape.wearBox]).toEqual([1, 0, false]);
        expect(errors).toEqual([]);
      });
    }
  });
}
