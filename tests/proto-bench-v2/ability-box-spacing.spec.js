// Gandalf, 26 Dec 2026: "fix spacing in the ability text". In the zoom views the word ABILITY sat on top of its text and against
// the box's top edge: those views set line-height 0 around the card, so the label had no height of its own.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs ability-box-spacing. Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

for (const [name, width, height] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, isMobile: name === 'phone', hasTouch: name === 'phone' });

    test('zoomed in, every ability box has room above and under its label, and never touches the name', async ({ page }) => {
      await page.goto('/prototypes/bench-v2/index.html?local');
      const open = (id) => page.evaluate((id) => {
        const c = window.MOSJES_DECK.cards.find((x) => x.id === id);
        document.querySelectorAll('.czoom').forEach((z) => z.remove());
        window.MosjesCardZoom.open(window.MosjesCards.renderCard(c, { art: window.UI.art(c), width: 'min(94vw, calc(76vh * 5 / 7))', ability: true }), c.name);
      }, id);
      const ids = await page.evaluate(() => window.MOSJES_DECK.cards.filter((c) => c.kind === 'mosje' && c.ability).map((c) => c.id));
      expect(ids.length).toBeGreaterThan(5);
      const bad = [];
      for (const id of ids) {
        await open(id);
        const r = await page.locator('.czoom .mc').evaluate((mc) => {
          const box = (q) => { const e = mc.querySelector(q); return { top: e.getBoundingClientRect().top, bottom: e.getBoundingClientRect().bottom, size: parseFloat(getComputedStyle(e).fontSize) }; };
          const a = box('.ability'), l = box('.ability .lab'), p = box('.ability p'), em = a.size;
          return { label: (l.bottom - l.top) / l.size, above: (l.top - a.top) / em, between: (p.top - l.bottom) / em, under: (a.bottom - p.bottom) / em,
            name: box('.mbody').top - box('.hd').bottom };
        });
        if (r.label < 1 || r.above < .6 || r.between < .2 || r.under < .5 || r.name < 8) bad.push({ id, ...r });
      }
      expect(bad).toEqual([]);
      if (process.env.SHOT_DIR) for (const id of ['dj-8020', 'coert-kasteluck']) {
        if (!ids.includes(id)) continue;
        await open(id); await page.waitForTimeout(800);
        await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-' + id + '.png' });
      }
    });
  });
}
