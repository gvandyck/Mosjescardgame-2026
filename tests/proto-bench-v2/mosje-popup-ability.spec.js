// Gandalf, 24 Dec 2026: "the CARD should contain all effects (like IRL)" ... "the pop-up when you click the card should have FULL info".
// The card in the battle pop-up shows the ability; "What's active" next to it does not say it a second time. The board tiles stay clean.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function board(page, id, damage = 0) {
  await page.goto(URL);
  await page.evaluate(([id, damage]) => {
    const b = window.__bench, E = b.E;
    b.start('popup-ability', 'hot');
    const s = b.st.g, mk = (cid, n) => ({ uid: 'x' + n, id: cid });
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0; s.place = null; s.places = [null, null];
    const m = E.toPlay(mk(id, 1));
    m.damage = damage; m.energy = [mk('energy-creative', 2)];
    s.players[0].active = m; s.players[0].bench = [];
    s.players[0].hand = [mk('tuk-healing-spirit', 8)];
    s.players[1].active = E.toPlay(mk('gandoe-cloude-wizard', 6));
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  }, [id, damage]);
}
const openMosje = async (page) => {
  await page.locator('#app [data-mos=x1]').click();
  await expect(page.locator('#layer .panel.md')).toBeVisible();
};

for (const [name, width, height] of [['desktop', 1920, 1080], ['laptop', 1366, 768], ['phone', 390, 844]]) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, isMobile: name === 'phone', hasTouch: name === 'phone' });

    test('the card in the pop-up has the ability, said once', async ({ page }) => {
      await board(page, 'tuk-healing-spirit', 30);
      await expect(page.locator('#app [data-mos=x1]')).not.toContainText('Once during your turn');
      await openMosje(page);
      await expect(page.locator('#layer .md-left .mc .ability p')).toContainText('Kattenknuffel. Once during your turn');
      await expect(page.locator('#layer .md-left .mc .ability b')).toHaveText('Kattenknuffel.');
      await expect(page.locator('#layer .md-left .mc .ability p')).toHaveCSS('color', 'rgb(255, 255, 255)');
      await expect(page.locator('#layer .md-act')).not.toContainText('Once during your turn');
      if (SHOTS) { await page.waitForTimeout(400); await page.screenshot({ path: SHOTS + '/tuk-' + name + '.png' }); }
    });

    test('on every Mosje the text is readable and never touches the name or HP', async ({ page }) => {
      await board(page, 'tuk-healing-spirit');
      const rows = await page.evaluate(() => {
        const { E, st } = window.__bench, UI = window.UI;
        return window.MOSJES_DECK.cards.filter((c) => c.kind === 'mosje').map((c) => {
          UI.closeSheet();
          st.g.players[0].active = E.toPlay({ uid: 'x1', id: c.id });
          UI.render(); UI.inspectMos('x1', true);
          const mc = document.querySelector('#layer .md-left .mc'), box = (q) => mc.querySelector(q).getBoundingClientRect();
          return { id: c.id, ability: !!c.ability === !!mc.querySelector('.ability'), gap: box('.mbody').top - box('.hd').bottom,
            size: Math.min(99, ...Array.from(mc.querySelectorAll('.ability p, .atk .at')).map((p) => parseFloat(getComputedStyle(p).fontSize))) };
        });
      });
      expect(rows.length).toBeGreaterThan(20);
      expect(rows.filter((r) => !r.ability || r.gap < 8 || r.size < 12)).toEqual([]);
      if (SHOTS) {
        await page.evaluate(() => { const { E, st } = window.__bench; window.UI.closeSheet(); st.g.players[0].active = E.toPlay({ uid: 'x1', id: 'coert-kasteluck' }); window.UI.render(); window.UI.inspectMos('x1', true); });
        await page.screenshot({ path: SHOTS + '/longest-' + name + '.png' });
      }
    });
  });
}

test('a hand card you tap shows its ability too', async ({ page }) => {
  await board(page, 'jeffrey-strongman');
  await page.evaluate(() => window.UI.inspectHand('x8'));
  await expect(page.locator('#layer .panel.look .mc .ability p')).toContainText('Kattenknuffel');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/hand-phone.png' });
});

test('Alyssa: her bonus is listed only while it is on', async ({ page }) => {
  await board(page, 'alyssa-bulldozer', 40);
  await openMosje(page);
  await expect(page.locator('#layer .md-line')).toHaveCount(0);
  await board(page, 'alyssa-bulldozer', 50);
  await openMosje(page);
  await expect(page.locator('#layer .md-line')).toHaveText(['Attacks do +40Ability']);
});
