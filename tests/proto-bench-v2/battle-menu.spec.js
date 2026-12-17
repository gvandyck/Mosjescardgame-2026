// Bench v2 (Gandalf, 17 Dec 2026, "ui fix here pls"): the in-battle Menu. Nothing shows through it, mint is only for the
// chosen settings, no borders, big enough buttons, and it fits without scrolling on Full HD and on a Pixel 8 Pro.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs battle-menu.spec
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
  const buttons = Array.from(panel.querySelectorAll('button')), name = (b) => (b.textContent || b.getAttribute('aria-label')).trim();
  return {
    solid: rgba(getComputedStyle(panel).backgroundColor)[3],
    mintActions: buttons.filter((b) => !b.hasAttribute('aria-pressed') && green(getComputedStyle(b).backgroundColor)).map(name),
    edges: [panel].concat(buttons).filter(edge).map((e) => (e === panel ? 'panel' : name(e))),
    small: buttons.filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(name),
    cut: buttons.filter((b) => b.scrollWidth > b.clientWidth + 1).map(name),
    scrolls: panel.scrollHeight > panel.clientHeight + 1
  };
});
const DO = { auto: ['close', 'log', 'rules', 'copyDebug', 'restart', 'stop', 'home'], bot: ['close', 'log', 'rules', 'copyDebug', 'restart', 'stop', 'newGame', 'home'] };
DO.watch = DO.bot;
DO.live = ['close', 'log', 'rules', 'giveUp', 'games'];

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport, deviceScaleFactor: 1, isMobile: size === 'phone', hasTouch: size === 'phone' });
    for (const kind of ['auto', 'bot', 'watch', 'live']) {
      test('Menu (' + kind + '): solid, calm, nothing missing, fits', async ({ page }) => {
        const errors = await openMenu(page, kind);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/menu-' + kind + '-' + size + '.png' });
        expect(await look(page)).toEqual({ solid: 255, mintActions: [], edges: [], small: [], cut: [], scrolls: false });
        for (const d of DO[kind]) await expect(page.locator('#layer [data-do=' + d + ']')).toHaveCount(1);
        await expect(page.locator('#layer [data-do=speed]')).toHaveCount(kind === 'bot' || kind === 'live' ? 0 : 4);
        if (kind === 'live') await expect(page.locator('#layer .panel p').first()).toContainText('Friend match vs Sander');
        await page.locator('#layer').getByRole('button', { name: 'Close', exact: true }).click();
        await expect(page.locator('#layer .panel')).toHaveCount(0);
        expect(errors).toEqual([]);
      });
    }
  });
}
