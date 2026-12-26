// Bench v2 (Gandalf, 26 Dec 2026): "weird; the card in my hand seems translucent?" A hand card you can't play now was
// drawn half see-through, so the board and the cards behind it showed through its text. It is darker instead, never
// see-through, and the card you lift with the mouse shows in full.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

const HAND = ['kannetje-melk', 'energy-physical', 'kannetje-melk', 'energy-physical'];
/* Every Mosje already has Energy this turn: no Energy in the hand can be played. */
const spent = (s) => { const pl = s.players[0]; [pl.active, ...pl.bench].forEach((m) => { m.energyAttached = true; }); };
const looks = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#app .hand .handbtn')).map((el) => {
  let see = 1;
  for (let n = el; n && n !== document.body; n = n.parentElement) see *= +getComputedStyle(n).opacity;
  return { dim: el.classList.contains('dim'), see, filter: getComputedStyle(el).filter };
}));

for (const [name, use] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }], ['phone 390 x 844', { viewport: { width: 390, height: 844 } }]]) {
  test.describe(name, () => {
    test.use(use);

    test('a hand card you cannot play is darker, never see-through', async ({ page }) => {
      await board(page, { place: null, hand: HAND });
      await change(page, spent);
      const cards = await looks(page), dim = cards.filter((c) => c.dim);
      expect(dim.length).toBeGreaterThan(0);
      cards.forEach((c) => expect(c.see).toBe(1));
      dim.forEach((c) => expect(c.filter).toContain('brightness'));
    });
  });
}

test.describe('the lifted card', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, ...DESK });
  test('is solid and at full brightness, playable or not', async ({ page }) => {
    await board(page, { place: null, hand: HAND });
    await change(page, spent);
    const card = page.locator('#app .dcard.dim').first(), b = await card.boundingBox();
    await page.mouse.move(b.x + b.width / 2, 1040);
    const lifted = page.locator('#app .dcard.dim.lift');
    await expect(lifted).toHaveCount(1);
    await expect(lifted).toHaveCSS('opacity', '1');
    await expect(lifted).toHaveCSS('filter', 'none');
  });
});
