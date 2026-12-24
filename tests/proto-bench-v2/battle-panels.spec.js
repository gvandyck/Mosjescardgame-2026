// Bench v2 (Gandalf, 17 Dec 2026, "ui fix here pls", "same for this one"): the in-battle Menu and the Game over pop-up. The Menu is solid, Game over is glossy glass (24 Dec: "same glassy for this"); one white main button at most (19 Dec), the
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
  const main = (c) => rgba(c).join() === '246,244,251,255';   // the white main button (--btn-1-bg, 19 Dec: one button set)
  const edge = (el) => { const s = getComputedStyle(el); return parseFloat(s.borderTopWidth) > 0 && rgba(s.borderTopColor)[3] > 0; };
  const buttons = Array.from(panel.querySelectorAll('button, summary')).filter((b) => b.checkVisibility()), name = (b) => (b.textContent || b.getAttribute('aria-label')).trim();
  return {
    solid: rgba(getComputedStyle(panel).backgroundColor)[3],
    mainActions: buttons.filter((b) => !b.hasAttribute('aria-pressed') && main(getComputedStyle(b).backgroundColor)).map(name),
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
        expect(await look(page)).toEqual({ solid: 255, mainActions: [], edges: [], small: [], cut: [], scrolls: false });
        const shown = (d) => page.locator('#layer [data-do=' + d + ']');
        for (const d of OUT[kind]) await expect(shown(d)).toBeVisible();
        for (const d of MORE[kind]) await expect(shown(d)).toBeHidden();
        await page.locator('#layer summary').click();
        for (const d of MORE[kind]) await expect(shown(d)).toBeVisible();
        if (SHOTS) await page.screenshot({ path: SHOTS + '/menu-' + kind + '-more-' + size + '.png' });
        expect(await look(page)).toEqual({ solid: 255, mainActions: [], edges: [], small: [], cut: [], scrolls: false });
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

/* The Game over pop-up (17 Dec; a reward moment since 19 Dec), with the numbers of Gandalf's screenshots. → what it must show. */
const LEVEL = { level: 8, into: 1833, need: 2300 }, WORN = [{ id: 'energy-physical', part: 'print', from: 10, to: 9 }];
const MANY = ['energy-physical', 'gym', 'michelle-iron-tuk', 'alyssa-bulldozer', 'energy-physical'].map((id, i) => ({ id, part: 'corners', from: 9 - i * .5, to: 8.5 - i * .5 }));
const ENDS = {
  'auto-win': { mode: 'watch', auto: true, winner: 0, mood: 'win', title: 'Your deck wins!', reward: { auto: true, coins: 200, perfect: true, packs: 1, left: 8, total: 41500, xp: [{ xp: 60, why: 'auto battle' }], level: LEVEL }, wear: WORN,
    tiles: ['+200 coins 41.500 now', '+1 pack for 3-0', '+60 XP auto battle'], xp: 'Level 8 · 1.833 / 2.300 XP', stats: ['Turns 22', 'Time 1 min', 'KOs 3–0', 'Paid fights left 8'], chips: 1 },
  'auto-capped': { mode: 'watch', auto: true, winner: 1, mood: 'loss', title: 'Your deck lost', reward: { auto: true, coins: 0, capped: true, left: 0, total: 41500, xp: [], level: LEVEL }, wear: [],
    tiles: [], text: ['No coins: you had your 10 paid fights today. You have 41.500 coins.', 'without a scratch'], stats: ['KOs 0–3', 'Paid fights left 0'] },
  'auto-draw': { mode: 'watch', auto: true, winner: null, mood: '', title: 'A draw', reward: { auto: true, coins: 0, left: 1, total: 900, xp: [{ xp: 40, why: 'draw' }], level: LEVEL }, wear: [],
    tiles: ['+0 coins 900 now', '+40 XP draw'], stats: ['Paid fights left 1'] },
  'bot-win-many-worn': { mode: 'bot', winner: 0, mood: 'win', title: 'You win!', reward: { coins: 200, perfect: true, challenge: true, packs: 6, wins: 37, losses: 23, total: 64252, xp: [{ xp: 100, why: 'win' }], level: LEVEL }, wear: MANY,
    tiles: ['+200 coins 64.252 now', '+1 pack for 3-0', '+5 packs Daily challenge', '+100 XP win'], stats: ['Record 37–23'], chips: 3, more: '+2 more' },
  'bot-level-up': { mode: 'bot', winner: 0, mood: 'win', title: 'You win!', reward: { coins: 200, wins: 38, losses: 23, total: 64452, xp: [{ xp: 100, why: 'win' }], level: { level: 9, into: 40, need: 2400 } }, wear: [],
    tiles: ['+200 coins 64.452 now', '+100 XP win'], xp: 'Level up! Level 9 · 40 / 2.400 XP' },
  'bot-loss': { mode: 'bot', winner: 1, mood: 'loss', title: 'The bot wins', reward: { coins: 0, wins: 6, losses: 3, total: 700, xp: [{ xp: 40, why: 'game played' }], level: LEVEL }, wear: WORN,
    tiles: ['+0 coins 700 now', '+40 XP game played'], stats: ['KOs 0–3', 'Record 6–3'], chips: 1 },
  watch: { mode: 'watch', winner: 1, mood: 'win', title: 'Bot 2 wins!', reward: null, wear: null, tiles: [], text: ['Bot vs Bot games don’t count for coins or wins.'] },
  stopped: { mode: 'bot', stopped: true, winner: null, mood: '', title: 'Stopped', reward: null, wear: null, tiles: [], text: ['Stopped before the end.'] },
  'live-win': { mode: 'live', winner: 0, mood: 'win', title: 'You win!', claim: { kind: 'paid', paid: 500, packs: 1, total: 41500, xp: [{ xp: 100, why: 'win' }], level: LEVEL, wear: WORN },
    tiles: ['+500 coins 41.500 now', '+1 pack', '+100 XP win'], stats: ['Turns 22', 'KOs 3–0'], chips: 1, main: 'Rematch' },
  'live-limit': { mode: 'live', winner: 1, mood: 'loss', title: 'Sander wins', claim: { kind: 'limit', total: 900, xp: [], level: LEVEL, wear: [] }, tiles: [], text: ['No coins: you had your', 'paid matches with Sander today.'], main: 'Rematch' }
};

const GLASS = 87;   // the ink under the glass (--ui-gloss, 34%): the blurred board shines through

async function openEnd(page, o) {
  const errors = await openMenu(page, o.mode === 'live' ? 'live' : o.mode === 'bot' ? 'bot' : o.auto ? 'auto' : 'watch');
  await page.evaluate((o) => {
    const st = window.UI.st, g = st.g, E = window.__bench.E;
    window.UI.closeSheet();
    g.players.forEach((p, i) => { if (!p.active) p.active = p.hand.find((c) => E.def(c).kind === 'mosje'); p.ko = new Array(o.winner === i ? 3 : 0).fill('x'); });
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
      test(kind + ': a reward moment that reads at a glance, one main button', async ({ page }) => {
        const errors = await openEnd(page, o), end = page.locator('#layer .panel.end');
        await page.waitForTimeout(50);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/end-' + kind + '-' + size + '.png' });
        await expect(end.locator('h2')).toHaveText(o.title);
        expect(await look(page)).toEqual({ solid: GLASS, mainActions: [o.main || 'Play again'], edges: [], small: [], cut: [], scrolls: false });
        const flat = (list) => list.map((t) => t.replace(/\s+/g, ' ').trim());
        expect(flat(await end.locator('.end-tile').allTextContents())).toEqual(o.tiles);
        for (const t of o.text || []) await expect(end).toContainText(t);
        if (o.xp) expect(flat([await end.locator('.end-xp p').textContent()])[0]).toBe(o.xp);
        const stats = flat(await end.locator('.end-stats > div').allTextContents());
        for (const t of o.stats || []) expect(stats).toContain(t);
        expect(stats.join(' ')).not.toMatch(/coins now/);
        await expect(end.locator('.wear-note > .wear-chips li')).toHaveCount(o.chips || 0);
        if (o.more) await expect(end.locator('.wear-more summary')).toHaveText(o.more);
        const shape = await end.evaluate((el) => {
          const px = (n) => parseFloat(getComputedStyle(n).fontSize), all = (q) => Array.from(el.querySelectorAll(q)), x = (n) => Math.round(n.getBoundingClientRect().left);
          const wide = (n) => n.scrollWidth > n.clientWidth + 1;
          return { mood: ['win', 'loss'].filter((c) => el.classList.contains(c)).join(''), art: !!el.querySelector('.end-art'), title: px(el.querySelector('h2')),
            numbers: all('.end-tile b').map(px), lefts: new Set(all('.end-title, .end-tiles, .end-xp, .end-stats, .wear-note, .row').map(x)).size,
            spill: all('.end-tile, .wear-chips li').filter(wide).length };
        });
        expect(shape.mood).toBe(o.mood);
        expect(shape.art).toBe(!!o.mood);
        expect(shape.title).toBeGreaterThanOrEqual(34);
        for (const n of shape.numbers) expect(n).toBeGreaterThanOrEqual(30);
        expect([shape.lefts, shape.spill]).toEqual([1, 0]);
        expect(errors).toEqual([]);
      });
    }
  });
}

