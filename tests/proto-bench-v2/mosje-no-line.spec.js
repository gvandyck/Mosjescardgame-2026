// Bench v2 (Gandalf, 15 Dec 2026): "the lines are purposefully only for other type cards": no frame line on a Mosje, in any finish.
// Run: BENCH_PORT=5691 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'mosje-no-line\.spec'
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const FINISHES = ['normal', 'holo', 'confetti', 'wavey', 'dubbel'];
const SHOT = process.env.SHOT_FILE;

test('Mosjes have no frame line in any finish; every other kind keeps its line', async ({ page }) => {
  await page.goto(URL);
  const rows = await page.evaluate((finishes) => {
    const box = document.createElement('div');
    document.body.appendChild(box);
    const out = window.MOSJES_DECK.cards.flatMap((c) => finishes.map((finish) => {
      box.innerHTML = window.MosjesCards.renderCard(c, { art: null, width: '120px', finish });
      const line = box.querySelector('.fline'), css = line && getComputedStyle(line);
      return { id: c.id, kind: c.kind, finish, line: !!line, rainbow: !!css && /conic-gradient/.test(css.backgroundImage), width: css && css.borderTopWidth };
    }));
    box.remove();
    return out;
  }, FINISHES);
  expect(new Set(rows.map((r) => r.kind)).size).toBe(5);
  expect(rows.filter((r) => r.kind === 'mosje' && r.line)).toEqual([]);
  const others = rows.filter((r) => r.kind !== 'mosje');
  expect(others.filter((r) => !r.line)).toEqual([]);
  // The rainbow line only in Confetti and Wavey; the plain coloured one everywhere else.
  for (const r of others) {
    const foil = r.finish === 'confetti' || r.finish === 'wavey';
    expect(r.rainbow, r.id + ' ' + r.finish).toBe(foil);
    expect(r.width === '0px', r.id + ' ' + r.finish).toBe(foil);
  }
});

test('a slabbed Confetti Mosje has the clean black frame, a slabbed Confetti Piecie its rainbow line', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => {
    const art = (id) => { const c = window.MOSJES_DECK.cards.find((x) => x.id === id); return [c, window.UI.art(c)]; };
    const slab = (cardId, i) => window.MosjesSlabs.slab({ id: 't' + i, cardId, grade: 9, finish: 'confetti', cert: i, at: 1 }, { width: '440px' });
    const [coert, pic] = art('coert-tech-savant');
    document.body.innerHTML = '<div id="t" class="slabs-page" style="position:fixed;inset:0;z-index:9999;background:#15131a;display:flex;gap:70px;align-items:center;justify-content:center">' +
      '<div id="dj">' + slab('dj-8020', 1) + '</div>' + window.MosjesCards.renderCard(coert, { art: pic, width: '440px', finish: 'wavey' }) +
      '<div id="pi">' + slab('kleine-taks', 2) + '</div></div>';
  });
  await page.waitForLoadState('networkidle');
  if (SHOT) { await page.waitForTimeout(600); await page.screenshot({ path: SHOT }); }
  await expect(page.locator('#dj .mc.fin-confetti .fline')).toHaveCount(0);
  await expect(page.locator('#pi .mc.fin-confetti .fline')).toBeVisible();
});
