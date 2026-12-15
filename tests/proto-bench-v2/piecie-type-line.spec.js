// Gandalf, 15 Dec 2026: Te Hard Gaan and Malibu Cola print "Substance" too. Every Piecie's type line and edge label must fit its card.
// Run: BENCH_PORT=5691 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs piecie-type-line
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

test('The type line and the edge label fit on every Piecie, small to large, plain and foil', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(async () => {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:999;overflow:auto;background:#0c0b11';
    document.body.append(box);
    const bad = [], says = {};
    const cards = window.MOSJES_DECK.cards.filter((c) => c.kind === 'piecie');
    for (const w of [72, 110, 165, 260, 420, 620]) for (const finish of ['normal', 'wavey']) {
      box.innerHTML = cards.map((c) => window.MosjesCards.renderCard(Object.assign({}, c, { art: null }), { width: w + 'px', finish })).join('');
      await document.fonts.ready;
      [...box.querySelectorAll('.mc')].forEach((mc, i) => {
        const c = cards[i], card = mc.getBoundingClientRect(), tag = mc.querySelector('.tag'), lab = mc.querySelector('.elab.l'), span = lab.querySelector('span');
        const range = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
        const t = range(tag), s = range(span), l = lab.getBoundingClientRect(), one = parseFloat(getComputedStyle(tag).fontSize) * 2;
        says[c.id] = tag.textContent;
        if (t.left < card.left || t.right > card.right - card.width * .05 || t.height > one) bad.push(c.id + ' ' + w + ' ' + finish + ': type line');
        if (s.top < l.top - 1 || s.bottom > l.bottom + 1) bad.push(c.id + ' ' + w + ' ' + finish + ': edge label');
      });
    }
    return { bad, says };
  });
  expect(r.bad).toEqual([]);
  expect(r.says['te-hard-gaan']).toBe('Piecie · Attack · Substance');
  expect(r.says['malibu-cola']).toBe('Piecie · Tool · Food · Substance');
  if (SHOTS) {
    await page.evaluate(() => {
      const box = document.body.lastElementChild, U = '../../';
      box.innerHTML = '<div style="display:flex;gap:28px;align-items:flex-end;padding:40px">' + [560, 260, 110].flatMap((w) => ['te-hard-gaan', 'malibu-cola'].map((id) => {
        const c = window.MOSJES_DECK.cards.find((x) => x.id === id);
        return window.MosjesCards.renderCard(c, { width: w + 'px', art: U + c.art });
      })).join('') + '</div>';
    });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: SHOTS + '/substance-cards.png' });
  }
});

test('Play is unchanged: Malibu Cola is still a tool, Te Hard Gaan is not, and neither is a pet', async ({ page }) => {
  await page.goto(URL);
  expect(await page.evaluate(() => ['te-hard-gaan', 'malibu-cola'].map((id) => { const E = window.MosjesEngine; return [E.isTool({ id }), E.isPet({ id }), E.def(id).substance]; })))
    .toEqual([[false, false, true], [true, false, true]]);
});

test('The deck list says it too, on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(URL);
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => { window.MosjesCopies.add(p, 'malibu-cola', 'normal'); window.MosjesDeck.add(p, 'malibu-cola'); });
    window.Shell.go('deck');
  });
  await page.locator('.deck-panel > summary').click();
  const type = (id) => page.locator('.deck-panel .dr-card[data-card=' + id + '] .dr-name small');
  await expect(type('te-hard-gaan')).toHaveText('Attack · Substance');
  await expect(type('malibu-cola')).toHaveText('Tool · Food · Substance');
  expect(await page.locator('.deck-panel .dr-name').evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth).length)).toBe(0);
});
