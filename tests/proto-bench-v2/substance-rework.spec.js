// Bench v2 (Gandalf, 19 Dec 2026): Substances that work over 3 turns show an hourglass with the turns left on the tile,
// and Larry's card face has the new text.
// Run: BENCH_PORT=5691 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'substance-rework\.spec'   (SHOT_DIR=... for pictures)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOT = process.env.SHOT_DIR;

test('a Mosje with Larry on it shows the turns left; with a tool too, both badges', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => {
    const E = window.MosjesEngine, UI = window.UI;
    const s = E.newGame({ seed: 'shot' });
    const a = E.toPlay({ uid: 'm1', id: 'gandoe-destroyer' }), b = E.toPlay({ uid: 'm2', id: 'michelle-iron-tuk' });
    a.damage = 40; a.subs = [{ uid: 'c1', id: 'larry-zegeltje', left: 2 }];
    b.tools = [{ uid: 'c2', id: 'malibu-cola', left: 3 }];
    b.energy = [{ uid: 'c3', id: 'dikke-jonko', left: 1 }, { uid: 'c4', id: 'energy-physical' }];
    s.players[0].active = a; s.players[0].bench = [b];
    document.body.innerHTML = '<div id="t" style="position:fixed;inset:0;z-index:9999;background:#15131a;display:flex;gap:40px;align-items:center;justify-content:center">' +
      UI.tile(s, a, { width: '300px' }) + UI.tile(s, b, { width: '300px' }) + '</div>';
  });
  await page.waitForLoadState('networkidle');
  const tiles = page.locator('#t .tile');
  await expect(tiles.nth(0).locator('.subbadge')).toHaveText('2');
  await expect(tiles.nth(1).locator('.subbadge')).toHaveText('3');
  await expect(tiles.nth(1).locator('.toolbadge')).toHaveText('1');
  await expect(tiles.nth(0)).toHaveAttribute('aria-label', /a Substance works 2 more turns/);
  if (SHOT) { await page.waitForTimeout(600); await page.screenshot({ path: SHOT + '/substance-tile-turns-left.png' }); }
});

test('Larry card face shows the 3-turn text', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => {
    const c = window.MOSJES_DECK.cards.find((x) => x.id === 'larry-zegeltje');
    document.body.innerHTML = '<div id="t" style="position:fixed;inset:0;z-index:9999;background:#15131a;display:flex;align-items:center;justify-content:center">' +
      window.MosjesCards.renderCard(c, { art: window.UI.art(c), width: '520px' }) + '</div>';
  });
  await page.waitForLoadState('networkidle');
  await expect(page.locator('#t .mc')).toContainText('At the start of your next 3 turns, roll 1 die for it.');
  if (SHOT) { await page.waitForTimeout(600); await page.screenshot({ path: SHOT + '/substance-larry-card.png' }); }
});
