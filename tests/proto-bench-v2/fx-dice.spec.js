// Bench v2: the dice throw (Gandalf, 26 Dec 2026: "animation/effect for dice throws, easy to follow").
// Big white dice, the words in the thrower's colour, "4+ hits" first, then the hits counted; the HP tells nothing before they lie still.
// Run: npx playwright test -c tests/proto-bench-v2/playwright.config.cjs fx-dice.spec.js   (SHOT_DIR=... for pictures)
import { test, expect } from '@playwright/test';
import { login, openBattle } from './fx-helpers.js';

/* Your own turn with this Mosje Active and these dice to come. */
async function setup(page, { id = 'dj-8020', energy = 'energy-creative', rolls, dj = false, anim = 'normal', hold = true }) {
  const errors = await login(page, 'Dice');
  await openBattle(page, { seed: 'reroll', anim: 'off', hold });
  await expect(page.locator('#app')).toBeVisible();
  await page.evaluate(({ id, energy, rolls, dj, anim }) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(s.phase === 'main' && a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    clearTimeout(UI.st.botTimer);
    const s = UI.st.g, me = s.players[0], opp = s.players[1];
    me.active = E.toPlay({ uid: 'me', id });
    me.active.energy = Array.from({ length: 4 }, (_, i) => ({ uid: 'en' + i, id: energy }));
    if (!dj) me.active.abilityOn = s.turn;
    me.bench = [];
    opp.active = E.toPlay({ uid: 'ming', id: 'ming-natural' }); opp.bench = []; opp.hand = [];
    let i = 0; E.die = () => rolls[i++ % rolls.length];
    UI.clearPopups(); UI.closeSheet(); UI.render();
    UI.animSetting(anim);
  }, { id, energy, rolls, dj, anim });
  return errors;
}
const attack = (page, index = 0) => page.evaluate((index) => window.UI.dispatch({ type: 'attack', index }), index);
const hp = (page) => page.evaluate(() => document.querySelector('#app [data-mos=ming] .hpline > span').textContent);
const words = (page) => page.locator('#fx .dwords span').allTextContents();

/* The count is big, and blue for you, red for them (Gandalf, 26 Dec): the same colour as the token, not a paler one. */
const count = (page) => page.evaluate(() => {
  const el = document.querySelector('#fx .fx-dice'), n = el.querySelector('.dwords .n'), d = document.createElement('i');
  const me = el.classList.contains('you'); d.style.color = me ? 'var(--ui-accent)' : 'var(--ui-them)'; el.appendChild(d);
  const out = { same: getComputedStyle(n).color === getComputedStyle(d).color, rgb: getComputedStyle(n).color.match(/[\d.]+/g).map(Number), px: parseFloat(getComputedStyle(n).fontSize) }; d.remove(); return out;
});

