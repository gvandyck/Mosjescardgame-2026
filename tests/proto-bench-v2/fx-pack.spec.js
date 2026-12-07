// Bench v2 (Phase 76, plan 76-02): the build-up before a big card flips in the pack reveal row (js/app/fx-pack.js).
// D-01 Confetti: glow → shake → shake-hard → rainbow rays → flash → flip. D-02 Rare / Holo: glow → shake → rays → flip;
// other plain cards flip at once. D-03 tap to skip, Reveal all. D-04 haul unchanged. D-13 Off / reduced motion. D-14 buzz.
// Moments are frozen with MomentFx.hold(true) and stepped; no spec waits on animation timing.
// Run: BENCH_PORT=5572 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-pack
import { test, expect } from '@playwright/test';
import { moment, stepMoment, stepUntil, buzzLog } from './fx-helpers.js';

const URL = '/prototypes/bench-v2/index.html?local';  // ?local: the device save, now a Firebase config exists

/* Log in with packs (copy of packs.spec.js player()). Returns the live page-error list. */
async function player(page, packs) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((pk) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = pk; p.collection = {}; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  }, packs);
  await page.goto(URL + '#packs');
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('packs');
  return errors;
}
const step = (page) => page.locator('#screen').getAttribute('data-step');
const status = (page) => page.locator('#screen .rip-status');
const cards = (page) => page.locator('#screen .rcard');
const last = (page) => cards(page).last();

/* Force the pack: four ordinary cards and a Mosje last, plain ('rare'), 'holo' or 'confetti'. */
async function force(page, kind) {
  await page.evaluate((kind) => {
    const finish = kind === 'rare' ? 'normal' : kind;
    window.MosjesStore.roll = () => ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh'].map((id) => ({ id, finish: 'normal' }))
      .concat({ id: 'coert-tech-savant', finish });
  }, kind);
}
/* Rip with the button (copy of packs.spec.js ripButton()), then set the Animations setting and the hold. */
async function ripTo(page, { anim = 'normal', hold = true } = {}) {
  await page.locator('#screen [data-do=rip]').click();
  await expect.poll(() => step(page)).toBe('reveal');
  await expect(cards(page)).toHaveCount(5);
  await expect(page.locator('body > .rip-pack')).toHaveCount(0);   // the deal has landed (reveal.js removes the pack after it)
  await page.evaluate(({ anim, hold }) => { window.__bench.anim(anim); window.MomentFx.hold(hold); }, { anim, hold });
}
async function noSideScroll(page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw).toBeLessThanOrEqual(cw);
}
/* A tap on the page that is not a button: the header title. */
const tapPage = (page) => page.locator('#screen .open-hd h1').click();

test.afterEach(async ({ page }) => { await page.evaluate(() => window.MomentFx && window.MomentFx.hold(false)).catch(() => {}); });

test('A Common card flips at once, a Mosje too: no build-up', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1 });
  await force(page, 'rare');
  await ripTo(page);
  await cards(page).first().click();
  await expect(cards(page).first()).toHaveClass(/up/);
  expect((await moment(page)).kind).toBeNull();
  await last(page).click();   // the Common Mosje
  await expect(last(page)).toHaveClass(/up/);
  expect((await moment(page)).kind).toBeNull();
  expect(errors).toEqual([]);
});

