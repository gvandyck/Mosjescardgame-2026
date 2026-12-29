// Bench v2 (Gandalf, 19 Dec 2026): DJ 80/20's Drop de Beat card face shows 40/120 and its dice text.
// Run: BENCH_PORT=5691 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'dj-drop-de-beat\.spec'   (SHOT_FILE=... for a picture)
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOT = process.env.SHOT_FILE;

test('the DJ 80/20 card face shows Drop de Beat 40/120 with its dice text', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => {
    const c = window.MOSJES_DECK.cards.find((x) => x.id === 'dj-8020');
    document.body.innerHTML = '<div id="t" style="position:fixed;inset:0;z-index:9999;background:#15131a;display:flex;align-items:center;justify-content:center">' +
      window.MosjesCards.renderCard(c, { art: window.UI.art(c), width: '520px' }) + '</div>';
  });
  await page.waitForLoadState('networkidle');
  const card = page.locator('#t .mc');
  await expect(card).toContainText('Drop de Beat');
  await expect(card).toContainText('40/120');
  await expect(card).toContainText('Roll 3 dice. If 2 or more are 4+: 120 damage. Otherwise 40.');
  if (SHOT) { await page.waitForTimeout(600); await page.screenshot({ path: SHOT }); }
});
