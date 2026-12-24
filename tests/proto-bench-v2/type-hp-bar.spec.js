// Bench v2 battle: the type line under a Mosje's name is also its HP bar (Gandalf, 24 Dec 2026). It keeps the type colour
// and only gets shorter; on a Knock Out it runs empty and then the card breaks; a heal makes it grow back.
import { test, expect } from '@playwright/test';
import { login, URL } from './fx-helpers.js';

const SHOTS = process.env.SHOT_DIR;

/* Damaged Mosjes of each type, on both sides and on both Banks. Animations on, every moment frozen. */
async function board(page) {
  await login(page, 'Type bar');   // the board is only shown to a player
  await page.goto(URL);
  await page.evaluate(() => {
    const b = window.__bench, E = b.E;
    b.anim('normal'); b.fxHold(true);
    b.start('type-hp-bar', 'hot');
    const s = b.st.g;
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    const mos = (id, uid, left) => { const m = E.toPlay({ uid, id }); m.damage = Math.round(E.maxHp(m) * (1 - left) / 10) * 10; return m; };
    s.players[0].active = mos('alyssa-bulldozer', 'a0', .5);
    s.players[0].bench = [mos('dj-8020', 'b0', 1), mos('youri-speedrunner', 'b1', .6), mos('jeffrey-strongman', 'b2', .2)];
    s.players[1].active = mos('fps-coert', 'a1', .3);
    s.players[1].bench = [mos('dj-8020', 'c0', .7), mos('cless-teacher', 'c1', .1)];
    window.UI.closeSheet(); window.UI.clearFx(); window.UI.clearPopups(); b.st.viewer = 0; window.UI.render();
  });
  await expect(page.locator('#app .tile[data-mos=a0]')).toBeVisible();
}

/* Change the state through UI.dispatch, as an attack or a card would: dmg = { uid: new damage }. */
const act = (page, dmg) => page.evaluate((dmg) => {
  const UI = window.UI, E = window.__bench.E, apply = E.apply;
  E.apply = (prev) => {
    const s = JSON.parse(JSON.stringify(prev));
    Object.keys(dmg).forEach((u) => { E.findMos(s, u).mos.damage = dmg[u]; });
    E.checkKOs(s);
    return s;
  };
  try { UI.dispatch({ type: 'attack' }); } finally { E.apply = apply; }
}, dmg);

/* Jump every running animation in the bar to its start or end, and measure how full it looks. */
const fill = (page, sel, at) => page.evaluate(({ sel, at }) => {
  const bar = document.querySelector(sel + ' .hpbar'), span = bar.firstElementChild;
  span.getAnimations().forEach((a) => { a.pause(); a.currentTime = at === 'start' ? 0 : a.effect.getComputedTiming().endTime; });
  /* Measured along the bar itself (its width times the drain's scale), not as a box on the screen: cards on the board lie
     a little crooked since 24 Dec, and the screen box of a crooked, empty bar is not 0 wide. */
  const px = (el) => parseFloat(getComputedStyle(el).width);
  return px(span) * new DOMMatrix(getComputedStyle(span).transform).a / px(bar);
}, { sel, at });

