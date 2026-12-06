// Bench v2 screen 7: the Slab Vault (#slabs, #slabs-grade, #slab). Phone (Pixel 8 Pro, 412 px) and desktop 1920x1080.
// Run: BENCH_PORT=5525 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs slabs
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: always the device save, even once a Firebase config exists
const SHOTS = process.env.SHOT_DIR;
const GANDOE = 'gandoe-cloude-wizard';
const report = (c, co, s, p) => ({ centering: c, corners: co, surface: s, print: p, v: 2 });   // condition v2: every flaw costs 1 point
/* The reports of a player's loose copies per card (30 Nov: a copy's condition lives on the copy, p.copies). */
const reports = (p) => Object.fromEntries(Object.entries(p.copies || {}).map(([id, l]) => [id, l.map((c) => c.scores)]));

/* A fresh save with one player, coins and loose cards (other screens give these in real play). */
async function seeded(page, seed) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((seed) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    // A seed's `hidden` lists become the first copies of those cards (Normal finish); MosjesCopies.sync fills in the rest.
    const hidden = seed.hidden || {}, rest = Object.assign({}, seed); delete rest.hidden;
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 } }, rest); // exact cards: no starter deck on top
      p.copies = {};
      Object.keys(hidden).forEach((id) => { p.copies[id] = hidden[id].map((scores) => ({ finish: 'normal', scores })); });
      window.MosjesCopies.sync(p);
    });
  }, seed);
  return errors;
}
const me = (page) => page.evaluate(() => window.MosjesSave.me());
const route = (page) => page.evaluate(() => window.Shell.current());
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
async function bigTargets(page) {
  for (const b of await page.locator('#screen button:visible').all()) {
    const box = await b.boundingBox();
    expect(box.height, await b.getAttribute('aria-label') || await b.textContent()).toBeGreaterThanOrEqual(44);
  }
}