test('Holo: glow → shake → rays behind the card → flip → celebration; nothing left over', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1 });
  await force(page, 'holo');
  await ripTo(page);
  await expect(last(page)).not.toHaveClass(/gl-/);   // no face-down glow (6 Dec 2026); the build-up starts on the tap
  await last(page).click();
  expect(await moment(page)).toEqual({ kind: 'tease', stage: 'glow', busy: true });
  await expect(last(page)).not.toHaveClass(/\bup\b/);
  await expect(last(page)).toHaveClass(/pfx-glow/);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('shake');
  await expect(page.locator('#screen .rslot').last()).toHaveClass(/pfx-shake/);
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('rays');
  await expect(page.locator('.mfx-rays')).toHaveCount(1);
  const where = await page.evaluate(() => {
    const slot = document.querySelectorAll('#screen .rslot')[4], card = slot.querySelector('.rcard');
    const r = card.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      first: slot.firstElementChild.classList.contains('mfx-rays'),
      before: !!(slot.querySelector('.mfx-rays').compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING),
      inLayer: !!document.querySelector('#mfx .mfx-rays'),
      onCard: !!hit && card.contains(hit)
    };
  });
  expect(where).toEqual({ first: true, before: true, inLayer: false, onCard: true });
  await noSideScroll(page);
  await stepMoment(page);
  await expect(last(page)).toHaveClass(/up/);
  expect((await moment(page)).kind).toBe('pull');   // the celebration (fx-pull.spec.js)
  await tapPage(page);
  expect((await moment(page)).kind).toBeNull();
  await expect(page.locator('.mfx-rays')).toHaveCount(0);
  expect(await page.evaluate(() => { const l = document.getElementById('mfx'); return l ? l.children.length : 0; })).toBe(0);
  await expect(page.locator('#screen .rslot.pfx-on, #screen .pfx-glow, #screen .pfx-busy')).toHaveCount(0);
  await expect(status(page)).toHaveText('✦ Holo Coert! Worth slabbing.');
  expect(errors).toEqual([]);
});

// Gandalf, 6 Dec 2026: "remove the holo GLOW when opening packs, it ruins the surprise".
test('Holo: no glow face down; the build-up has the Holo light', async ({ page }) => {
  await player(page, { 'obby-crew': 1 });
  await force(page, 'holo');
  await ripTo(page);
  await expect(last(page)).not.toHaveClass(/gl-/);   // no face-down glow (6 Dec 2026); the build-up starts on the tap
  await expect(page.locator('#screen')).not.toContainText('Holo!');
  await last(page).click();
  expect(await stepUntil(page, 'rays')).toBe('rays');
  const ray = await page.locator('.mfx-rays').evaluate((e) => e.style.getPropertyValue('--ray'));
  expect(ray).toContain('--tease-holo');
  await page.evaluate(() => window.MomentFx.skip());
  await expect(last(page)).toHaveClass(/up/);
});

test('Confetti: glow → shake → shake-hard → rainbow rays → flash → flip', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1 });
  await force(page, 'confetti');
  await ripTo(page);
  await expect(last(page)).not.toHaveClass(/gl-/);
  await last(page).click();
  const seen = [(await moment(page)).stage];
  for (let i = 0; i < 4; i++) { await stepMoment(page); seen.push((await moment(page)).stage); }
  expect(seen).toEqual(['glow', 'shake', 'shake-hard', 'rays', 'flash']);
  await expect(page.locator('#screen .rslot').last().locator('> .mfx-rays.rainbow')).toHaveCount(1);
  await expect(page.locator('#mfx .mfx-flash.big')).toHaveCount(1);
  await expect(last(page)).not.toHaveClass(/\bup\b/);
  await noSideScroll(page);
  await stepMoment(page);
  await expect(last(page)).toHaveClass(/up/);
  expect((await moment(page)).kind).toBe('pull');   // the foil celebration takes over (fx-pull.spec.js)
  await expect(page.locator('.mfx-rays, .mfx-flash')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('A tap during the build-up shows the card at once; the next pack\'s big card still builds up', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 2 });
  await force(page, 'confetti');
  await ripTo(page);
  await last(page).click();
  await stepMoment(page);
  expect((await moment(page)).stage).toBe('shake');
  await tapPage(page);
  await expect(last(page)).toHaveClass(/up/);
  expect((await moment(page)).kind).toBe('pull');   // the build-up is over, the celebration starts
  await tapPage(page);   // a second tap closes it
  expect((await moment(page)).kind).toBeNull();
  await expect(page.locator('.mfx-rays')).toHaveCount(0);
  await expect(page.locator('#screen .open-hd h1')).not.toHaveText('Packs');   // the tap was swallowed, nothing else happened
  // Open another (there once every card is up): a fresh build-up for the next big card.
  await page.locator('#screen [data-do=all]').click();
  await page.locator('#screen [data-do=again]').click();
  await expect.poll(() => step(page)).toBe('sealed');
  await ripTo(page);
  await last(page).click();
  expect(await moment(page)).toEqual({ kind: 'tease', stage: 'glow', busy: true });
  await page.evaluate(() => window.MomentFx.skip());
  await expect(last(page)).toHaveClass(/up/);
  expect(errors).toEqual([]);
});

