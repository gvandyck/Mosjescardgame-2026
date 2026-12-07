// Bench v2 (Gandalf, 7 Dec 2026): the celebration when you turn over a Holo, Confetti or Vissa card (js/app/fx-pull.js).
// Never for a Normal card; it grows Holo < Confetti < Vissa; also from Reveal all; tap closes it; Off / reduced motion show none.
// Moments are frozen with MomentFx.hold(true) and stepped; no spec waits on animation timing.
// Run: BENCH_PORT=5641 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-pull
import { test, expect } from '@playwright/test';
import { moment, stepMoment, stepUntil, buzzLog } from './fx-helpers.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Log in with packs, force the last card's finish, rip, then set the Animations setting and the hold. */
async function rip(page, finish, { anim = 'normal', packs = 1 } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((n) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': n }; p.collection = {}; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  }, packs);
  await page.goto(URL + '#packs');
  await page.reload();
  await page.evaluate((f) => {
    const S = window.MosjesStore;
    S.rng = () => 0.99;
    if (f === 'vissa') S.data.vissaPct = 100;
    else if (f !== 'normal') S.pack('obby-crew').slots[4][f] = 100;
  }, finish);
  await page.locator('#screen [data-do=rip]').click();
  await expect(page.locator('#screen .rcard')).toHaveCount(5);
  await expect(page.locator('body > .rip-pack')).toHaveCount(0);
  await page.evaluate((a) => { window.__bench.anim(a); window.MomentFx.hold(true); }, anim);
  return errors;
}
/* The foil card of the pack (a Holo is not always last in the row); the last card when there is none. */
const last = (page) => page.locator('#screen .rcard[data-finish], #screen .rrow:not(:has([data-finish])) .rslot:last-child .rcard');
const party = (page) => page.locator('#mfx .pull');
/* Tap the last card and get past the build-up, to the celebration's first stage. */
async function turn(page) {
  await last(page).click();
  await page.evaluate(() => { const M = window.MomentFx; for (let i = 0; i < 8 && M.kind === 'tease'; i++) M.step(); });
}
/* What the celebration on screen is made of. */
const made = (page) => page.evaluate(() => {
  const n = (s) => document.querySelectorAll('#mfx ' + s).length;
  return { rays: n('.pull-rays'), rings: n('.pull-ring'), bits: n('.pull-bit'), flash: n('.mfx-flash') };
});
const clean = async (page) => {
  await expect(party(page)).toHaveCount(0);
  await expect(page.locator('#screen .pfx-lifted, #screen .pfx-party')).toHaveCount(0);
};

test.afterEach(async ({ page }) => { await page.evaluate(() => window.MomentFx && window.MomentFx.hold(false)).catch(() => {}); });

test('A Normal card is never celebrated', async ({ page }) => {
  const errors = await rip(page, 'normal');
  await turn(page);
  await expect(last(page)).toHaveClass(/\bup\b/);
  expect((await moment(page)).kind).toBeNull();
  await page.locator('#screen .rcard').first().click();
  expect((await moment(page)).kind).toBeNull();
  await clean(page);
  expect(errors).toEqual([]);
});

const SHOW = {
  holo: { word: 'HOLO!', stages: ['turn', 'burst', 'out'], made: { rays: 0, rings: 1, bits: 16, flash: 0 } },
  confetti: { word: 'CONFETTI!', stages: ['turn', 'burst', 'out'], made: { rays: 1, rings: 2, bits: 44, flash: 1 } },
  vissa: { word: 'VISSA!!!', stages: ['turn', 'burst', 'encore', 'out'], made: { rays: 2, rings: 3, bits: 40, flash: 1 } }
};
for (const [finish, want] of Object.entries(SHOW)) {
  test(finish + ': the card flips, lifts to the middle with its own show, drops back; nothing left over', async ({ page }) => {
    const errors = await rip(page, finish);
    await turn(page);
    await expect(last(page)).toHaveClass(/\bup\b/);
    expect(await moment(page)).toEqual({ kind: 'pull', stage: 'turn', busy: true });
    await expect(party(page)).toHaveCount(0);
    const stages = ['turn'];
    await stepMoment(page);
    stages.push((await moment(page)).stage);
    await expect(party(page)).toHaveClass(new RegExp('pull-' + finish));
    await expect(page.locator('#mfx .pull-word')).toHaveText(want.word);
    await expect(page.locator('#mfx .pull-hero .mc.fin-' + finish)).toHaveCount(1);
    await expect(page.locator('#mfx .pull-hero .mc.anim')).toHaveCount(0);   // the big copy stands still (cheap on a phone)
    await expect(last(page)).toHaveClass(/pfx-lifted/);
    expect(await made(page)).toEqual(want.made);
    if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/pull-' + finish + '.png' }); }
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
    // The word fits the screen.
    expect(await page.locator('#mfx .pull-word').evaluate((w) => [...w.children].reduce((s, c) => s + c.offsetWidth, 0) < window.innerWidth)).toBe(true);
    while ((await moment(page)).busy) { await stepMoment(page); const m = await moment(page); if (m.busy) stages.push(m.stage); }
    expect(stages).toEqual(want.stages);
    await clean(page);
    await expect(last(page)).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('A tap closes the celebration and does nothing else', async ({ page }) => {
  const errors = await rip(page, 'confetti');
  await turn(page);
  await stepMoment(page);
  await page.locator('#screen [data-do=all]').click({ force: true });   // under the dark: the tap only closes the show
  expect((await moment(page)).kind).toBeNull();
  await expect(page.locator('#screen .rcard.up')).toHaveCount(1);
  await clean(page);
  expect(errors).toEqual([]);
});

test('Reveal all celebrates the foil too', async ({ page }) => {
  const errors = await rip(page, 'vissa');
  await page.locator('#screen [data-do=all]').click();
  await expect.poll(async () => (await moment(page)).kind).toBe('pull');
  expect(await stepUntil(page, 'burst')).toBe('burst');
  await expect(party(page)).toHaveClass(/pull-vissa/);
  await expect(page.locator('#screen .rcard.up')).toHaveCount(5);
  await page.evaluate(() => window.MomentFx.skip());
  await clean(page);
  await expect(page.locator('#screen .open-hd h1')).toHaveText('Pack haul');
  expect(errors).toEqual([]);
});

test('Leaving the screen during a celebration takes it away', async ({ page }) => {
  const errors = await rip(page, 'holo');
  await turn(page);
  await stepMoment(page);
  await page.evaluate(() => window.Shell.go('store'));
  await expect.poll(async () => (await moment(page)).kind).toBeNull();
  await expect(party(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('The better the finish, the longer the show and the buzz', async ({ page }) => {
  await buzzLog(page);
  await rip(page, 'vissa');
  await turn(page);
  await stepMoment(page);
  expect(await page.evaluate(() => window.__buzz.at(-1))).toEqual([60, 50, 60, 50, 60, 50, 260]);
  const ms = await page.evaluate(() => ['holo', 'confetti', 'vissa'].map((f) => window.UI.fxMs('pull-' + f, true)));
  expect(ms[0]).toBeGreaterThan(0);
  expect(ms[1]).toBeGreaterThan(ms[0]);
  expect(ms[2]).toBeGreaterThan(ms[1]);
});

test('Animations Off: a foil just flips', async ({ page }) => {
  const errors = await rip(page, 'vissa', { anim: 'off' });
  await last(page).click();
  await expect(last(page)).toHaveClass(/\bup\b/);
  expect((await moment(page)).kind).toBeNull();
  await clean(page);
  expect(errors).toEqual([]);
});

test('Reduced motion: a foil just flips', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await rip(page, 'confetti');
  await last(page).click();
  await expect(last(page)).toHaveClass(/\bup\b/);
  expect((await moment(page)).kind).toBeNull();
  await clean(page);
  expect(errors).toEqual([]);
});
