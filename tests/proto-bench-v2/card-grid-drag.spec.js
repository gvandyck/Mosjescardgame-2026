// Bench v2 battle: "Your deck" and the Welloe pile scroll when you drag them up or down with the mouse (Gandalf, 24 Dec 2026:
// "enable drag up/down to scroll"). A drag never opens the card you let go on; a normal click still does.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

const top = (page) => page.evaluate(() => Math.round(document.querySelector('#layer .panel.cg').scrollTop));
const cards = (page) => page.locator('#layer .panel.cg .cg-card');
const fill = (page) => change(page, (s) => { const p = s.players[0]; p.deck = []; p.discard = []; for (let i = 0; i < 33; i++) { p.deck.push({ uid: 'd' + i, id: 'energy-physical' }); p.discard.push({ uid: 'w' + i, id: 'energy-creative' }); } });

/* Press on the second row's middle card and move dy px, in steps. */
async function drag(page, dy) {
  const b = await page.locator('#layer .panel.cg').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x, y + dy / 2, { steps: 4 }); await page.mouse.move(x, y + dy, { steps: 4 });
  await page.mouse.up();
}

for (const [name, viewport] of [['1920 x 1080', { width: 1920, height: 1080 }], ['1366 x 768', { width: 1366, height: 768 }]]) {
  test.describe('mouse ' + name, () => {
    test.use({ viewport, ...DESK });
    for (const [what, pile] of [['your deck', 'deck'], ['the Welloe pile', 'wel']]) {
      test(what + ' follows the hand, and a drag opens no card', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        await board(page, { place: 0, hand: 5, discard: [0, 0] });
        await fill(page);
        await page.locator('#app [data-pile=' + pile + '][data-p="0"]').click();
        await expect(cards(page)).toHaveCount(33);
        await drag(page, -240);
        expect(Math.abs(await top(page) - 240)).toBeLessThanOrEqual(2);
        await expect(cards(page)).toHaveCount(33);   // still the list, not a card
        await drag(page, 140);
        expect(Math.abs(await top(page) - 100)).toBeLessThanOrEqual(2);
        await expect(cards(page)).toHaveCount(33);
        /* a click with a tiny shake is a click */
        const b = await cards(page).nth(7).boundingBox();
        await page.mouse.move(b.x + 40, b.y + 60); await page.mouse.down(); await page.mouse.move(b.x + 42, b.y + 62); await page.mouse.up();
        await expect(cards(page)).toHaveCount(0);
        expect(errors).toEqual([]);
      });
    }
    test('let go outside the panel: the list stays open, and the next click works', async ({ page }) => {
      await board(page, { place: 0, hand: 5, discard: [0, 0] });
      await fill(page);
      await page.locator('#app [data-pile=deck][data-p="0"]').click();
      const b = await page.locator('#layer .panel.cg').boundingBox();
      await page.mouse.move(b.x + 200, b.y + 300); await page.mouse.down();
      await page.mouse.move(b.x + 100, b.y + 200, { steps: 4 }); await page.mouse.move(b.x - 60, b.y + 150, { steps: 4 }); await page.mouse.up();
      await expect(cards(page)).toHaveCount(33);
      expect(Math.abs(await top(page) - 150)).toBeLessThanOrEqual(2);
      await page.locator('#layer .panel.cg [data-do=close]').click({ force: true });
      await expect(page.locator('#layer .panel')).toHaveCount(0);
    });
  });
}
