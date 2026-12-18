// Bench v2: the caption under a big card pop-up (Gandalf, 19 Dec: "softer box"). A soft glass panel in the
// current look: no outline, blur on the panel only, roomy, rounded like the other pop-ups, the action line
// in Sora 800, "Tap to skip" small in ui-muted; who acted shows as a coloured dot and glow, not a border.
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
      test('caption is a soft glass panel, no outline (' + (who ? 'their' : 'your') + ' card)', async ({ page }) => {
        await popup(page, who);
        await page.waitForTimeout(300);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/popup-caption-' + name + '-' + (who ? 'them' : 'you') + '.png' });
        const st = await page.evaluate(() => {
          const cap = document.querySelector('#popup .pcap'), cs = getComputedStyle(cap);
          const b = getComputedStyle(cap.querySelector('b')), sm = getComputedStyle(cap.querySelector('small'));
          const dot = getComputedStyle(cap.querySelector('b'), '::before');
          const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
          const probe = document.createElement('i'); document.body.appendChild(probe);
          const col = (c) => { probe.style.color = c; return getComputedStyle(probe).color; };
          const out = {
            border: ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs['border' + s + 'Width']) > 0),
            ring: /inset[^,]*\b0px 0px 0px [1-9]/.test(cs.boxShadow) || /\b0px 0px 0px [1-9]px[^,]*inset/.test(cs.boxShadow),
            blur: (cs.backdropFilter || cs.webkitBackdropFilter || '').includes('blur'),
            padTop: parseFloat(cs.paddingTop), padSide: parseFloat(cs.paddingLeft), radius: parseFloat(cs.borderTopLeftRadius),
            headFont: b.fontFamily, headWeight: b.fontWeight, smallColor: sm.color, muted: col(v('--ui-muted')),
            dot: dot.content !== 'none' && dot.content !== '' ? dot.backgroundColor : null,
            accent: col(v('--ui-accent')), them: col(v('--ui-them')),
            cardBlur: getComputedStyle(document.querySelector('#popup .pcard')).backdropFilter
          };
          probe.remove();
          return out;
        });
        expect(st.border).toBe(false);
        expect(st.ring).toBe(false);                 // no hard outline drawn with box-shadow either
        expect(st.blur).toBe(true);                  // glass: blur on the panel
        expect(st.cardBlur === 'none' || !st.cardBlur).toBe(true);   // never on the card
        expect(st.padTop).toBeGreaterThanOrEqual(16);
        expect(st.padSide).toBeGreaterThanOrEqual(20);
        expect(st.radius).toBeGreaterThanOrEqual(20);
        expect(st.headFont).toMatch(/Sora/);
        expect(st.headWeight).toBe('800');
        expect(st.smallColor).toBe(st.muted);
        expect(st.dot).toBe(who ? st.them : st.accent);   // who acted: a coloured dot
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
