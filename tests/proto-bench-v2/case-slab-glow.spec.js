// The Profile's showcase: no coloured glow behind the slabs, in the display case or in the free row of 3 (Gandalf, 24 Dec 2026:
// "didnt we remove the glow of the cards?"). The case had a small shadow of its own, but a Slab Studio colour (Midnight, gold)
// brought the wide glow back, so every slab is read in every case colour, in dark and light.
// Run: BENCH_PORT=5743 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs case-slab-glow
// Screenshots: SHOT_DIR=<folder>
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const MAX = 10;   // css px a shadow may reach past the slab
const DESK = { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false };
const PLACES = { case: ['#screen .vf', 9], row: ['#screen .pf-show', 3] };

/* Every finish at grade 10, a 9.5 and a 7, most of them in a bought case colour, like on Gandalf's own Profile. */
async function open(page, place) {
  await page.goto(URL);
  await page.evaluate((own) => {
    const S = window.MosjesSave, scores = { centering: 10, corners: 10, surface: 10, print: 10, v: 3 }, ids = window.MOSJES_DECK.cards.map((c) => c.id);
    S.reset(); S.create('Tester');
    S.changeMe((p) => {
      const rows = [['dubbel', 10, 'midnight'], ['wavey', 10, 'midnight'], ['confetti', 10, 'midnight'], ['wavey', 10], ['holo', 9.5, 'gold'], ['holo', 10, 'red'],
        ['normal', 10, 'frost'], ['dubbel', 10], ['normal', 7]];
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, collection: {}, copies: {}, flex: { own } });
      p.slabs = rows.map(([finish, grade, c], i) => ({ id: 's' + i, cardId: ids[i], grade, finish, at: i + 1, scores, cert: i + 1, ...(c ? { studio: { case: c } } : {}) }));
      p.slabVault = { featured: 's0', profile: p.slabs.map((s) => s.id), grading: [] };
    });
  }, place === 'case' ? { 'vitrine-6': 1, 'vitrine-9': 1 } : {});
  await page.goto(URL + '#profile');
  await page.reload();
  await expect(page.locator(PLACES[place][0] + ' .mslab')).toHaveCount(PLACES[place][1]);
}

/* Each slab's outer shadows as { what, rgb, reach }, as it is and in each case colour. */
const shadows = (page, where) => page.evaluate((w) => {
  const out = [];
  const read = (el) => getComputedStyle(el).boxShadow.split(/,(?![^(]*\))/).filter((s) => !/inset/.test(s)).forEach((s) => {
    const m = s.match(/rgba?\(([^)]*)\)/), c = m[1].split(',').map(Number);
    if (c.length === 4 && c[3] === 0) return;
    const [x, y, blur, spread] = s.replace(m[0], '').match(/-?[\d.]+px/g).map(parseFloat);
    out.push({ what: el.className, rgb: c.slice(0, 3), reach: Math.max(Math.abs(x), Math.abs(y)) + blur + spread });
  });
  document.querySelectorAll(w + ' .mslab').forEach((el) => {
    const was = el.className, bare = was.replace(/\bcs(-\w+)?\b/g, '').trim();
    read(el);
    ['', 'frost', 'midnight', 'red', 'gold'].forEach((k) => { el.className = bare + (k ? ' cs cs-' + k : ''); read(el); });
    el.className = was;
  });
  return out;
}, where);

for (const [label, use] of [['phone', {}], ['desktop', DESK]]) {
  test.describe(label, () => {
    test.use(use);
    for (const place of Object.keys(PLACES)) {
      test(`${place}: no slab in the showcase has a coloured or wide glow`, async ({ page }) => {
        const where = PLACES[place][0];
        await open(page, place);
        for (const theme of ['dark', 'light']) {
          await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
          if (SHOTS) {
            await page.evaluate((w) => { document.querySelector(w).scrollIntoView({ block: 'center' }); return document.fonts.ready; }, where);
            await page.waitForTimeout(800);
            await page.screenshot({ path: `${SHOTS}/${place}-${label}-${theme}.png` });
          }
          const all = await shadows(page, where);
          expect(all.length).toBeGreaterThan(0);
          expect([...new Set(all.filter((s) => s.reach > MAX).map((s) => s.what + ' ' + s.reach))], theme + ': shadows that reach too far').toEqual([]);
          // the 1px edge light of the clear case is the plastic itself, not a glow
          expect([...new Set(all.filter((s) => s.reach > 2 && Math.max(...s.rgb) - Math.min(...s.rgb) > 60).map((s) => s.what + ' ' + s.rgb))], theme + ': coloured glows').toEqual([]);
        }
      });
    }
  });
}