test('Reveal all during a build-up flips everything and reaches the unchanged Pack haul', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 2 });
  await force(page, 'rare');
  await ripTo(page);
  await last(page).click();
  await stepMoment(page);
  await page.locator('#screen [data-do=all]').click();
  expect((await moment(page)).kind).toBeNull();
  await expect(page.locator('#screen .rcard.up')).toHaveCount(5);
  await expect.poll(() => step(page)).toBe('summary');
  await expect(page.locator('#screen .open-hd h1')).toHaveText('Pack haul');
  await expect(page.locator('#screen .haul-act [data-do=collection]')).toBeVisible();
  await expect(page.locator('#screen .haul-act [data-do=again]')).toBeVisible();
  await expect(page.locator('#screen .haul-wrap .sub')).toContainText(/\d+ new/);
  await expect(page.locator('.mfx-rays')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Leaving with the ‹ arrow during a build-up cancels it; back on #packs there is a fresh sealed pack', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 2 });
  await force(page, 'confetti');
  await ripTo(page);
  await last(page).click();
  await stepUntil(page, 'rays');
  await expect(page.locator('#screen [data-do=again]')).toHaveCount(0);   // cards still face down: no Open another (7 Dec)
  await page.locator('#screen .open-hd .app-back').click();
  await expect.poll(() => page.evaluate(() => window.Shell.current())).toBe('store');
  await expect.poll(() => moment(page)).toEqual({ kind: null, stage: 'idle', busy: false });
  await page.evaluate(() => window.Shell.go('packs'));
  await expect.poll(() => step(page)).toBe('sealed');
  await expect(page.locator('#screen .rip-pack')).toHaveCount(1);
  await expect(page.locator('.mfx-rays, #mfx > *')).toHaveCount(0);
  await expect(page.locator('#screen .pfx-busy')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Animations Off: a Confetti tap flips at once', async ({ page }) => {
  const errors = await player(page, { 'obby-crew': 1 });
  await force(page, 'confetti');
  await ripTo(page, { anim: 'off' });
  await last(page).click();
  await expect(last(page)).toHaveClass(/up/);
  expect((await moment(page)).kind).toBeNull();
  await expect(page.locator('.mfx-rays')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Reduced motion with animations Normal: a Confetti tap flips at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await player(page, { 'obby-crew': 1 });
  await force(page, 'confetti');
  await ripTo(page);
  await last(page).click();
  await expect(last(page)).toHaveClass(/up/);
  expect((await moment(page)).kind).toBeNull();
  expect(errors).toEqual([]);
});

test('Haptics: a Holo flip buzzes [30,40,60] with animations on, nothing with Off', async ({ page }) => {
  await buzzLog(page);
  await player(page, { 'obby-crew': 2 });
  await force(page, 'holo');
  await ripTo(page);
  await last(page).click();
  await page.evaluate(() => window.MomentFx.skip());
  await expect(last(page)).toHaveClass(/up/);
  expect(await page.evaluate(() => window.__buzz)).toEqual([[30, 40, 60]]);
  await page.evaluate(() => window.MomentFx.skip());   // close the celebration
  // Off: the next pack's Holo flips without a buzz.
  await page.evaluate(() => { window.__buzz = []; });
  await page.locator('#screen [data-do=all]').click();
  await page.locator('#screen [data-do=again]').click();
  await expect.poll(() => step(page)).toBe('sealed');
  await force(page, 'holo');
  await ripTo(page, { anim: 'off' });
  await last(page).click();
  await expect(last(page)).toHaveClass(/up/);
  expect(await page.evaluate(() => window.__buzz)).toEqual([]);
});
