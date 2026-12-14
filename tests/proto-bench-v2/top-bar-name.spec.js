// Bench v2: the name in the top bar is never cut off (Gandalf, 14 Dec 2026: phones showed "G.." next to a big coin
// number). Longest names (20 letters) and a very large coin number, on two phones and two desktop widths.
// Run: BENCH_PORT=5631 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs top-bar-name
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const SIZES = [[360, 780, true], [390, 844, true], [1180, 800, false], [1920, 1080, false]];
const NAMES = [['short', 'Gandalf'], ['long', 'Gandalf van der Dijk'], ['one-word', 'WWWWWWWWWWWWWWWWWWWW']];

async function seed(page, name, coins) {
  await page.goto(URL);
  await page.evaluate(([n, c]) => {
    const S = window.MosjesSave;
    S.reset(); window.MosjesAutoPool.reset();
    S.create(n);
    window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { p.coins = c; });
  }, [name, coins]);
  await page.goto(URL + '#dashboard');
  await page.reload();
}

for (const [width, height, mobile] of SIZES) {
  test.describe(String(width), () => {
    test.use({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    for (const [kind, name] of NAMES) {
      test(kind + ' name with 9.999.999 coins is shown whole', async ({ page }) => {
        await seed(page, name, 9999999);
        const b = page.locator('.dash-top .who-name b');
        await expect(page.locator('.dash-top .coins')).toHaveText('9.999.999');
        if (SHOTS) await page.screenshot({ path: SHOTS + '/bar-' + width + '-' + kind + '.png', clip: { x: 0, y: 0, width, height: 190 } });
        if (width === 1180) return expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);   // no name there, only the picture
        await expect(b).toHaveText(name);
        const m = await page.evaluate(() => {
          const el = document.querySelector('.dash-top .who-name b'), bar = document.querySelector('.dash-top').getBoundingClientRect();
          const r = el.getBoundingClientRect(), parts = [...document.querySelectorAll('.dash-top .who, .dash-top .coins, .dash-top [data-do=switch]')].map((x) => x.getBoundingClientRect());
          return {
            cut: el.scrollWidth > el.clientWidth + 1 || getComputedStyle(el).textOverflow === 'ellipsis',
            inside: parts.concat(r).every((p) => p.left >= bar.left - 1 && p.right <= bar.right + 1),
            overlap: parts.some((a, i) => parts.some((c, j) => j > i && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)),
            sideways: document.documentElement.scrollWidth > window.innerWidth
          };
        });
        expect(m).toEqual({ cut: false, inside: true, overlap: false, sideways: false });
      });
    }
  });
}
