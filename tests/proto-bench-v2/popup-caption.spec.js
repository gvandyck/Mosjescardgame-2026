// Bench v2: the caption under a big card pop-up (Gandalf, 23 Dec). No glass box around the card: the card and
// the text share one left edge. The actor's own profile picture leads the first line (not a dot), and the card's
// name is set in bold Sora. "Tap to skip" small in ui-muted. No outline, no blur on the card.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [
  ['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }],
  ['phone', { viewport: { width: 390, height: 844 } }]
];

/* A game at turn 3, then one pop-up: a Mosje put on de Bank by `who` (0 = you, 1 = them). */
async function popup(page, who) {
  await page.goto(URL);
  await page.evaluate((who) => {
    const UI = window.UI;
    window.__bench.start('popup-caption', 'bot');
    clearTimeout(UI.st.botTimer); UI.st.paused = true;
    UI.clearPopups(); UI.closeSheet(); UI.render();
    UI.popQueue.push({ id: 'dj-8020', lines: [(who ? 'Bot' : 'Gandalf') + ' puts DJ 80/20, The Lucky Mixer on de Bank.'], who });
    UI.showPopups();
  }, who);
  await expect(page.locator('#popup .pcap')).toBeVisible();
}

for (const [name, use] of SIZES) {
  test.describe(name, () => {
    test.use(use);
    for (const who of [0, 1]) {
      test('caption has no glass box, a profile picture and an emphasised card name (' + (who ? 'their' : 'your') + ' card)', async ({ page }) => {
        await popup(page, who);
        await page.waitForTimeout(300);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/popup-caption-' + name + '-' + (who ? 'them' : 'you') + '.png' });
        const st = await page.evaluate(() => {
          const cap = document.querySelector('#popup .pcap'), cs = getComputedStyle(cap);
          const b = getComputedStyle(cap.querySelector('b'), '');
          const pname = cap.querySelector('.pname');
          const pcs = pname ? getComputedStyle(pname) : null;
          const card = document.querySelector('#popup .pcard').getBoundingClientRect();
          const text = cap.querySelector('.ptext').getBoundingClientRect();
          return {
            border: ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs['border' + s + 'Width']) > 0),
            bg: cs.backgroundColor,
            panelBlur: (getComputedStyle(cap.querySelector('.ptext')).backdropFilter || '').includes('blur'),
            panelBorder: ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(getComputedStyle(cap.querySelector('.ptext'))['border' + s + 'Width']) > 0),
            cardBlur: getComputedStyle(document.querySelector('#popup .pcard')).backdropFilter,
            avatar: !!cap.querySelector('.pline .av'),
            dotGone: getComputedStyle(cap.querySelector('b'), '::before').content === 'none',
            headFont: b.fontFamily, pnameFont: pcs ? pcs.fontFamily : null, pnameWeight: pcs ? pcs.fontWeight : null,
            pnameText: pname ? pname.textContent : null,
            leftAligned: Math.abs(card.left - text.left) < 2
          };
        });
        expect(st.border).toBe(false);
        expect(st.bg === 'rgba(0, 0, 0, 0)' || st.bg === 'transparent').toBe(true);  // no glass box behind the card
        expect(st.panelBlur).toBe(true);                             // the glass text panel (blur on the panel only)
        expect(st.panelBorder).toBe(false);
        expect(st.cardBlur === 'none' || !st.cardBlur).toBe(true);   // never on the card
        expect(st.avatar).toBe(true);                                // who acted: their profile picture
        expect(st.dotGone).toBe(true);
        expect(st.headFont).toMatch(/Sora/);
        expect(st.pnameFont).toMatch(/Sora/);
        expect(st.pnameWeight).toBe('800');
        expect(st.pnameText).toBe('DJ 80/20');
        expect(st.leftAligned).toBe(true);                           // text starts on the card's left edge
      });
    }

    test('reduced motion and Animations off still show the caption at once, and a tap closes it', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(URL);
      await page.evaluate(() => window.__bench.anim('off'));
      await popup(page, 1);
      const anim = await page.evaluate(() => getComputedStyle(document.querySelector('#popup .popup')).animationName);
      expect(anim).toBe('none');
      await page.locator('#popup .popup').click();
      await expect(page.locator('#popup .popup')).toHaveCount(0);
    });
  });
}
