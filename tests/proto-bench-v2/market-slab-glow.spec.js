// Market slabs: no coloured glow behind them (Gandalf, 24 Dec 2026: "remove the back glow of these cards, or make it white /
// very small so it dont clips and makes everything so busy"). Reads every slab's outer shadow on New and Deals:
// no colour, and it reaches at most MAX px past the slab, so it can't be cut off by the row or the panel.
// Run: BENCH_PORT=5733 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs market-slab-glow
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const MAX = 18;   // css px
const DESK = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };

/* One of every finish at grade 10, a 9 and a 7, and the four Slab Studio case colours. */
async function seeded(page, theme) {
  await page.goto(URL);
  await page.evaluate((th) => {
    const S = window.MosjesSave, C = window.MosjesCopies, W = window.MosjesMarketWorld, cfg = window.MosjesMarketConfig;
    S.reset(); W.reset();
    cfg.swing.amount = 0; cfg.npcs.boosterEveryDays = 1e9; cfg.npcs.takeHours = { big: [1000, 1000], other: [1000, 1000] };
    const mk = (id, cardId, grade, finish) => ({ id, cardId, grade, finish, holo: finish !== 'normal', scores: C.scoresFor(grade, Math.random), cert: 1, at: 1, inAt: 1 });
    S.create('Coert'); const coert = S.current().id;
    S.create('Gandalf');
    S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; p.coins = 999999; });
    const st = W.load(), now = W.now();
    st.bots = false;
    st.stock = [mk('prime', 'gandoe-destroyer', 10, 'dubbel')];
    const rows = [['coert-tech-savant', 10, 'dubbel'], ['binti-sharp-tongue', 10, 'confetti'], ['kannetje-melk', 10, 'holo'], ['ming-natural', 10, 'normal'],
      ['jisca-maestro', 10, 'wavey'], ['dikke-jonko', 9, 'normal'], ['coert-tech-savant', 7, 'normal']];
    st.listings = rows.map((r, i) => ({ id: 'l' + i, slab: mk('c' + i, ...r), seller: coert, sellerName: 'Coert', price: 500, at: now - i, ends: now + 864e5 }));
    W.save();
    if (th === 'light') document.documentElement.dataset.theme = 'light';
  }, theme);
  await page.evaluate(() => { location.hash = 'market'; });
  await expect(page.locator('#screen .mh-stage .mslab')).toHaveCount(7);
  if (theme === 'light') await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
}

/* Each slab's outer shadows, as { rgb, reach }: reach = how far it paints past the edge. Also with each case colour on. */
const shadows = (page) => page.evaluate(() => {
  const out = [];
  const read = (el, what) => getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/).filter((s) => !/inset/.test(s)).forEach((s) => {
    const m = s.match(/rgba?\(([^)]*)\)/), c = m[1].split(',').map(Number);
    if (c.length === 4 && c[3] === 0) return;
    const [x, y, blur, spread] = s.replace(m[0], '').match(/-?[\d.]+px/g).map(parseFloat);
    out.push({ what, rgb: c.slice(0, 3), reach: Math.max(Math.abs(x), Math.abs(y)) + blur + spread });
  });
  document.querySelectorAll('#screen :is(.mk-today, .mh-stage) .mslab').forEach((el) => {
    const was = el.className;
    read(el, was);
    ['frost', 'midnight', 'red', 'gold'].forEach((k) => { el.className = was + ' cs cs-' + k; read(el, el.className); });
    el.className = was;
  });
  return out;
});

for (const [label, use] of [['phone', {}], ['desktop', DESK]]) {
  test.describe(label, () => {
    test.use(use);
    for (const theme of ['dark', 'light']) {
      test(`${theme}: no slab on New or Deals has a coloured or wide glow`, async ({ page }) => {
        await seeded(page, theme);
        if (SHOTS) {
          await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1200);
          await page.screenshot({ path: `${SHOTS}/${label}-${theme}.png`, fullPage: label === 'phone' });
        }
        const all = await shadows(page);
        await page.locator('.mh-tab[href="#market-deals"]').click();
        await expect(page.locator('#screen .mk-t-prime .mslab')).toHaveCount(1);
        all.push(...await shadows(page));
        expect(all.length).toBeGreaterThan(0);
        const wide = all.filter((s) => s.reach > MAX);
        // the 1px edge light of the clear case is the plastic itself, not a glow
        const tinted = all.filter((s) => s.reach > 2 && Math.max(...s.rgb) - Math.min(...s.rgb) > 60);
        expect(wide.map((s) => s.what + ' ' + s.reach), 'shadows that reach too far').toEqual([]);
        expect(tinted.map((s) => s.what + ' ' + s.rgb), 'coloured glows').toEqual([]);
        // and no light painted on the panel behind a slab
        const washes = await page.locator('#screen :is(.mk-t-prime, .mk-t-deal)').evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundImage));
        expect(washes.filter((w) => w !== 'none')).toEqual([]);
      });
    }
  });
}