for (const [name, use] of [
  ['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: SHOTS ? 2 : 1 }],
  ['phone', {}]
]) {
  test.describe(name, () => {
    test.use(use);

    test('every tile has one bar, in the type colour, as wide as the HP left', async ({ page }) => {
      await board(page);
      const tiles = await page.evaluate(() => {
        const E = window.__bench.E, probe = document.createElement('i');
        document.body.append(probe);
        return Array.from(document.querySelectorAll('#app .tile[data-mos]')).map((t) => {
          const m = E.findMos(window.UI.st.g, t.dataset.mos).mos, bar = t.querySelector('.hpbar'), nm = t.querySelector('.tname');
          probe.style.background = 'var(--t-' + E.def(m).type.toLowerCase() + ')';
          return bar && {
            left: E.hpLeft(m) / E.maxHp(m), fill: bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width,
            wide: bar.getBoundingClientRect().width / t.getBoundingClientRect().width,
            color: getComputedStyle(bar.firstElementChild).backgroundColor, type: getComputedStyle(probe).backgroundColor,
            oldLine: getComputedStyle(nm, '::after').content, underName: bar.previousElementSibling === nm
          };
        });
      });
      expect(tiles.length).toBe(7);
      for (const t of tiles) {
        expect(t).toBeTruthy();
        expect(Math.abs(t.fill - t.left)).toBeLessThan(.02);
        expect(t.wide).toBeGreaterThan(.8);
        expect(t.color).toBe(t.type);
        expect(t.oldLine).toBe('none');
        expect(t.underName).toBe(true);
      }
      if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); }
    });

    test('a hit makes the bar shorter, a heal makes it grow back', async ({ page }) => {
      await board(page);
      const max = await page.evaluate(() => window.__bench.E.maxHp(window.__bench.E.findMos(window.UI.st.g, 'b0').mos));
      await act(page, { b0: max / 2 });
      expect(await fill(page, '#app [data-mos=b0]', 'start')).toBeCloseTo(1, 1);
      expect(await fill(page, '#app [data-mos=b0]', 'end')).toBeCloseTo(.5, 1);
      await page.evaluate(() => window.UI.clearFx());
      await act(page, { b0: 0 });
      expect(await page.evaluate(() => window.UI.fxBusy())).toBe(false);   // a heal never holds up the battle
      expect(await fill(page, '#app [data-mos=b0]', 'start')).toBeCloseTo(.5, 1);
      expect(await fill(page, '#app [data-mos=b0]', 'end')).toBeCloseTo(1, 1);
    });

    test('a Knock Out: the bar runs empty first, then the card breaks', async ({ page }) => {
      await board(page);
      const left = await page.evaluate(() => window.UI.hpPct(window.UI.st.g.players[1].active) / 100);
      await act(page, { a1: 999, c0: 999 });
      expect(await page.evaluate(() => window.UI.fxNow.kind)).toBe('attack');
      await expect(page.locator('#fx .fx-stand .tile')).toHaveCount(2);   // both still stand
      await expect(page.locator('#fx .fx-shard')).toHaveCount(0);
      expect(await fill(page, '#fx .fx-stand', 'start')).toBeCloseTo(left, 1);
      expect(await fill(page, '#fx .fx-stand', 'end')).toBe(0);
      if (SHOTS) {
        await page.waitForTimeout(1200);
        await page.evaluate(() => document.querySelectorAll('#fx .hpbar > span').forEach((e) => e.getAnimations().forEach((a) => { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime * .85; })));
        await page.screenshot({ path: SHOTS + '/' + name + '-ko.png' });
      }
      await page.evaluate(() => window.UI.fxSkip());
      expect(await page.evaluate(() => window.UI.fxNow.kind)).toBe('ko');
      await expect(page.locator('#fx .fx-shard')).toHaveCount(3);
      expect(await fill(page, '#fx .fx-shard', 'end')).toBe(0);
      await expect(page.locator('#fx .fx-stand')).toHaveCount(1);         // the second one waits for its turn, bar empty
      expect(await fill(page, '#fx .fx-stand', 'end')).toBe(0);
      if (SHOTS) {
        await page.evaluate(() => document.querySelectorAll('#fx *').forEach((e) => e.getAnimations().forEach((a) => { a.pause(); a.currentTime = 420; })));
        await page.screenshot({ path: SHOTS + '/' + name + '-break.png' });
      }
      await page.evaluate(() => { while (window.UI.fxBusy()) window.UI.fxSkip(); });
      await expect(page.locator('#fx > *')).toHaveCount(0);
    });

    test('Animations Off: the bar is right at once and nothing breaks', async ({ page }) => {
      await board(page);
      await page.evaluate(() => window.__bench.anim('off'));
      await act(page, { a1: 999, b0: 40 });
      await expect(page.locator('#fx > *')).toHaveCount(0);
      const want = await page.evaluate(() => { const E = window.__bench.E, m = E.findMos(window.UI.st.g, 'b0').mos; return E.hpLeft(m) / E.maxHp(m); });
      expect(await fill(page, '#app [data-mos=b0]', 'end')).toBeCloseTo(want, 1);
    });
  });
}
