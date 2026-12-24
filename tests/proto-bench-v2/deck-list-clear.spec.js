// Edit deck, the "Your deck" list (Gandalf, 24 Dec 2026): "more informative, fix the scrollbar (wider and softer),
// make it more clear what type a mosje is".
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SIZES = [['desktop', 1920, 1080], ['laptop', 1366, 768], ['phone', 390, 844], ['small phone', 360, 780]];

async function open(page, w, h) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewportSize({ width: w, height: h });
  await page.goto(URL);
  await page.evaluate(() => {
    window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens');
    window.MosjesSave.changeMe((p) => {
      ['gandoe-cloude-wizard', 'coert-tech-savant', 'dj-8020', 'draaitafels', 'senor-wests-sombrero', 'varkenspootjes', 'energy-digital'].forEach((id) => {
        ['holo', 'dubbel'].forEach((f) => window.MosjesCopies.add(p, id, f)); window.MosjesDeck.add(p, id); window.MosjesDeck.add(p, id);
      });
    });
    window.Shell.go('deck');
  });
  if (w < 1100) await page.locator('.deck-panel > summary').click();
  return errors;
}

for (const [name, w, h] of SIZES) {
  test('Deck list, ' + name + ': every Mosje names its type and HP, and nothing overlaps', async ({ page }) => {
    const errors = await open(page, w, h);
    const wrong = await page.evaluate(() => [...document.querySelectorAll('.deck-list .dr-card')].map((b) => {
      const c = window.MOSJES_DECK.cards.find((x) => x.id === b.dataset.card);
      if (c.kind !== 'mosje') return null;
      const t = b.querySelector('.dr-type'), hp = b.querySelector('.dr-meta');
      return t && t.textContent.trim() === c.type && hp.textContent.includes(c.hp + ' HP') ? null : c.id;
    }).filter(Boolean));
    expect(wrong).toEqual([]);
    await expect(page.locator('.dr-card[data-card=draaitafels] .dr-meta')).toContainText('Only for Gandoe');
    await expect(page.locator('.dr-card[data-card=varkenspootjes] .dr-meta')).toContainText('Favourite of Binti');

    // The parts of a row never touch each other or stick out of it.
    const clash = await page.evaluate(() => [...document.querySelectorAll('.deck-list .dr-card')].flatMap((b) => {
      const box = b.getBoundingClientRect(), parts = [...b.children].filter((e) => e.textContent.trim() || e.matches('.dr-pic')).map((e) => [e.className, e.getBoundingClientRect()]), out = [];
      parts.forEach(([n, r], i) => {
        if (r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1) out.push(b.dataset.card + ': ' + n + ' sticks out');
        parts.slice(i + 1).forEach(([m, q]) => { if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) out.push(b.dataset.card + ': ' + n + ' on ' + m); });
      });
      return out.concat([...b.children].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => b.dataset.card + ': ' + e.className + ' cut off'));
    }));
    expect(clash).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('The Mosjes and Energy headings count each type; Mosjes are grouped by type', async ({ page }) => {
  await open(page, 1920, 1080);
  const real = await page.evaluate(() => {
    const n = window.MosjesDeck.counts(window.MosjesSave.me()), out = { mosje: {}, energy: {} };
    window.MOSJES_DECK.cards.forEach((c) => { if (n[c.id] && out[c.kind]) { const t = c.type || 'Special'; out[c.kind][t] = (out[c.kind][t] || 0) + n[c.id]; } });
    return out;
  });
  for (const kind of ['mosje', 'energy']) {
    const shown = await page.locator('.deck-list h4[data-kind=' + kind + '] .dr-tally [data-type]').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.dataset.type, +e.textContent])));
    expect(shown).toEqual(real[kind]);
  }
  const types = await page.locator('.deck-list .dr-type').allTextContents();
  const order = ['Physical', 'Digital', 'Creative'];
  expect(types).toEqual([...types].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
});

test.describe('With a mouse', () => {
  test.use({ isMobile: false, hasTouch: false });   // the wide bar is for a mouse; a phone keeps its own thin one
  test('The scroll bar is wide, soft and has no arrow buttons', async ({ page }) => {
    await open(page, 1920, 1080);
    const bar = await page.locator('.deck-list').evaluate((e) => {
      const s = (p) => getComputedStyle(e, '::-webkit-scrollbar' + p);
      return { w: parseFloat(s('').width), track: s('-track').backgroundColor, r: parseFloat(s('-thumb').borderTopLeftRadius), thumb: s('-thumb').backgroundColor, btn: s('-button').display, std: getComputedStyle(e).scrollbarColor };
    });
    expect(bar.w).toBeGreaterThanOrEqual(16);
    expect(bar.r).toBeGreaterThanOrEqual(8);
    expect(bar.track).toBe('rgba(0, 0, 0, 0)');
    expect(bar.thumb).not.toBe('rgba(0, 0, 0, 0)');
    expect(bar.btn).toBe('none');
    expect(bar.std).toBe('auto');   // a set scrollbar-color would switch the look above off in Chrome
  });
});
