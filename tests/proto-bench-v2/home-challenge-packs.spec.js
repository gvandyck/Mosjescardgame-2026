// Home "Daily challenge": the fanned booster packs never sit under the card's words or win steps, at any card width
// (Gandalf, 24 Dec 2026: on the phone they covered the title and "5 packs").
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const WIDTHS = [360, 390, 412, 430, 768, 1100, 1280, 1440, 1920];   // below 1100 the Home is one column

for (const width of WIDTHS) {
  test(`${width} px: no booster pack under the challenge's text or steps`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 1100 ? 915 : 900 });
    await page.goto(URL);
    await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
    await page.goto(URL + '#dashboard'); await page.reload();
    const card = page.locator('#screen .hm-chal');
    await expect(card).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await card.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    if (SHOTS) await card.screenshot({ path: SHOTS + `/challenge-${width}.png` });
    // Packs take no clicks; switch that on so a point can tell whether a pack is there (it follows their tilt).
    await page.addStyleTag({ content: '.hm-fan, .hm-fan * { pointer-events: auto !important; }' });
    const under = await card.evaluate((c) => {
      const boxes = [...c.querySelectorAll('.hm-card-title, .hm-big, .hm-support')].map((e) => {
        const r = document.createRange(); r.selectNodeContents(e); return [e.textContent, r.getBoundingClientRect()];
      }).concat([...c.querySelectorAll('.hm-steps i')].map((e, i) => ['win step ' + (i + 1), e.getBoundingClientRect()]));
      const hit = [];
      for (const [name, b] of boxes)
        for (let x = b.left + 1; x < b.right; x += 4)
          if ([.15, .5, .85].some((f) => document.elementsFromPoint(x, b.top + b.height * f).some((e) => e.closest('.hm-pack')))) { hit.push(name); break; }
      return { hit, packs: [...c.querySelectorAll('.hm-pack')].map((p) => Math.round(p.offsetWidth)), card: Math.round(c.getBoundingClientRect().width) };
    });
    console.log(width, 'card', under.card, 'under a pack:', JSON.stringify(under.hit));
    expect(under.hit).toEqual([]);
  });
}
