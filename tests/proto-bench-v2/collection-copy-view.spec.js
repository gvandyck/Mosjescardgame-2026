// Bench v2 Collection card viewer (Gandalf, 2 Dec: "im still not seeing the actual card when clicking through the copies").
// The big card on the left must show the copy picked in the Condition block: its condition (off-centre picture, corners...) and its finish.
// Run: BENCH_PORT=5526 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs collection-copy-view
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const ID = 'ronald-kip';
const report = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p, v: 2 });   // condition v2: every flaw costs 1 point

test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

test('the big card follows the copy you pick: condition and finish', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(({ ID, copies }) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 }, coins: 1000, collection: { [ID]: 3 } });
      p.copies = { [ID]: copies };
      window.MosjesCopies.sync(p);
    });
  }, { ID, copies: [
    { finish: 'normal', scores: report(3, 4, 3, 4) },    // copy 1: rough, plain
    { finish: 'holo', scores: report(10, 10, 10, 10) },  // copy 2: perfect, holo
    { finish: 'normal', scores: report(10, 3, 10, 10) }, // copy 3: soft corners only
  ] });
  await page.goto(URL + '#collection');
  await page.locator('#screen [data-card="' + ID + '"]').first().click();
  const big = page.locator('#screen .coll-view-card .mc').first();
  const looks = () => big.evaluate((el) => ({ cx: el.style.getPropertyValue('--cx').trim(), cls: el.className, style: el.getAttribute('style') || '' }));
  const small = () => page.locator('#screen .cond-look .mc').evaluate((el) => ({ cx: el.style.getPropertyValue('--cx').trim(), cls: el.className, style: el.getAttribute('style') || '' }));
  const same = async () => {
    const a = await looks(), b = await small();
    expect(a.cx).toBe(b.cx);
    b.cls.split(' ').filter((c) => /holo|confetti|cond/.test(c)).forEach((c) => expect(a.cls.split(' ')).toContain(c));
    return a;
  };
  await expect(page.locator('#screen .coll-cond .cond')).toBeVisible();
  const c2first = await same();   // the viewer opens on your best copy (Gandalf, 6 Dec): the Holo
  expect(c2first.cls).toMatch(/holo/);
  await page.locator('#screen .coll-cond [data-copy="0"]').click();
  const c1 = await same();
  await page.locator('#screen .coll-cond [data-copy="1"]').click();
  const c2 = await same();
  await page.locator('#screen .coll-cond [data-copy="2"]').click();
  const c3 = await same();
  expect(new Set([c1.style, c2.style, c3.style]).size).toBe(3);   // three copies, three different-looking big cards
  expect(c2.cls).toMatch(/holo/);
  expect(c1.cls).not.toMatch(/holo/);
  // Look closer, switch to copy 1 there: the big card behind follows too.
  await page.locator('#screen .cond-look').click();
  await page.locator('.cond-zoom [data-zcopy="0"]').click();
  await page.keyboard.press('Escape');
  expect((await looks()).style).toBe(c1.style);
  expect(errors).toEqual([]);
});
