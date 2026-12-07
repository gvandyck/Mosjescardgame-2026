// Bench v2 (Gandalf, 7 Dec 2026): the glow behind a Holo, Confetti or Wavey card you turn over (js/app/fx-pull.js).
// Never for a Normal card. It stays as long as the card is on screen (Gandalf: "im not seeing the glow": it used to fade after
// 1.5 s and a second foil cancelled the first). Never blocks a tap. Animations Off / reduced motion show it standing still.
// Run: BENCH_PORT=5641 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-pull
import { test, expect } from '@playwright/test';
import { moment, buzzLog } from './fx-helpers.js';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Log in with packs, force the finishes of the last cards, rip, then set the Animations setting. */
async function rip(page, finishes, { anim = 'normal', packs = 2 } = {}) {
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
  // A fixed pack (like fx-pack.spec.js): since 7 Dec any card can be any version and the order follows pull difficulty.
  await page.evaluate((fs) => {
    const ids = ['energy-physical', 'energy-digital', 'kan-het', 'rebouleh', 'coert-tech-savant'];
    window.MosjesStore.roll = () => ids.map((id, i) => ({ id, finish: fs[i - (ids.length - fs.length)] || 'normal' }));
  }, [].concat(finishes));
  await page.locator('#screen [data-do=rip]').click();
  await expect(page.locator('#screen .rcard')).toHaveCount(5);
  await expect(page.locator('body > .rip-pack')).toHaveCount(0);
  await page.evaluate((a) => window.__bench.anim(a), anim);
  return errors;
}
const card = (page, i) => page.locator('#screen .rcard').nth(i);
const aura = (page) => page.locator('#screen .pull-aura');
const box = (page, i) => card(page, i).evaluate((c) => { const r = c.getBoundingClientRect(); return [r.left, r.width].map(Math.round); });
/* The card itself is on top of every glow, at its middle and near both sides. */
const onTop = (page, i) => card(page, i).evaluate((c) => { const r = c.getBoundingClientRect(); return [0.04, 0.5, 0.96].every((x) => c.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2))); });

test('A Normal card never glows', async ({ page }) => {
  const errors = await rip(page, 'normal');
  await page.locator('#screen [data-do=all]').click();
  await expect(page.locator('#screen .rcard.up')).toHaveCount(5);
  await expect(aura(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const finish of ['holo', 'confetti', 'wavey']) {
  test(finish + ': the card flips where it lies, and its glow stays behind it', async ({ page }) => {
    const errors = await rip(page, finish);
    const before = await box(page, 4);
    await expect(aura(page)).toHaveCount(0);   // face down: no hint
    await card(page, 4).click();
    await expect(page.locator('#screen .rslot').nth(4).locator('> .pull-aura.pull-' + finish)).toHaveCount(1);
    await page.waitForTimeout(4500);   // longer than the old glow lived
    await expect(aura(page)).toHaveCount(1);
    await expect(aura(page).locator('.pull-halo')).toBeVisible();
    expect(await box(page, 4)).toEqual(before);
    expect(await onTop(page, 4)).toBe(true);
    expect(await page.evaluate(() => document.querySelectorAll('#mfx > *').length)).toBe(0);   // nothing but the glow
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw).toBeLessThanOrEqual(cw);
    // No tap is held up, and the glow survives the rest of the pack.
    await card(page, 0).click();
    await expect(page.locator('#screen .rcard.up')).toHaveCount(2);
    expect((await moment(page)).kind).toBeNull();
    await page.locator('#screen [data-do=all]').click();
    await expect(page.locator('#screen .open-hd h1')).toHaveText('Pack haul');
    await expect(aura(page)).toHaveCount(1);
    if (SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: SHOTS + '/pull-' + finish + '.png' }); }
    // The next pack starts clean.
    await page.locator('#screen [data-do=again]').click();
    await expect(aura(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

for (const how of ['Reveal all', 'tapping']) {
  test('Two foils in one pack both glow (' + how + ')', async ({ page }) => {
    const errors = await rip(page, ['holo', 'holo']);
    if (how === 'tapping') { await card(page, 3).click(); await page.waitForTimeout(1100); await card(page, 4).click(); }
    else await page.locator('#screen [data-do=all]').click();
    await expect(page.locator('#screen .rcard.up')).toHaveCount(how === 'tapping' ? 2 : 5);
    await page.waitForTimeout(4500);
    await expect(aura(page)).toHaveCount(2);
    expect(await onTop(page, 3)).toBe(true);   // the second glow never lies over the first card
    expect(await onTop(page, 4)).toBe(true);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/pull-two-' + how.replace(' ', '-') + '.png' });
    expect(errors).toEqual([]);
  });
}

test('The better the finish, the longer the buzz', async ({ page }) => {
  await buzzLog(page);
  await rip(page, 'wavey');
  await card(page, 4).click();
  await expect(aura(page)).toHaveCount(1);
  expect(await page.evaluate(() => window.__buzz)).toContainEqual([60, 50, 60, 50, 60, 50, 260]);
});

for (const [name, anim, reducedMotion] of [['Animations Off', 'off', 'no-preference'], ['Reduced motion', 'normal', 'reduce']]) {
  test(name + ': the glow is there, standing still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    const errors = await rip(page, 'holo', { anim });
    await card(page, 4).click();
    await expect(card(page, 4)).toHaveClass(/\bup\b/);
    await expect(aura(page).locator('.pull-halo')).toBeVisible();
    expect(await aura(page).evaluate((a) => a.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await aura(page).evaluate((a) => getComputedStyle(a).opacity)).toBe('1');
    expect(errors).toEqual([]);
  });
}