function suite(name) {
  test('Drop de Beat: three dice, the rule, the count, and the HP waits', async ({ page }) => {
    const errors = await setup(page, { rolls: [5, 2, 3] });
    const before = await hp(page);
    await attack(page);
    expect(await page.evaluate(() => [window.UI.fxNow.kind, window.UI.fxQueue[0].kind])).toEqual(['dice', 'attack']);
    await expect(page.locator('#fx .die3')).toHaveCount(3);
    await expect(page.locator('#fx .die3.hit')).toHaveCount(1);
    expect(await words(page)).toEqual(['4+ hits', '1 hit', '1 hit', '1 hit']);
    const c = await count(page);
    expect(c.same).toBe(true);
    expect(c.rgb[2]).toBeGreaterThan(c.rgb[0]);   // blue
    expect(c.px).toBeGreaterThanOrEqual(name === 'phone' ? 46 : 80);
    expect(await hp(page)).toBe(before);
    /* One by one (Gandalf's pick): a die starts only when the one before shows hit or miss. */
    const at = await page.locator('#fx .die3').evaluateAll((d) => d.map((e) => [+e.style.getPropertyValue('--at'), +e.style.getPropertyValue('--lit')]));
    [1, 2].forEach((i) => expect(at[i][0]).toBeGreaterThanOrEqual(at[i - 1][1]));
    /* Lying still: each die shows the last frame of its own number, and all of it is on the screen. */
    const r = await page.evaluate(() => {
      document.getAnimations().filter((a) => a.effect.target.closest('#fx')).forEach((a) => { a.pause(); a.currentTime = 2200; });
      return [...document.querySelectorAll('#fx .die3')].map((d) => {
        const b = d.getBoundingClientRect(), img = d.querySelector('.pic img:last-child'), m = new DOMMatrix(getComputedStyle(img).transform);
        return { l: b.left, r: b.right, src: img.getAttribute('src'), ok: img.complete && img.naturalWidth === 1600, last: [m.e / img.offsetWidth, m.f / img.offsetHeight].map((x) => x.toFixed(2)).join() };
      });
    });
    [5, 2, 3].forEach((v, i) => expect(r[i]).toMatchObject({ src: 'img/dice/die-' + v + '.webp', ok: true, last: '-0.80,-0.75' }));
    expect(Math.min(...r.map((x) => x.l))).toBeGreaterThan(0);
    expect(Math.max(...r.map((x) => x.r))).toBeLessThan(page.viewportSize().width);
    if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '.png' });
    /* A tap skips the dice; then the hit plays and the HP is the new one. */
    await page.evaluate(() => document.getElementById('fx').click());
    expect(await page.evaluate(() => window.UI.fxNow && window.UI.fxNow.kind)).not.toBe('dice');
    expect(await hp(page)).not.toBe(before);
    await expect(page.locator('#fx .fx-dice')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('DJ 80/20 rolls 1 die again: only that die is thrown', async ({ page }) => {
    const errors = await setup(page, { rolls: [5, 2, 3, 6], dj: true });
    await attack(page);
    await expect(page.locator('#fx .die3.go')).toHaveCount(3);
    await page.evaluate(() => { window.UI.fxSkip(); window.UI.clearPopups(); window.UI.closeSheet(); window.UI.dispatch({ type: 'reroll', die: 1 }); });
    await expect(page.locator('#fx .die3')).toHaveCount(3);
    await expect(page.locator('#fx .die3.go')).toHaveCount(1);
    expect(await words(page)).toEqual(['4+ hits', '2 hits']);
    expect(errors).toEqual([]);
  });

  test('played for real: the dice end by themselves, then the pop-up shows them small', async ({ page }) => {
    const errors = await setup(page, { rolls: [5, 2, 3], hold: false });
    await attack(page);
    await expect(page.locator('#fx .fx-dice')).toHaveCount(1);
    await expect(page.locator('#popup .die2')).toHaveCount(3, { timeout: 12000 });
    await expect(page.locator('#popup .die2.hit')).toHaveCount(1);
    await expect(page.locator('#popup .ptext')).toContainText('Drop de Beat dice: 5 · 2 · 3.');
    await expect(page.locator('#fx .fx-dice')).toHaveCount(0);
    if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-popup.png' });
    expect(errors).toEqual([]);
  });

  test('Full Combo: five dice still fit', async ({ page }) => {
    await setup(page, { id: 'chris-widestance', energy: 'energy-physical', rolls: [4, 5, 6, 4, 2] });
    const index = await page.evaluate(() => window.__bench.E.def('chris-widestance').attacks.findIndex((a) => a.name === 'Full Combo'));
    await attack(page, index);
    await expect(page.locator('#fx .die3')).toHaveCount(5);
    const w = await page.locator('#fx .dtable').evaluate((e) => { const b = e.getBoundingClientRect(); return [b.left, innerWidth - b.right]; });
    expect(Math.min(...w)).toBeGreaterThan(8);
    if (process.env.SHOT_DIR) { await page.evaluate(() => document.getAnimations().forEach((a) => { if (a.effect.target.closest('#fx')) { a.pause(); a.currentTime = 3050; } })); await page.screenshot({ path: process.env.SHOT_DIR + '/' + name + '-combo.png' }); }
  });

  test('Larry at the start of their turn: red dice, after THEIR TURN, and the HP waits', async ({ page }) => {
    await setup(page, { rolls: [5] });
    await page.evaluate(() => {
      const UI = window.UI, E = window.__bench.E, s = UI.st.g, m = s.players[1].active;
      m.damage = 50; E.putSub(s, 1, m, { uid: 'lz', id: 'larry-zegeltje' }); UI.render();
      UI.dispatch({ type: 'endTurn' });
    });
    const kinds = await page.evaluate(() => [window.UI.fxNow.kind].concat(window.UI.fxQueue.map((m) => m.kind)));
    expect(kinds.indexOf('turn')).toBeGreaterThanOrEqual(0);
    expect(kinds.indexOf('dice')).toBeGreaterThan(kinds.indexOf('turn'));
    expect(kinds.indexOf('heal')).toBeGreaterThan(kinds.indexOf('dice'));
    expect(await hp(page)).toBe('60');
    await page.evaluate(() => { while (window.UI.fxNow.kind !== 'dice') window.UI.fxSkip(); });
    await expect(page.locator('#fx .fx-dice.them')).toHaveCount(1);
    expect(await words(page)).toEqual(['3+: heals 30', 'Heals 50']);
    const c = await count(page);
    expect(c.same).toBe(true);
    expect(c.rgb[0]).toBeGreaterThan(c.rgb[2]);   // red
    expect(await hp(page)).toBe('60');
    await page.evaluate(() => window.UI.fxSkip());
    expect(await hp(page)).toBe('110');
  });

  test('Dice speed (Settings, Battle): Slow, Normal, Fast; Animations Fast halves it; a reload keeps it', async ({ page }) => {
    await setup(page, { rolls: [5, 2, 3] });
    const T = {};
    for (const v of ['slow', 'fast', 'normal']) {
      T[v] = await page.evaluate((v) => {
        const UI = window.UI, prev = UI.st.g; UI.diceSpeed(v); UI.dispatch({ type: 'attack', index: 0 });
        const t = parseFloat(getComputedStyle(document.querySelector('#fx .fx-dice')).animationDuration);
        UI.clearFx(); UI.st.held = null; UI.clearPopups(); UI.st.g = prev; UI.render(); return t;
      }, v);
    }
    expect(T.slow / T.normal).toBeCloseTo(1.5, 1);
    expect(T.fast / T.normal).toBeCloseTo(.6, 1);
    const half = await page.evaluate(() => { window.UI.animSetting('fast'); window.UI.dispatch({ type: 'attack', index: 0 }); return parseFloat(getComputedStyle(document.querySelector('#fx .fx-dice')).animationDuration); });
    expect(half / T.normal).toBeCloseTo(.5, 1);
    /* The menu row does it, and it is still there after a reload. */
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'set'; d.innerHTML = window.MosjesMeSettings.html('battle'); document.body.appendChild(d); window.MosjesMeSettings.tap(d.querySelector('[data-do=dicespeed][data-v=fast]'), () => {}); });
    await page.reload();
    expect(await page.evaluate(() => window.UI.diceSpeed())).toBe('fast');
  });

  test('Animations Off: no dice throw, the hit shows at once', async ({ page }) => {
    await setup(page, { rolls: [5, 2, 3], anim: 'off' });
    await attack(page);
    expect(await page.evaluate(() => [window.UI.fxNow, document.querySelectorAll('.fx-dice').length])).toEqual([null, 0]);
  });
}

test.describe('Phone 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  suite('phone');
});
test.describe('Desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 2 });
  suite('desktop');
});
