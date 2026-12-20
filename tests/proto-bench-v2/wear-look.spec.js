// Card wear v4 (19 Dec 2026): many condition cards on one page share ONE set of filters and never clash on an id.
// Run: BENCH_PORT=5591 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs wear-look
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

test('Many worn cards on one page: shared filters once, every id unique, the marks really draw', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesSave.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); });
  await page.goto(URL + '#profile');
  const res = await page.evaluate(() => {
    const S = window.MosjesStore, ids = ['jeffrey-strongman', 'binti-sharp-tongue', 'michelle-iron-tuk'], box = document.createElement('div');
    let html = '';
    for (let i = 0; i < 40; i++) {
      const s = 1 + (i % 19) / 2, d = S.card(ids[i % 3]);
      html += window.MosjesCards.renderCard(d, { art: S.art(d.art), width: '120px', finish: i % 4 ? 'normal' : 'holo', condition: { centering: s, corners: s, surface: 11 - s, print: s } });
    }
    box.innerHTML = html;
    document.body.appendChild(box);
    const all = [...document.querySelectorAll('[id]')].map((e) => e.id), dup = all.filter((id, i) => all.indexOf(id) !== i);
    const defs = document.getElementById('mw-defs');
    // every url(#...) a worn layer points to exists, and sits in the shared defs
    const refs = new Set();
    box.querySelectorAll('.mw [filter], .mw [mask]').forEach((el) => ['filter', 'mask'].forEach((a) => { const m = (el.getAttribute(a) || '').match(/url\(#([^)]+)\)/); if (m) refs.add(m[1]); }));
    const missing = [...refs].filter((id) => !defs.querySelector('#' + id));
    return { dup, defsCount: document.querySelectorAll('#mw-defs').length, defsShown: getComputedStyle(defs).display, refs: refs.size, missing,
      layers: box.querySelectorAll('.mc-cond .mw').length, cards: box.querySelectorAll('.mc-cond').length };
  });
  expect(res.cards).toBe(40);
  expect(res.dup).toEqual([]);
  expect(res.defsCount).toBe(1);
  expect(res.defsShown).not.toBe('none');   // a filter inside a display:none SVG can stop working
  expect(res.refs).toBeGreaterThan(5);
  expect(res.missing).toEqual([]);
  expect(res.layers).toBeGreaterThan(100);
  expect(errors).toEqual([]);
});