test.describe('Phone 412', () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test('Empty vault → slab a card → secret grade revealed → vault → detail → showcase; reload keeps it', async ({ page }) => {
    const errors = await seeded(page, {
      coins: 2000,   // grading a Rare (Gandoe) costs 1300 (6 Dec)
      collection: { [GANDOE]: 2, 'kannetje-melk': 3, 'jeffrey-strongman': 1 },
      // Both Gandoe copies already have their secret report; copy 2: corners 8 sets the grade.
      hidden: { [GANDOE]: [report(5, 10, 10, 10), report(9, 9, 10, 10)] }
    });
    await page.goto(URL + '#slabs');
    await expect.poll(() => route(page)).toBe('slabs');
    await expect(page.locator('#screen .slab-hero h2')).toHaveText('No slabs yet');
    await expect(page.locator('#screen .slab-bar .coins')).toContainText('2000');
    // Every loose copy now has its secret report (2 Gandoe, 3 Kannetje, 1 Jeffrey), the seeded one unchanged.
    let p = await me(page);
    expect(reports(p)[GANDOE][1]).toEqual(report(9, 9, 10, 10));
    expect(reports(p)[GANDOE]).toHaveLength(2);
    expect(reports(p)['kannetje-melk']).toHaveLength(3);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-empty.png' });

    await page.locator('#screen [data-do=grade]').click();
    await expect.poll(() => route(page)).toBe('slabs-grade');
    await expect(page.locator('#screen .pick')).toHaveCount(3);
    await expect(page.locator('#screen [data-do=seal]')).toBeDisabled();
    await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
    await expect(page.locator('#screen [data-pick="' + GANDOE + '"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#screen .seal-panel h2')).toHaveText('Gandoe · The Cloude Wizard');
    await expect(page.locator('#screen [data-do=seal]')).toBeEnabled();
    // Look before you send: each copy has its own clues and a range that holds the real grade.
    await expect(page.locator('#screen .cond-copies .chip')).toHaveCount(2);
    await expect(page.locator('#screen .cond-range b')).toHaveText(/^(4–6|5–7)$/); // copy 1 is a 5.5 (half grades, 2 Dec: worst part 5, the other three higher)
    // No clue texts since 2 Dec: four rough meters only (look at the card). Copy 1's centering (5 flaws) is low.
    await expect(page.locator('#screen .cond-parts li')).toHaveCount(4);
    await expect(page.locator('#screen .cond-parts small, #screen .cond-parts .cp-pct')).toHaveCount(0);
    await expect(page.locator('#screen .cond-parts li').first().locator('.meter')).toHaveClass(/b3/);
    await page.locator('#screen .cond-copies [data-copy="1"]').click();
    await expect(page.locator('#screen .cond-copies [data-copy="1"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#screen .cond-range b')).toHaveText(/^(7–9|8–10)$/); // copy 2 is a 9 (two parts at 9: no half point)
    await expect(page.locator('#screen .cond-parts li').nth(1).locator('.meter')).toHaveClass(/b[01]/);
    await noSideScroll(page);
    await bigTargets(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-pick.png' });

    await page.locator('#screen [data-do=seal]').click();
    // Saved straight away (before the animation), so a reload can't re-roll it.
    p = await me(page);
    expect(p.coins).toBe(700);
    expect(p.collection[GANDOE]).toBe(1);
    expect(p.slabs).toHaveLength(1);
    expect(p.slabs[0]).toMatchObject({ cardId: GANDOE, grade: 9, scores: report(9, 9, 10, 10), cert: 1 });
    expect(reports(p)[GANDOE]).toEqual([report(5, 10, 10, 10)]); // copy 1 stays loose
    await expect(page.locator('#screen .reveal-text h2')).toHaveText('Grading…');
    await expect(page.locator('#screen .mslab.rolling')).toBeVisible();
    await expect(page.locator('#screen .reveal-text h2')).toHaveText('Mint 9. So close.', { timeout: 5000 });
    await expect(page.locator('#screen .mslab .num')).toHaveText('9');
    await expect(page.locator('#screen .mslab .sl-grade small')).toHaveText('MINT');
    await expect(page.locator('#screen .reveal-text p')).toContainText('2 flaws: a bit off-centre, a dinged corner. You have 1 more loose copy of Gandoe');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-result.png' });

    await page.locator('#screen [data-do=view]').click();
    await expect.poll(() => route(page)).toBe('slabs');
    await expect(page.locator('#screen .slab-tile')).toHaveCount(1);
    await expect(page.locator('#screen .slab-hero .eyebrow')).toHaveText('Your showcase'); // the first slab becomes the showcase
    await page.locator('#screen .slab-tile').click();
    await expect.poll(() => route(page)).toBe('slab');
    await expect(page.locator('#screen .part')).toHaveCount(4);
    await expect(page.locator('#screen .part.low')).toHaveCount(2);
    await expect(page.locator('#screen .part.low span')).toHaveText(['Centering', 'Corners']);   // the parts with a flaw
    await expect(page.locator('#screen [data-do=feature]')).toHaveText('Your showcase slab');
    await page.locator('#screen [data-do=how]').click();
    await expect(page.locator('#screen .how')).toBeVisible();
    await page.reload();
    await expect.poll(() => route(page)).toBe('slab');
    await expect(page.locator('#screen .detail-head .eyebrow')).toHaveText('Cert 00001');
    await noSideScroll(page);
    await bigTargets(page);
    if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: SHOTS + '/slabs-phone-detail.png' }); }
    await page.locator('#screen .app-back').click();
    await expect.poll(() => route(page)).toBe('slabs');
    await page.locator('#screen .app-back').click();
    await expect.poll(() => route(page)).toBe('dashboard');
    expect(errors).toEqual([]);
  });

  test('Rules: not enough coins blocks sealing; the last copy leaves the collection; a 10 gets the rainbow; showcase swaps', async ({ page }) => {
    const errors = await seeded(page, { coins: 100, collection: { 'kannetje-melk': 1 },
      hidden: { 'kannetje-melk': [report(10, 10, 10, 10)] } });
    await page.goto(URL + '#slabs-grade');
    await page.locator('#screen [data-pick=kannetje-melk]').click();
    await expect(page.locator('#screen [data-do=seal]')).toBeDisabled();
    await expect(page.locator('#screen [data-why]')).toHaveText('You need 200 coins; you have 100.');
    expect(await page.evaluate(() => window.MosjesSlabs.seal('kannetje-melk'))).toEqual({ error: 'You need 200 coins.' });

    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 800; }));
    await page.goto(URL + '#slabs');
    await page.goto(URL + '#slabs-grade');
    await page.locator('#screen [data-pick=kannetje-melk]').click();
    await page.locator('#screen [data-do=seal]').click();
    await expect(page.locator('#screen .reveal-text h2')).toHaveText('GEM MINT 10!', { timeout: 5000 });
    await expect(page.locator('#screen .reveal-stage.ten')).toBeVisible();
    await expect(page.locator('#screen .mslab.g10 .num.slab-rainbow')).toHaveText('10');
    let p = await me(page);
    expect(p.collection['kannetje-melk']).toBeUndefined();
    expect(reports(p)['kannetje-melk']).toBeUndefined();
    expect(p.coins).toBe(600);   // a Common, Normal copy: 200
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-ten.png' });

    // No loose cards left: the pick screen says so.
    await page.locator('#screen [data-do=again]').click();
    await expect(page.locator('#screen .slab-empty h2')).toHaveText('No loose cards');

    // A second slab, made the quick way; make it the showcase from its detail page.
    await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.coins = 1300; p.collection['jeffrey-strongman'] = 1; }); });
    const second = await page.evaluate(() => window.MosjesSlabs.seal('jeffrey-strongman').slab.id);
    await page.evaluate((id) => window.MosjesSlabs.open(id), second);
    await expect.poll(() => route(page)).toBe('slab');
    await page.locator('#screen [data-do=feature]').click();
    await expect(page.locator('#screen [data-do=feature]')).toHaveText('Your showcase slab');
    p = await me(page);
    expect(p.slabVault.featured).toBe(second);
    expect(await page.evaluate(() => window.MosjesSlabs.featured().id)).toBe(second);
    await page.goto(URL + '#slabs');
    await expect(page.locator('#screen .slab-tile')).toHaveCount(2);
    await expect(page.locator('#screen .slab-tile .pin')).toHaveCount(1);
    await expect(page.locator('#screen .slab-hero h2')).toContainText('Jeffrey');
    // #slab without a known slab goes back to the vault.
    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.slabVault.open = 'gone'; }));
    await page.goto(URL + '#slab');
    await expect.poll(() => route(page)).toBe('slabs');
    expect(errors).toEqual([]);
  });

  test('Collection hook: mountCondition shows the copies of a card in any box; Send this copy opens Slab a card with that copy picked', async ({ page }) => {
    const errors = await seeded(page, { coins: 2000, collection: { 'youri-speedrunner': 3 },
      hidden: { 'youri-speedrunner': [report(7, 8, 7, 9), report(10, 10, 10, 10), report(6, 9, 9, 9)] } });
    await page.goto(URL + '#dashboard');
    await page.evaluate(() => {
      const box = document.createElement('div'); box.id = 'viewer';
      box.style.cssText = 'position:fixed;inset:0;z-index:100;overflow:auto;background:#0c0b11'; // above the dashboard's phone nav bar
      document.body.appendChild(box);
      window.MosjesSlabs.mountCondition(box, 'youri-speedrunner');
    });
    await expect(page.locator('#viewer .cond-copies .chip')).toHaveCount(3);
    await page.locator('#viewer [data-copy="1"]').click();
    await expect(page.locator('#viewer .cond-range b')).toHaveText('8–10');
    // Copy 2 is a 10 all round: its close-up card carries its condition and shows no flaws (SLABS-UPDATE 30 Nov).
    expect(await page.locator('#viewer .cond-look .mc.mc-cond').evaluate((e) => ['--cx', '--k0', '--k1', '--fold'].map((k) => getComputedStyle(e).getPropertyValue(k).trim()))).toEqual(['0%', '0em', '0em', '0em']);
    if (SHOTS) await page.locator('#viewer').screenshot({ path: SHOTS + '/slabs-condition-box.png' });
    await page.locator('#viewer [data-send]').click();
    await page.evaluate(() => document.getElementById('viewer').remove()); // the test box, not part of the app
    await expect.poll(() => route(page)).toBe('slabs-grade');
    await expect(page.locator('#screen [data-pick=youri-speedrunner]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#screen .cond-copies [data-copy="1"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#screen [data-do=seal]').click();
    await expect(page.locator('#screen .reveal-text h2')).toHaveText('GEM MINT 10!', { timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test('Odds: every pulled copy is a 7 or better in half steps (2 Dec), about 8 in 100 are a 10, most are 7 to 8.5; grade = worst part, +0.5 if the other three are higher', async ({ page }) => {
    await seeded(page, {});
    const r = await page.evaluate(() => {
      let seed = 12345;
      const rng = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
      const S = window.MosjesSlabs, n = 20000, count = {};
      let minOk = true, noLow = true, rangeOk = true;
      for (let i = 0; i < n; i++) {
        const s = S.rollScores(rng), g = S.gradeOf(s);
        count[g] = (count[g] || 0) + 1;
        const v = ['centering', 'corners', 'surface', 'print'].map((k) => s[k]), low = Math.min(...v);
        if (g !== (low < 10 && v.filter((x) => x === low).length === 1 ? low + 0.5 : low)) minOk = false;   // the half-grade rule (Slab Market, 2 Dec)
        if (g < 7) noLow = false;
        const [lo, hi] = S.guessRange(s);
        if (!(lo <= g && g <= hi && hi - lo === 2)) rangeOk = false;
      }
      return { pct: Object.fromEntries(Object.entries(count).map(([g, c]) => [g, c / n * 100])), minOk, noLow, rangeOk };
    });
    expect(r.minOk).toBe(true);
    expect(r.noLow).toBe(true);
    expect(r.rangeOk).toBe(true); // the guess always holds the real grade
    expect(r.pct[10]).toBeGreaterThan(6); expect(r.pct[10]).toBeLessThan(9.5);     // 6 of 78 = 7.7 (a simple seeded rng: wide margins; market.test.ts checks 100,000 tightly)
    expect(r.pct[9.5]).toBeGreaterThan(4.5); expect(r.pct[9.5]).toBeLessThan(8.5);  // 5 of 78 = 6.4
    expect(r.pct[9]).toBeGreaterThan(9.5); expect(r.pct[9]).toBeLessThan(13.5);    // 9 of 78 = 11.5
    expect(r.pct[8.5] + r.pct[8] + r.pct[7.5] + r.pct[7]).toBeGreaterThan(70);
  });
});

test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test('Vault hero side by side, pick grid + seal panel, detail in two columns that fit the screen', async ({ page }) => {
    const errors = await seeded(page, {
      coins: 5000,
      collection: { 'gandoe-cloude-wizard': 2, 'michelle-iron-tuk': 1, 'binti-sharp-tongue': 2, 'kannetje-melk': 3, 'gym': 1, 'energy-digital': 4, 'bowie-stormey': 1 },
      hidden: { 'michelle-iron-tuk': [report(10, 10, 10, 10)], 'binti-sharp-tongue': [report(9, 10, 9, 10)], 'gym': [report(7, 8, 8, 7)] }
    });
    // Three slabs already in the vault.
    await page.evaluate(() => ['binti-sharp-tongue', 'gym', 'michelle-iron-tuk'].forEach((id) => window.MosjesSlabs.seal(id)));
    await page.goto(URL + '#slabs');
    await expect(page.locator('#screen .slab-tile')).toHaveCount(3);
    const text = await page.locator('#screen .slab-hero .sh-text').boundingBox(), hero = await page.locator('#screen .slab-hero .sh-slab').boundingBox();
    expect(hero.x).toBeGreaterThan(text.x + text.width);
    await noSideScroll(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-desktop-vault.png' });

    await page.locator('#screen [data-do=grade]').click();
    await page.locator('#screen [data-pick=gandoe-cloude-wizard]').click();
    const grid = await page.locator('#screen .pick-grid').boundingBox(), panel = await page.locator('#screen .seal-panel').boundingBox();
    expect(panel.x).toBeGreaterThan(grid.x + grid.width);
    await noSideScroll(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-desktop-pick.png' });

    await page.locator('#screen [data-do=seal]').click();
    await expect(page.locator('#screen .reveal-actions')).toBeVisible({ timeout: 5000 });
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-desktop-result.png' });

    const ten = (await me(page)).slabs.find((s) => s.cardId === 'michelle-iron-tuk').id;
    await page.evaluate((id) => window.MosjesSlabs.open(id), ten);
    await expect.poll(() => route(page)).toBe('slab');
    const stage = await page.locator('#screen .detail-stage').boundingBox(), side = await page.locator('#screen .detail-side').boundingBox();
    expect(side.x).toBeGreaterThan(stage.x + stage.width);
    const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(size).toEqual([1920, 1080]);
    await expect(page.locator('#screen .part.low')).toHaveCount(0); // a 10: no flaws to mark
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-desktop-detail.png' });
    expect(errors).toEqual([]);
  });
});

// Design package 30 Nov (SLABS-UPDATE.md): the card shows its own condition; a Confetti 10 is the Obby grail.
test('Condition on the card + the Obby grail: flaws show one mark each, a 10 none; only a Confetti 10 gets the red OBBY GRAIL label', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await seeded(page, { coins: 0, slabs: [
    { id: 'g3', cardId: 'jeffrey-strongman', grade: 3, at: 1, cert: 1, finish: 'normal', scores: report(9, 8, 8, 8) },   // 1 + 2 + 2 + 2 = 7 flaws = a 3
    { id: 'h10', cardId: GANDOE, grade: 10, at: 2, cert: 2, finish: 'holo', scores: report(10, 10, 10, 10) },
    { id: 'c10', cardId: 'binti-sharp-tongue', grade: 10, at: 3, cert: 3, finish: 'confetti', scores: report(10, 10, 10, 10) }
  ], slabVault: { featured: 'c10', cert: 3 } });
  const vars = (sel) => page.locator(sel).first().evaluate((e) => { const c = getComputedStyle(e); return ['--cx', '--k0', '--k1', '--fold'].map((k) => c.getPropertyValue(k).trim()); });
  await page.evaluate(() => window.MosjesSlabs.open('g3'));
  await expect(page.locator('#screen .mslab .mc.mc-cond .print')).toHaveCount(1);
  const v3 = await vars('#screen .mslab .mc.mc-cond');   // look v3 (2 Dec): 1 flaw off-centre, 2 dinged corners, then a crease and a paint scrape
  expect(v3[0]).not.toBe('0%');
  expect(v3.slice(1)).toEqual(['0.55em', '0em', '0em']);   // corner 0 dinged (corner 1 is the 3rd to go), no bent corner
  await expect(page.locator('#screen .mslab .mc.mc-cond .crease')).toHaveCount(1);
  await expect(page.locator('#screen .mslab .mc.mc-cond .scrape')).toHaveCount(1);
  await expect(page.locator('#screen .mslab .mc.mc-cond .gem')).toHaveCount(0);
  await expect(page.locator('#screen .mslab.cf10')).toHaveCount(0);
  await page.evaluate(() => window.MosjesSlabs.open('h10'));
  expect(await vars('#screen .mslab .mc.mc-cond')).toEqual(['0%', '0em', '0em', '0em']);      // a 10 shows none of it
  await expect(page.locator('#screen .mslab .mc.mc-cond .crease, #screen .mslab .mc.mc-cond .scrape')).toHaveCount(0);
  await expect(page.locator('#screen .mslab .mc.mc-cond .gem')).toHaveCount(1);           // only the Gem Mint shine
  await expect(page.locator('#screen .mslab.cf10')).toHaveCount(0);                     // a Holo 10 keeps the white label
  await expect(page.locator('#screen .mslab-label b')).toHaveText('MOSJES GRADING');
  await page.evaluate(() => window.MosjesSlabs.open('c10'));
  await expect(page.locator('#screen .mslab.cf10 .mslab-label b')).toHaveText('OBBY GRAIL');
  await expect(page.locator('#screen .mslab.cf10 .sl-mark')).toHaveCount(1);
  expect(await page.locator('#screen .mslab.cf10 .mslab-label').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(190, 30, 44)');
  await page.goto(URL + '#collection');
  await expect(page.locator('#screen .vault .featured .slab.grail')).toHaveCount(1);   // the showcase in the Collection too
  expect(errors).toEqual([]);
});
