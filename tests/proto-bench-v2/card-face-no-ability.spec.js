// 23 Dec 2026 (Gandalf): the Mosje ability box is off the card face; the zoom / look-closer views still show it.
// The data keeps the text either way.
import { test, expect } from '@playwright/test';

test('Tuk face has no ability box; with ability: true it shows the text', async ({ page }) => {
  await page.goto('/prototypes/bench-v2/cards.html');
  const r = await page.evaluate(() => {
    const tuk = MOSJES_DECK.cards.find((c) => c.id === 'tuk-healing-spirit');
    const face = MosjesCards.renderCard(tuk, { art: null });
    const zoom = MosjesCards.renderCard(tuk, { art: null, ability: true });
    return {
      data: tuk.ability,
      faceHasBox: face.indexOf('class="ability"') >= 0,
      zoomHasBox: zoom.indexOf('class="ability"') >= 0,
      zoomHasText: zoom.indexOf('Once during your turn: choose one of your Mosjes') >= 0,
    };
  });
  expect(r.data).toBe('Kattenknuffel. Once during your turn: choose one of your Mosjes and roll 1 die. 1–3: remove 10 damage. 4+: remove 30 damage.');
  expect(r.faceHasBox).toBe(false);
  expect(r.zoomHasBox).toBe(true);
  expect(r.zoomHasText).toBe(true);
});