test('Game over is glass, win or lose: the board is blurred behind it, and its boxes are one flat light fill', async ({ page }) => {
  for (const kind of ['bot-win-many-worn', 'bot-loss']) {
    await openEnd(page, ENDS[kind]);
    const css = (sel, prop) => page.locator('#layer ' + sel).first().evaluate((el, p) => getComputedStyle(el)[p], prop);
    expect(await css('.panel.end', 'backdropFilter')).toContain('blur(24px)');
    for (const box of ['.end-tile', '.wear-chips li']) expect([await css(box, 'backgroundImage'), await css(box, 'backgroundColor')]).toEqual(['none', 'rgba(255, 255, 255, 0.12)']);
  }
});

test('Game over: the XP bar fills from before to after, and stands still with reduced motion', async ({ page }) => {
  await page.goto(URL);
  await page.evaluate(() => window.UI.animSetting('normal'));
  await openEnd(page, ENDS['bot-loss']);
  const bar = page.locator('#layer .end-xp .lvl-bar i');
  const anim = () => bar.evaluate((el) => getComputedStyle(el).animationName);
  expect(await anim()).toBe('end-xp-fill');
  expect(await page.locator('#layer .end-xp').evaluate((el) => [el.style.getPropertyValue('--from'), el.style.getPropertyValue('--to')])).toEqual([(1793 / 2300).toFixed(3), (1833 / 2300).toFixed(3)]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await anim()).toBe('none');
});
