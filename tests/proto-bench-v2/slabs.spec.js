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
/* Grading takes a day (6 Dec): Send → the card waits at the grader; rush() brings it back; Reveal grade shows it. */
async function sendAndReveal(page, which = 'seal') {
  await page.locator('#screen [data-do=' + which + ']').click();
  await page.locator('#screen .sent-box').waitFor();
  await page.evaluate(() => window.MosjesSlabs.rush());
  await page.locator('#screen [data-reveal]').first().click();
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
      coins: 2000,   // grading a Rare (Gandoe) costs 200 (6 Dec)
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
    // Simple since 6 Dec: pick a copy and look at the card. No grade guess, no meters: the grade is a surprise.
    await expect(page.locator('#screen .cond-copies .chip')).toHaveCount(2);
    await expect(page.locator('#screen .cond-look-solo .mc')).toHaveCount(1);
    await expect(page.locator('#screen .cond-range, #screen .cond-parts, #screen .grade-check')).toHaveCount(0);
    await page.locator('#screen .cond-copies [data-copy="1"]').click();
    await expect(page.locator('#screen .cond-copies [data-copy="1"]')).toHaveAttribute('aria-pressed', 'true');
    await noSideScroll(page);
    await bigTargets(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-pick.png' });

    await page.locator('#screen [data-do=seal]').click();
    // Paid and fixed straight away (a reload can't re-roll it); the card waits at the grader for a day (6 Dec).
    p = await me(page);
    expect(p.coins).toBe(1800);
    expect(p.collection[GANDOE]).toBe(1);
    expect(p.slabs).toHaveLength(0);
    expect(p.slabVault.grading).toHaveLength(1);
    const g = p.slabVault.grading[0];
    expect(g.slab).toMatchObject({ cardId: GANDOE, grade: 9, scores: report(9, 9, 10, 10), cert: 1 });
    expect(g.back - g.sent).toBe(12 * 3600e3);
    expect(g.express).toBe(false);
    expect(reports(p)[GANDOE]).toEqual([report(5, 10, 10, 10)]); // copy 1 stays loose
    await expect(page.locator('#screen .sent-box h2')).toHaveText('Gandoe · The Cloude Wizard');
    await expect(page.locator('#screen .sent-box')).toContainText('It comes back tomorrow at');
    await expect(page.locator('#screen .gr-item [data-left]')).toHaveText(/^Back in (12 h|11 h 59 min)$/);
    await noSideScroll(page);
    await bigTargets(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-sent.png' });
    // The vault shows it at the grader, no Reveal yet; a reload keeps it there.
    await page.locator('#screen .reveal-actions [data-do=vault]').click();
    await expect.poll(() => route(page)).toBe('slabs');
    await expect(page.locator('#screen .grader .gr-item')).toHaveCount(1);
    await expect(page.locator('#screen [data-reveal]')).toHaveCount(0);
    await page.reload();
    await expect(page.locator('#screen .grader .gr-item')).toHaveCount(1);
    // A day later it is back: Reveal grade takes it into the vault and plays the grade.
    await page.evaluate(() => window.MosjesSlabs.rush());
    await expect(page.locator('#screen .gr-item.back .gr-back')).toHaveText('Back from grading!');
    await page.locator('#screen [data-reveal]').click();
    await expect.poll(() => route(page)).toBe('slabs');
    p = await me(page);
    expect(p.slabs).toHaveLength(1);
    expect(p.slabs[0]).toMatchObject({ cardId: GANDOE, grade: 9, scores: report(9, 9, 10, 10), cert: 1 });
    expect(p.slabVault.grading).toHaveLength(0);
    // Animations are Off by default, so the result shows at once (D-13); the sealing moment is in fx-seal.spec.js.
    await expect(page.locator('#gr-pop .reveal-text h2')).toHaveText('Mint 9. So close.');
    await expect(page.locator('#gr-pop .mslab.rolling')).toHaveCount(0);
    await expect(page.locator('#gr-pop .mslab .num')).toHaveText('9');
    await expect(page.locator('#gr-pop .mslab .sl-grade small')).toHaveText('MINT');
    await expect(page.locator('#gr-pop .reveal-text p')).toContainText('2 flaws: a bit off-centre, a dinged corner. You have 1 more loose copy of Gandoe');
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-result.png' });

    await page.locator('#gr-pop [data-do=view]').click();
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
    const errors = await seeded(page, { coins: 20, collection: { 'kannetje-melk': 1 },
      hidden: { 'kannetje-melk': [report(10, 10, 10, 10)] } });
    await page.goto(URL + '#slabs-grade');
    await page.locator('#screen [data-pick=kannetje-melk]').click();
    await expect(page.locator('#screen [data-do=seal]')).toBeDisabled();
    await expect(page.locator('#screen [data-why]')).toHaveText('You need 50 coins; you have 20.');
    expect(await page.evaluate(() => window.MosjesSlabs.seal('kannetje-melk'))).toEqual({ error: 'You need 50 coins.' });

    await page.evaluate(() => window.MosjesSave.changeMe((p) => { p.coins = 800; }));
    await page.goto(URL + '#slabs');
    await page.goto(URL + '#slabs-grade');
    await page.locator('#screen [data-pick=kannetje-melk]').click();
    await sendAndReveal(page);
    await expect(page.locator('#gr-pop .reveal-text h2')).toHaveText('GEM MINT 10!', { timeout: 5000 });
    await expect(page.locator('#gr-pop .reveal-stage.ten')).toBeVisible();
    await expect(page.locator('#gr-pop .mslab.g10.lk-normal-10 .num')).toHaveText('10');
    let p = await me(page);
    expect(p.collection['kannetje-melk']).toBeUndefined();
    expect(reports(p)['kannetje-melk']).toBeUndefined();
    expect(p.coins).toBe(750);   // a Common, Normal copy: 50 (6 Dec)
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-ten.png' });

    // No loose cards left: the pick screen says so.
    await page.locator('#gr-pop [data-do=again]').click();
    await expect(page.locator('#gr-pop .gr-none')).toContainText('No loose cards');
    await page.locator('#gr-pop .gr-x').click();

    // A second slab, made the quick way; make it the showcase from its detail page.
    await page.evaluate(() => { window.MosjesSave.changeMe((p) => { p.coins = 1300; p.collection['jeffrey-strongman'] = 1; }); });
    const second = await page.evaluate(() => window.MosjesSlabs.seal('jeffrey-strongman').then((r) => r.slab.id));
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

  test('Grading takes 12 hours (Gandalf, 7 Dec): Express is 3× the fee and back in 30 minutes; at most 3 at the grader; the vault and the Lobby show them', async ({ page }) => {
    const errors = await seeded(page, { coins: 1000, collection: { 'kannetje-melk': 4, [GANDOE]: 1 } });
    await page.goto(URL + '#slabs-grade');
    await page.locator('#screen [data-pick=kannetje-melk]').click();
    await expect(page.locator('#screen [data-do=seal]')).toHaveText('Send to grading · 50 coins');
    await expect(page.locator('#screen [data-do=express]')).toHaveText('Express · 30 minutes · 150 coins');
    await page.locator('#screen [data-do=express]').click();
    await expect(page.locator('#screen .sent-box .eyebrow')).toHaveText('Express grading');
    await expect(page.locator('#screen .gr-item .gr-express')).toHaveText('Express');
    let p = await me(page);
    expect(p.coins).toBe(850);
    const fast = p.slabVault.grading[0];
    expect(fast.express).toBe(true);
    expect(fast.back - fast.sent).toBe(1800e3);
    expect(await page.evaluate((id) => window.MosjesSlabs.collect(id), fast.id)).toBeNull();   // not back yet
    // Two Standard ones fill the 3 slots.
    for (let i = 0; i < 2; i++) {
      await page.locator('#screen [data-do=again]').click();
      await page.locator('#screen [data-pick=kannetje-melk]').click();
      await page.locator('#screen [data-do=seal]').click();
    }
    await expect(page.locator('#screen .grader h2 small')).toHaveText('3 of 3');
    await page.locator('#screen [data-do=again]').click();
    await page.locator('#screen [data-pick="' + GANDOE + '"]').click();
    await expect(page.locator('#screen [data-do=seal]')).toBeDisabled();
    await expect(page.locator('#screen [data-do=express]')).toBeDisabled();
    await expect(page.locator('#screen [data-why]')).toHaveText(/^All 3 grading slots are full\. The next card is back in ([1-3]?\d min)\.$/);
    expect(await page.evaluate((id) => window.MosjesSlabs.send(id, 0).then((r) => r.error), GANDOE)).toMatch(/^All 3 grading slots are full/);
    p = await me(page);
    expect(p.coins).toBe(750);   // 1000 − 150 Express − 50 − 50
    expect(p.collection['kannetje-melk']).toBe(1);
    // The Lobby tile says where they are.
    await page.goto(URL + '#dashboard');
    await expect(page.locator('#screen [data-k=slabs]')).toHaveText('No slabs yet · 3 at the grader');
    // Half an hour later the Express one is back.
    await page.evaluate((id) => window.MosjesSave.changeMe((q) => { q.slabVault.grading.find((x) => x.id === id).back = Date.now() - 1; }), fast.id);
    await page.reload();
    await expect(page.locator('#screen [data-k=slabs]')).toHaveText('No slabs yet · 1 back from grading!');
    await page.goto(URL + '#slabs');
    await expect(page.locator('#screen .slab-hero .sh-sub')).toHaveText('Your first card is at the grader.');
    await expect(page.locator('#screen .gr-item')).toHaveCount(3);
    await expect(page.locator('#screen .gr-item.back')).toHaveCount(1);
    await expect(page.locator('#screen .gr-item').first()).toHaveClass(/back/);   // the one that is back comes first
    await noSideScroll(page);
    await bigTargets(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/slabs-phone-grader.png' });
    await page.locator('#screen [data-reveal]').click();
    await expect.poll(() => route(page)).toBe('slabs');
    await expect(page.locator('#gr-pop .reveal-actions')).toBeVisible();
    p = await me(page);
    expect(p.slabs).toHaveLength(1);
    expect(p.slabs[0].id).toBe(fast.id);
    expect(p.slabVault.grading).toHaveLength(2);
    expect(p.slabVault.featured).toBe(fast.id);
    expect(errors).toEqual([]);
  });

  test('Collection hook: mountCondition shows the copies of a card in any box; Grade sends that copy at once (19 Dec)', async ({ page }) => {
    const errors = await seeded(page, { coins: 2000, collection: { 'youri-speedrunner': 3 },
      hidden: { 'youri-speedrunner': [report(7, 8, 7, 9), report(10, 10, 10, 10), report(6, 9, 9, 9)] } });
    await page.goto(URL + '#dashboard');
    await page.evaluate(() => {
      const box = document.createElement('div'); box.id = 'viewer';
      box.style.cssText = 'position:fixed;inset:0;z-index:100;overflow:auto;background:#0c0b11'; // above the dashboard's phone nav bar
      document.body.appendChild(box);
      window.MosjesSlabs.mountCondition(box, 'youri-speedrunner');
    });
    await expect(page.locator('#viewer .cc-strip .cc-tile')).toHaveCount(3);   // 20 Dec: one strip, no copy numbers
    await page.locator('#viewer [data-copy="1"]').click();
    await expect(page.locator('#viewer [data-copy="1"]')).toHaveAttribute('aria-pressed', 'true');
    // Simple since 6 Dec: no guess, no meters, no small close-up (the viewer's big card shows the copy).
    await expect(page.locator('#viewer .cond-range, #viewer .cond-parts, #viewer .cond-look, #viewer .grade-check')).toHaveCount(0);
    if (SHOTS) await page.locator('#viewer').screenshot({ path: SHOTS + '/slabs-condition-box.png' });
    await page.locator('#viewer [data-send][data-speed=regular]').click();
    await expect.poll(() => route(page)).toBe('slabs-grade');
    await page.evaluate(() => document.getElementById('viewer').remove()); // the test box, not part of the app
    await page.locator('#screen .sent-box').waitFor();
    await page.evaluate(() => window.MosjesSlabs.rush());
    await page.locator('#screen [data-reveal]').first().click();
    await expect(page.locator('#gr-pop .reveal-text h2')).toHaveText('GEM MINT 10!', { timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test('Odds: every pulled copy is a 7 or better in half steps (2 Dec), about 8 in 100 are a 10, most are 7 to 8.5; grade = the worst part, scores in steps of ½ (20 steps, 6 Dec)', async ({ page }) => {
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
        if (g !== low || v.some((x) => x * 2 !== Math.round(x * 2))) minOk = false;   // condition v3: the worst part, in steps of ½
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
    await page.evaluate(() => (async () => { for (const id of ['binti-sharp-tongue', 'gym', 'michelle-iron-tuk']) await window.MosjesSlabs.seal(id); })());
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

    await sendAndReveal(page);
    await expect(page.locator('#gr-pop .reveal-actions')).toBeVisible({ timeout: 5000 });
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

// Design package 30 Nov (SLABS-UPDATE.md): the card shows its own condition. Labels (7 Dec): every 10 its own design.
test('Condition on the card: flaws show one mark each, a 10 none; every slab reads the same and each 10 has its own label', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await seeded(page, { coins: 0, slabs: [
    { id: 'g3', cardId: 'jeffrey-strongman', grade: 3, at: 1, cert: 1, finish: 'normal', scores: report(9, 8, 8, 8) },   // 1 + 2 + 2 + 2 = 7 flaws = a 3
    { id: 'h10', cardId: GANDOE, grade: 10, at: 2, cert: 2, finish: 'holo', scores: report(10, 10, 10, 10) },
    { id: 'c10', cardId: 'binti-sharp-tongue', grade: 10, at: 3, cert: 3, finish: 'confetti', scores: report(10, 10, 10, 10) }
  ], slabVault: { featured: 'c10', cert: 3 } });
  // look v4 (19 Dec): centering shift, rounded dinged corners (their own border-radius), creases, ink flaws
  const look = (sel) => page.locator(sel).first().evaluate((e) => ({ cx: e.style.getPropertyValue('--cx').trim(), cy: e.style.getPropertyValue('--cy').trim(),
    radius: e.style.borderRadius, fold: !!e.querySelector('.w-dark line') }));
  await page.evaluate(() => window.MosjesSlabs.open('g3'));
  await expect(page.locator('#screen .mslab .mc.mc-cond .print')).toHaveCount(1);
  const v4 = await look('#screen .mslab .mc.mc-cond');   // 1 flaw off-centre, 2 dinged corners, then a crease and ink flaws
  expect(v4.cx + v4.cy).not.toBe('0%0%');
  // two corners dinged (which two differs per copy), no bent corner
  expect([...v4.radius.matchAll(/calc\(([\d.]+)em\)/g)].map((m) => +m[1] > 1.5)).toEqual(expect.arrayContaining([true, true, false, false]));
  expect([...v4.radius.matchAll(/calc\(([\d.]+)em\)/g)].filter((m) => +m[1] > 1.5)).toHaveLength(2);
  expect(v4.fold).toBe(false);
  await expect(page.locator('#screen .mslab .mc.mc-cond .w-crease')).toHaveCount(1);
  await expect(page.locator('#screen .mslab .mc.mc-cond .w-dodge')).toHaveCount(1);   // roller lines
  await expect(page.locator('#screen .mslab .mc.mc-cond .gem')).toHaveCount(0);
  await expect(page.locator('#screen .mslab.lk-normal .mslab-label .sl-name')).toHaveText('Jeffrey');
  await expect(page.locator('#screen .mslab.lk-normal .mslab-label b')).toHaveText('COMMON');
  await page.evaluate(() => window.MosjesSlabs.open('h10'));
  expect(await look('#screen .mslab .mc.mc-cond')).toEqual({ cx: '0%', cy: '0%', radius: '', fold: false });      // a 10 shows none of it
  await expect(page.locator('#screen .mslab .mc.mc-cond .mw, #screen .mslab .mc.mc-cond .w-crease')).toHaveCount(0);
  await expect(page.locator('#screen .mslab .mc.mc-cond .gem')).toHaveCount(1);           // only the Gem Mint shine
  await expect(page.locator('#screen .mslab.lk-holo-10')).toHaveCount(1);
  await expect(page.locator('#screen .mslab-label b')).toHaveText('HOLO');
  await page.evaluate(() => window.MosjesSlabs.open('c10'));
  await expect(page.locator('#screen .mslab.lk-confetti-10 .mslab-label b')).toHaveText('CONFETTI');
  await expect(page.locator('#screen .mslab .sl-mark')).toHaveCount(1);   // every label has the Obby mark (13 Dec)
  expect(await page.locator('#screen .mslab.lk-confetti-10 .mslab-label').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(20, 16, 42)');
  await page.goto(URL + '#collection');
  await expect(page.locator('#screen .vault .featured .slab.lk-confetti-10')).toHaveCount(1);   // the showcase in the Collection too
  expect(errors).toEqual([]);
});

test('Numbered toppers (7 Dec): every Wavey 10 gets the next number, with no limit, and stays a 10', async ({ page }) => {
  await page.goto(URL);
  const send = () => page.evaluate(async () => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    if (!S.me()) { S.create('Gandalf'); S.changeMe((p) => { p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; }); }
    S.changeMe((p) => {
      p.coins = 10000;
      C.add(p, 'kannetje-melk', 'wavey');
      const list = p.copies['kannetje-melk'];
      list[list.length - 1].scores = C.scoresFor(10, Math.random);
    });
    const at = S.me().copies['kannetje-melk'].length - 1;
    const r = await window.MosjesSlabs.send('kannetje-melk', at);
    window.MosjesSlabs.rush(r.sent.id);
    return r.sent.id;
  });
  const reveal = async () => { const id = await send(); return page.evaluate((x) => window.MosjesSlabs.reveal(x), id); };
  const first = await reveal();
  expect(first.grade).toBe(10);
  expect(first.topper.no).toBe(1);
  const second = await reveal();
  expect(second.grade).toBe(10);
  expect(second.topper.no).toBe(2);
  await page.evaluate((id) => window.MosjesSlabs.open(id), second.id);
  await expect(page.locator('#screen .detail-head .eyebrow')).toContainText('No. 2');
  await expect(page.locator('#screen .detail-stage .sl-no')).toHaveText('No. 2');
  if (SHOTS) { await page.setViewportSize({ width: 1920, height: 1080 }); await page.screenshot({ path: SHOTS + '/slab-topper-1920.png' }); }
});

/* Gandalf, 7 Dec 2026: "notice the glow clipping": the glow around a slab stopped in a straight line at the edge of the middle column. */
test('Slab page at Full HD: nothing cuts the glow off before the edge of the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave, C = window.MosjesCopies;
    S.create('Gandalf');
    S.changeMe((p) => {
      p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 };
      p.slabs = [{ id: 'glow', cardId: 'kannetje-melk', grade: 10, finish: 'wavey', holo: true, scores: C.scoresFor(10, Math.random), cert: 1, at: 1 }];
      p.slabVault = { featured: 'glow', open: null, cert: 1 };
    });
    window.MosjesSlabs.open('glow');
  });
  await expect(page.locator('#screen .detail-stage .mslab')).toBeVisible();
  const cut = await page.evaluate(() => {
    const out = [];
    for (let el = document.querySelector('#screen .detail-stage'); el && el !== document.documentElement; el = el.parentElement) {
      const s = getComputedStyle(el), r = el.getBoundingClientRect();
      if (s.overflowX !== 'visible' && (r.left > 0 || r.right < document.documentElement.clientWidth)) out.push(el.className || el.id || el.tagName);
    }
    return out;
  });
  if (SHOTS) await page.screenshot({ path: SHOTS + '/slab-glow-1920.png' });
  expect(cut).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});
