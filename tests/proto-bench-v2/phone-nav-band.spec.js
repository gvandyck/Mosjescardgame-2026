// The phone's bottom menu is no darker (or lighter) band across the page (24 Dec 2026). Its fill is the page's own background,
// so on empty page you can't see where the bar starts; the page fades out into it instead of being cut off.
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

/* The biggest colour difference (0-255, any channel) between two screenshots, in the rows from y down. */
const worst = (page, a, b, y) => page.evaluate(async ([a, b, y]) => {
  const px = async (d) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    return g.getImageData(0, y, i.width, i.height - y).data;
  };
  const [p, q] = [await px(a), await px(b)];
  let m = 0;
  for (let i = 0; i < p.length; i++) m = Math.max(m, Math.abs(p[i] - q[i]));
  return m;
}, [a.toString('base64'), b.toString('base64'), y]);

for (const theme of ['dark', 'light']) for (const route of ['dashboard', 'store']) {
  test(`${theme} ${route}: the bottom menu is the same colour as the page behind it`, async ({ page }) => {
    await page.goto(URL);
    await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
    await page.goto(URL + '#' + route); await page.reload();
    await expect(page.locator('nav.dnav')).toBeVisible();
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.waitForTimeout(500);
    if (SHOTS) {
      await page.screenshot({ path: `${SHOTS}/nav-${theme}-${route}-top.png` });
      await page.evaluate(() => window.scrollTo(0, 1e6));
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${SHOTS}/nav-${theme}-${route}-end.png` });
    }
    // Only the bar on an empty page: no page content, no labels.
    await page.addStyleTag({ content: 'body *:not(.dnav) { visibility: hidden !important; } .dnav { visibility: visible !important; } .dnav * { visibility: hidden !important; }' });
    const top = await page.locator('nav.dnav').evaluate((n) => Math.round(n.getBoundingClientRect().top));
    const bar = await page.screenshot();
    await page.addStyleTag({ content: 'body .dnav.dnav { visibility: hidden !important; }' });
    const bare = await page.screenshot();
    expect(await worst(page, bar, bare, top - 24)).toBeLessThanOrEqual(3);
  });
}
