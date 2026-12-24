// The card in the battle pop-up must look exactly like the same card anywhere else (Gandalf, 24 Dec 2026: "the small vertical
// texts' black bars stick out"). The caption's text styles leaked onto the card, so its edge labels, HP and damage changed size.
import { test, expect } from '@playwright/test';

const SHOTS = process.env.SHOT_DIR;
const CARDS = ['alyssa-bulldozer', 'parkour-west', 'kannetje-melk'];

async function open(page, id, ko) {
  await page.evaluate(([cid, isKo]) => {
    const UI = window.UI;
    const def = window.MosjesEngine.def(cid);
    clearTimeout(UI.st.botTimer); UI.st.paused = true;
    UI.clearPopups(); UI.closeSheet();
    UI.popQueue.push({ id: def.id, lines: ['Tuk plays ' + def.name + '.', 'Alyssa heals 30.'], who: 1, ko: isKo });
    UI.showPopups();
  }, [id, !!ko]);
  await expect(page.locator('#popup .pcard .mc')).toBeVisible();
  await page.waitForTimeout(250);
}

for (const [name, use] of [
  ['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }],
  ['phone', { viewport: { width: 390, height: 844 } }]
]) {
  test.describe(name, () => {
    test.use(use);
    test('the pop-up card is the normal card: edge labels stay in the black frame, no text changes size', async ({ page }) => {
      await page.goto('/prototypes/bench-v2/index.html?local');
      await page.evaluate(() => window.__bench.start('desk-fan', 'bot'));
      for (const id of CARDS) {
        await open(page, id);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-' + id + '.png' });
        const r = await page.evaluate(() => {
          const card = document.querySelector('#popup .pcard .mc'), twin = card.cloneNode(true);
          const look = (mc) => [...mc.querySelectorAll('*')].filter((e) => e.textContent.trim() && !e.children.length)
            .map((e) => { const c = getComputedStyle(e); return [e.textContent.trim(), c.fontFamily, c.fontWeight, c.fontSize, c.lineHeight, c.color].join(' | '); });
          const art = card.querySelector('.art').getBoundingClientRect();
          const box = (s) => card.querySelector(s).getBoundingClientRect();
          const over = { l: box('.elab.l span').right - art.left, r: art.right - box('.elab.r span').left };
          const popup = look(card);
          twin.style.setProperty('--cw', getComputedStyle(card).getPropertyValue('--cw'));
          document.body.appendChild(twin);
          const normal = look(twin);
          twin.remove();
          return { over, popup, normal };
        });
        expect(r.over.l, id + ' left label over the art').toBeLessThanOrEqual(0.5);
        expect(r.over.r, id + ' right label over the art').toBeLessThanOrEqual(0.5);
        expect(r.popup, id).toEqual(r.normal);
      }
      await open(page, 'alyssa-bulldozer', true);
      if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '-ko.png' });
    });
  });
}
