import { test, expect } from '@playwright/test';
// The card's kind label (PIECIE · TOOL · GEAR) must never touch the effect text, at any card size (store.css .tag leaked onto it).
test('card kind label stays under the effect text at every size', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/prototypes/bench-v2/index.html?local');
  const r = await page.evaluate(() => {
    const d = window.MosjesEngine.def('senor-wests-sombrero'), out = [];
    for (const w of [120, 200, 260, 420, 600]) {
      const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:0;top:0;z-index:99999';
      el.innerHTML = window.MosjesCards.renderCard(d, { art: window.UI.art(d), width: w + 'px', finish: 'holo' });
      document.body.appendChild(el);
      const b = el.querySelector('.body').getBoundingClientRect(), t = el.querySelector('.tag').getBoundingClientRect();
      out.push({ w, gap: t.top - b.bottom, bg: getComputedStyle(el.querySelector('.tag')).backgroundColor });
      el.remove();
    }
    return out;
  });
  for (const x of r) { expect(x.gap, 'card ' + x.w + 'px').toBeGreaterThanOrEqual(0); expect(x.bg).toBe('rgba(0, 0, 0, 0)'); }
});
