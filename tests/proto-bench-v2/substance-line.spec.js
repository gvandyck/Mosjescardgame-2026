// Every Substance card says so on its type line, also the ones that are not a Piecie (Gandalf, 26 Dec 2026: "yes print it").
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs substance-line
import { test, expect } from '@playwright/test';

const WANT = {
  turblow: ['Special Energy · Substance · max 2', 'special energy · substance', 'Special Energy · Substance'],
  'coerts-bong': ['Special Energy · Substance · max 2', 'special energy · substance', 'Special Energy · Substance'],
  'fles-fireman': ['Special Energy · Substance · max 2', 'special energy · substance', 'Special Energy · Substance'],
  'ff-haaltje-nemen': ['Snelle · Substance · reaction', 'snelle · substance · reaction', 'Snelle · Substance']
};

test('the type line and the edge print Substance, on one line inside the card', async ({ page }) => {
  await page.goto('/prototypes/bench-v2/index.html?local');
  const got = await page.evaluate(async (ids) => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-wrap:wrap;gap:8px;background:#111';
    document.body.append(box);
    await document.fonts.ready;
    const out = {};
    for (const id of ids) for (const w of [150, 340]) {
      const c = window.MOSJES_DECK.cards.find((x) => x.id === id);
      box.innerHTML = window.MosjesCards.renderCard(c, { art: null, width: w + 'px' });
      const card = box.querySelector('.mc').getBoundingClientRect(), tag = box.querySelector('.tag');
      const r = document.createRange(); r.selectNodeContents(tag);
      const t = r.getBoundingClientRect();
      const e = box.querySelector('.elab.l span').getBoundingClientRect();
      out[id + w] = { tag: tag.textContent, edge: box.querySelector('.elab.l').textContent, kind: window.MosjesMarketKinds.kindLine(c),
        fits: t.right <= card.right - card.width * .05 && e.top >= card.top && e.bottom <= card.bottom, lines: new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size };
    }
    return out;
  }, Object.keys(WANT));
  for (const [id, [tag, edge, kind]] of Object.entries(WANT)) for (const w of [150, 340]) expect(got[id + w], id).toEqual({ tag, edge, kind, fits: true, lines: 1 });
});

test('a card without the tag keeps its line; a Piecie does not say it twice', async ({ page }) => {
  await page.goto('/prototypes/bench-v2/index.html?local');
  const bad = await page.evaluate(() => window.MOSJES_DECK.cards.filter((c) => c.kind !== 'mosje').filter((c) => {
    const d = document.createElement('div'); d.innerHTML = window.MosjesCards.renderCard(c, { art: null });
    return d.querySelector('.tag').textContent.split('Substance').length - 1 !== (c.substance ? 1 : 0);
  }).map((c) => c.id));
  expect(bad).toEqual([]);
});
