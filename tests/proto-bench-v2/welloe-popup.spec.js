// Bench v2 battle: the opened Welloe pile and your own deck list (Gandalf, 24 Dec 2026).
// Welloe pile: all cards of one pile, newest first, with a button for each player's pile; both players may see both.
// Deck: only your own deck opens, sorted, never in draw order, and opening it changes nothing in the game (no shuffle).
// One reusable card grid (js/ui/card-grid.js): desktop a panel in the middle with 5 per row, phone a sheet with 3 per row.
import { test, expect } from '@playwright/test';
import { DESK, board, change } from './welloe-setup.js';

const shown = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#layer .cg-card')).map((el) => el.dataset.uid));
const pileOf = (page, p) => page.evaluate((p) => window.UI.st.g.players[p].discard.map((c) => String(c.uid)).reverse(), p);
const tabs = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#layer .panel.cg .seg button')).map((b) => [b.textContent, b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true']));

for (const [name, use, perRow] of [['desktop 1920 x 1080', { viewport: { width: 1920, height: 1080 }, ...DESK }, 5], ['phone 390 x 844', { viewport: { width: 390, height: 844 } }, 3]]) {
  test.describe(name, () => {
    test.use(use);
    const desk = perRow === 5;

    test('the Welloe pile opens on the pile you tapped, newest first, and switches between the two piles', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: 0, hand: 5, discard: [9, 3] });
      const them = await page.evaluate(() => window.UI.st.g.players[1].name);
      await page.locator('#app [data-pile=wel][data-p="0"]').click();
      const panel = page.locator('#layer .panel.cg');
      await expect(panel.locator('h2')).toHaveText('Welloe pile');
      await expect(panel).toHaveAttribute('aria-label', 'Welloe pile');
      expect(await shown(page)).toEqual(await pileOf(page, 0));
      expect((await tabs(page)).map((t) => t[0])).toEqual(['You 9', them + ' 3']);
      expect((await tabs(page)).map((t) => t[1])).toEqual([true, false]);
      /* no help text: a title, the close button, the two buttons and the cards */
      expect(await panel.evaluate((el) => Array.from(el.children).map((c) => c.className.split(' ')[0]))).toEqual(['cg-head', 'seg', 'cg-grid']);
      await panel.locator('.seg button').nth(1).click();
      expect(await shown(page)).toEqual(await pileOf(page, 1));
      expect((await tabs(page)).map((t) => t[1])).toEqual([false, true]);
      /* opened from their pile: it starts on theirs */
      await panel.locator('[data-do=close]').click();
      await expect(page.locator('#layer .panel')).toHaveCount(0);
      await page.locator('#app [data-pile=wel][data-p="1"]').click();
      expect(await shown(page)).toEqual(await pileOf(page, 1));
      expect((await tabs(page)).map((t) => t[1])).toEqual([false, true]);
      expect(errors).toEqual([]);
    });

    test('it works with 0, 1 and 30 cards: ' + perRow + ' per row, and the panel scrolls', async ({ page }) => {
      await board(page, { place: 0, hand: 5, discard: [0, 0] });
      for (const n of [0, 1, 30]) {
        await change(page, (s, UI, n) => { const pl = s.players[0]; pl.deck = pl.deck.concat(pl.discard); pl.discard = []; for (let i = 0; i < n; i++) pl.discard.push(pl.deck[i % pl.deck.length].uid ? { uid: 'w' + i, id: pl.deck[i % pl.deck.length].id } : null); }, n);
        await page.locator('#app [data-pile=wel][data-p="0"]').click();
        const panel = page.locator('#layer .panel.cg');
        await expect(panel.locator('.cg-card')).toHaveCount(n);
        expect((await tabs(page))[0][0]).toBe('You ' + n);
        expect(await shown(page)).toEqual(await pileOf(page, 0));
        const box = await panel.evaluate((el) => {
          const r = el.getBoundingClientRect(), cards = Array.from(el.querySelectorAll('.cg-card')).map((c) => { const b = c.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top + el.scrollTop), Math.round(b.width)]; });
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, scrolls: el.scrollHeight > el.clientHeight + 1, overflow: getComputedStyle(el).overflowY, cards, vw: innerWidth, vh: innerHeight };
        });
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(box.vw);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(box.vh + 0.5);
        if (desk) {
          expect(box.width).toBeLessThanOrEqual(980);
          expect(Math.abs((box.left + box.right) / 2 - box.vw / 2)).toBeLessThan(1);            // a panel in the middle
        } else expect(box.vh - box.bottom).toBeLessThanOrEqual(12);                                 // a sheet from the bottom, like every sheet on the phone
        if (n === 30) {
          const firstRow = box.cards.filter((c) => c[1] === box.cards[0][1]);
          expect(firstRow.length).toBe(perRow);
          expect(new Set(box.cards.map((c) => c[2])).size).toBe(1);                               // every card the same size
          expect(box.scrolls).toBe(true);
          expect(['auto', 'scroll']).toContain(box.overflow);
        }
        await page.keyboard.press('Escape');
        await expect(page.locator('#layer .panel')).toHaveCount(0);
      }
    });

    test('Esc, the close button and a tap outside close it; a card opens big and Back returns to the pile', async ({ page }) => {
      await board(page, { place: 0, hand: 5, discard: [9, 3] });
      const pile = page.locator('#app [data-pile=wel][data-p="1"]'), panel = page.locator('#layer .panel.cg');
      await pile.click(); await expect(panel).toBeVisible();
      await page.keyboard.press('Escape'); await expect(panel).toHaveCount(0);
      await pile.click(); await expect(panel).toBeVisible();
      await panel.locator('[data-do=close]').click(); await expect(panel).toHaveCount(0);
      await pile.click(); await expect(panel).toBeVisible();
      await page.locator('#layer .scrim').click({ position: { x: 6, y: 6 } }); await expect(panel).toHaveCount(0);
      /* read a card big with the normal card sheet, then back to the same pile */
      await pile.click();
      const want = await pileOf(page, 1);
      const card = panel.locator('.cg-card').nth(1), cardName = await card.getAttribute('aria-label');
      await card.click();
      await expect(page.locator('#layer .panel.look .cardwrap')).toBeVisible();
      await expect(page.locator('#layer .panel.look')).toContainText(cardName.split(' ')[0]);
      await expect(page.locator('#layer [data-do=back]')).toHaveText('Back');
      await page.locator('#layer [data-do=back]').click();
      await expect(panel.locator('h2')).toHaveText('Welloe pile');
      expect(await shown(page)).toEqual(want);
      expect((await tabs(page)).map((t) => t[1])).toEqual([false, true]);
    });

    test('your deck opens from your own stack: sorted, never in draw order, and nothing in the game changes', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await board(page, { place: 0, hand: 5, discard: [3, 3] });
      const before = await page.evaluate(() => JSON.stringify(window.UI.st.g));
      await page.locator('#app [data-pile=deck][data-p="0"]').click();
      const panel = page.locator('#layer .panel.cg');
      const deck = await page.evaluate(() => { const E = window.__bench.E; return window.UI.st.g.players[0].deck.map((c) => ({ uid: String(c.uid), kind: E.def(c).kind, name: E.full(c) })); });
      await expect(panel.locator('h2')).toHaveText('Your deck ' + deck.length);
      await expect(panel.locator('.seg')).toHaveCount(0);                    // one deck only: no button for the other player
      const list = await shown(page);
      expect(list.slice().sort()).toEqual(deck.map((c) => c.uid).sort());   // every card of the deck, once
      expect(list).not.toEqual(deck.map((c) => c.uid));                      // not the order you draw them in
      const rank = ['mosje', 'piecie', 'snelle', 'place', 'energy'], by = {};
      deck.forEach((c) => { by[c.uid] = c; });
      const rows = list.map((u) => by[u]);
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1], b = rows[i];
        expect(rank.indexOf(a.kind)).toBeLessThanOrEqual(rank.indexOf(b.kind));
        if (a.kind === b.kind) expect(a.name.localeCompare(b.name)).toBeLessThanOrEqual(0);
      }
      /* the same list whatever the draw order is: turn the deck around and open it again */
      const ids = (uids) => uids.map((u) => by[u].name);
      await page.keyboard.press('Escape');
      await change(page, (s) => { s.players[0].deck.reverse(); });
      await page.locator('#app [data-pile=deck][data-p="0"]').click();
      expect(ids(await shown(page))).toEqual(ids(list));
      await page.keyboard.press('Escape');
      await change(page, (s) => { s.players[0].deck.reverse(); });
      expect(await page.evaluate(() => JSON.stringify(window.UI.st.g))).toBe(before);   // no shuffle, no dice used, nothing moved
      /* a card opens big, Back returns to the deck */
      await page.locator('#app [data-pile=deck][data-p="0"]').click();
      await panel.locator('.cg-card').first().click();
      await expect(page.locator('#layer .panel.look .cardwrap')).toBeVisible();
      await page.locator('#layer [data-do=back]').click();
      await expect(panel.locator('h2')).toHaveText('Your deck ' + deck.length);
      expect(errors).toEqual([]);
    });

    test('the other player\'s deck never opens', async ({ page }) => {
      await board(page, { place: 0, hand: 5 });
      const theirs = page.locator('#app [data-pile=deck][data-p="1"]');
      expect(await theirs.evaluate((el) => [el.tagName, el.dataset.do || '', getComputedStyle(el).cursor])).toEqual(['DIV', '', 'auto']);
      await theirs.click({ force: true });
      await expect(page.locator('#layer .panel')).toHaveCount(0);
      /* not through the code either: the list is always the deck of the player at the bottom */
      await page.evaluate(() => window.UI.deckSheet());
      const mine = await page.evaluate(() => window.UI.st.g.players[0].deck.map((c) => String(c.uid)).sort());
      expect((await shown(page)).sort()).toEqual(mine);
      await page.keyboard.press('Escape');
      /* hot-seat: after the phone is passed, the list is the other player's own deck */
      await change(page, (s, UI) => { UI.st.viewer = 1; });
      await page.locator('#app [data-pile=deck][data-p="1"]').click();
      const p2 = await page.evaluate(() => window.UI.st.g.players[1].deck.map((c) => String(c.uid)).sort());
      expect((await shown(page)).sort()).toEqual(p2);
      expect(await page.locator('#app [data-pile=deck][data-p="0"]').evaluate((el) => el.tagName)).toBe('DIV');
    });
  });
}
