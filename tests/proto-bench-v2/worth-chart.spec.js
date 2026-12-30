// The Account worth timeline on Home (Gandalf, 15 Dec 2026: "so we can see the account worth OVER time"): dates, values, one
// dot per day, and the number of a day when you point at it. js/app/worth-chart.js
// Run: BENCH_PORT=5671 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs worth-chart
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false });

/* history = [[days ago, total]], today not included: Home writes that one itself. */
async function home(page, history) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate((list) => {
    const S = window.MosjesSave, day = (ago) => new Date(Date.now() - ago * 86400000).toLocaleDateString('en-CA');
    S.reset(); S.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    S.changeMe((p) => { p.coins = 700000; p.worthLog = list.map(([ago, v]) => [day(ago), v]); });
  }, history);
  await page.goto(URL + '#dashboard');
  await page.reload();
  await expect(page.locator('.hm-worth .wc-day.now')).toHaveCount(1);
  return errors;
}
const shot = async (page, name) => {
  if (!SHOTS) return;
  await page.screenshot({ path: SHOTS + '/worth-' + name + '-home.png' });
  await page.locator('.hm-worth').screenshot({ path: SHOTS + '/worth-' + name + '.png' });
};
const MONTH = [[29, 210000], [28, 260000], [27, 255000], [25, 340000], [23, 420000], [22, 400000], [20, 610000], [18, 640000], [17, 890000], [15, 870000],
  [13, 1010000], [12, 1180000], [10, 1120000], [8, 1290000], [6, 1350000], [5, 1300000], [3, 1417762], [2, 1380000], [1, 1417762]];

test('Two days of history sit on a week-long timeline', async ({ page }) => {
  const errors = await home(page, [[1, 1417762]]);
  await expect(page.locator('.wc-day')).toHaveCount(2);
  await expect(page.locator('.wc-days i')).toHaveCount(7);
  await expect(page.locator('.wc-days i').first()).toHaveText('Today');
  const at = await page.locator('.wc-day').evaluateAll((els) => els.map((e) => parseFloat(e.style.left)));
  expect(at[0]).toBeCloseTo(100 - 100 / 6, 1);
  expect(at[1]).toBe(100);
  await shot(page, 'two-days');
  expect(errors).toEqual([]);
});

/* Gandalf, 30 Dec: "do this per week for now (last 7 days +so much money or -so much)". */
test('The change is over the last 7 days, plus or minus, and the line shows the same week', async ({ page }) => {
  // 16 days of history: the days before last week count for nothing.
  const errors = await home(page, [[16, 100], [10, 200], [7, 500000], [4, 600000], [1, 650000]]);
  const sub = page.locator('#screen .hm-worth .hm-support');
  const now = await page.evaluate(() => window.MosjesWorth.of(window.MosjesSave.me()).total);
  const dots = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  await expect(sub).toHaveText('Last 7 days +' + dots(now - 500000));
  await expect(page.locator('.wc-day')).toHaveCount(4);
  await shot(page, 'week-up');
  // Not played exactly 7 days ago: the last number before that is what it was worth then.
  await home(page, [[12, 100], [9, now + 250000], [2, 900000]]);
  await expect(sub).toHaveText('Last 7 days −250.000');
  await expect(sub).toHaveClass(/down/);
  await expect(page.locator('.wc-day')).toHaveCount(3);
  await shot(page, 'week-down');
  // The full history stays saved, only the view is a week.
  expect(await page.evaluate(() => window.MosjesSave.me().worthLog.length)).toBe(4);
  expect(errors).toEqual([]);
});

test('A month of history: the last week on its dates, and pointing at one shows its number and change', async ({ page }) => {
  const errors = await home(page, MONTH);
  await expect(page.locator('.wc-day')).toHaveCount(7);   // 7 (carried from 8), 6, 5, 3, 2, 1, today
  const day = page.locator('.wc-day').nth(1);
  await day.hover();
  // Desktop Home: no tooltip; pointing at a day changes the worth card's own title and number (handoff 08).
  await expect(page.locator('#screen .hm-worth .hm-card-title')).toContainText('Worth on');
  await expect(page.locator('#screen .hm-worth .hm-big')).toContainText('1.350.000');
  await expect(page.locator('#screen .hm-worth .hm-support')).toContainText('60.000');
  await shot(page, 'month');
  // The dots lie on the line, and nothing sticks out of the panel or pushes the Lobby off the screen.
  const m = await page.evaluate(() => {
    const p = document.querySelector('.wc-plot').getBoundingClientRect(), pts = document.querySelector('.wc-plot path').getAttribute('d').slice(1).split('L').map((s) => s.split(' ').map(Number));
    const off = [...document.querySelectorAll('.wc-day > i')].map((e, i) => { const r = e.getBoundingClientRect();
      return Math.hypot(r.x + r.width / 2 - p.x - p.width * pts[i][0] / 100, r.y + r.height / 2 - p.y - p.height * pts[i][1] / 100); });
    const box = document.querySelector('.hm-worth').getBoundingClientRect();
    const out = [...document.querySelectorAll('.wc-row b, .wc-days i')].some((e) => { const r = e.getBoundingClientRect(); return r.left < box.left || r.right > box.right || r.bottom > box.bottom; });
    const big = document.querySelector('.hm-worth .hm-card-title').getBoundingClientRect(), line = document.querySelector('.hm-worth-line').getBoundingClientRect();
    return { off: Math.max(...off), out, overlap: big.right > line.left, fits: box.bottom <= innerHeight };
  });
  expect(m.off).toBeLessThan(1.5);
  expect(m).toMatchObject({ out: false, fits: true });
  expect(errors).toEqual([]);
});

test('The first day: one dot, no line', async ({ page }) => {
  const errors = await home(page, []);
  await expect(page.locator('.wc-day')).toHaveCount(1);
  await expect(page.locator('.wc-plot path')).toHaveCount(0);
  await shot(page, 'first-day');
  expect(errors).toEqual([]);
});

test('On a small laptop and in light mode', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 800 });
  const errors = await home(page, MONTH);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const labels = await page.locator('.wc-days i').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).sort((a, b) => a.x - b.x).every((r, i, l) => !i || r.left > l[i - 1].right));
  expect(labels).toBe(true);
  await page.evaluate(() => window.MosjesTheme.setting('light'));
  await shot(page, 'laptop-light');
  expect(errors).toEqual([]);
});
