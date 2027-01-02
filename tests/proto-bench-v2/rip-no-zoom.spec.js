// Opening a pack never makes the page wider than the phone. The torn strip flies off to the right; when that widened the
// page, the phone zoomed the whole screen out and back on every pack (Coert's video, 1 Jan 2027).
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';

for (const [name, size] of [['iPhone', { width: 393, height: 852 }], ['small phone', { width: 360, height: 640 }], ['desktop', { width: 1920, height: 1080 }]]) {
  test(name + ': the screen keeps its size while a pack opens', async ({ browser }, info) => {
    const phone = name !== 'desktop';
    const ctx = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: size, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(URL);
    await page.evaluate(() => {
      const S = window.MosjesSave;
      S.reset(); S.create('Gandalf');
      S.changeMe((p) => { p.packs = { eclipse: 9, 'obby-crew': 9 }; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
      localStorage.setItem('mosjes.bench.anim', 'normal');
    });
    await page.goto(URL + '#packs');
    await page.reload();
    await page.locator('.ripgo').waitFor();
    // An iPhone updates the page width while the strip flies; Chromium does not until the animation is over. So put it at its end at once.
    await page.addStyleTag({ content: '.rip-flap.fly { transition: none !important; }' });
    await page.evaluate(() => {
      window.__w = []; window.__flew = false;
      const look = () => {
        const d = document.documentElement;
        window.__w.push([d.scrollWidth, innerWidth, Math.round(visualViewport.width)].join('/'));
        if (document.querySelector('.rip-flap.fly')) window.__flew = true;
        requestAnimationFrame(look);
      };
      look();
    });
    await page.locator('.ripgo').click();
    await page.locator('.rrow .rcard').first().waitFor();
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({ flew: window.__flew, sizes: [...new Set(window.__w)] }));
    expect(r.flew).toBe(true);
    expect(r.sizes).toEqual([[size.width, size.width, size.width].join('/')]);
    await ctx.close();
  });
}
