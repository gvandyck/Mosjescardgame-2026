// Bench v2 reroll pop-up (Gandalf, 19 Dec 2026): "make it possible to see what effect does what so the choice to reroll
// or not is easier to make. now i have to remember or guess". The pop-up (DJ 80/20, Draaitafels, Lucky Cóin) shows what the
// dice are for, what they give now, and what rerolling each die could change.
// Run: BENCH_PORT=5691 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'reroll-popup\.spec'   (SHOT=... / SHOT_PHONE=...)
import { test, expect } from '@playwright/test';

/* A bot game up to your own main turn, then your board as asked. Dice forced with `rolls`. */
async function setup(page, rolls, build) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(([rolls, build]) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('reroll', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(s.phase === 'main' && a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, me = s.players[0], opp = s.players[1];
    const en = (n, id) => Array.from({ length: n }, (_, i) => ({ uid: 'en' + id + i, id }));
    me.active = E.toPlay({ uid: 'dj', id: 'dj-8020' }); me.active.energy = en(3, 'energy-creative');
    me.bench = [];
    opp.active = E.toPlay({ uid: 'ming', id: 'ming-natural' }); opp.bench = [];
    let i = 0; E.die = () => rolls[i++ % rolls.length];
    UI.clearPopups(); UI.closeSheet(); UI.render();
    new Function('UI', 'E', 's', build)(UI, E, s);
    UI.clearPopups(); UI.render(); if (UI.tick) UI.tick();
  }, [rolls, build]);
}

test.describe('reroll pop-up', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test('Drop de Beat: the attack text, what you get now, and what each reroll changes', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await setup(page, [5, 2, 1], "UI.dispatch({ type: 'attack', index: 0 });");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Drop de Beat');
    await expect(sheet).toContainText('Roll 3 dice. If 2 or more are 4+: 90 damage. Otherwise 10.');
    await expect(sheet).toContainText('Now: 1 hit → 10 damage');
    await expect(sheet.locator('.rr-die')).toHaveCount(3);
    await expect(sheet.locator('.rr-die').nth(0)).toContainText('a miss here changes nothing');
    await expect(sheet.locator('.rr-die').nth(1)).toContainText('a hit makes it 90 damage');
    await expect(sheet.locator('.die.hit')).toHaveCount(1);
    await expect(sheet.getByRole('button', { name: 'Keep them' })).toBeVisible();
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await sheet.locator('.die').nth(1).click();   // tapping a die rerolls it: the 2 becomes a 5 → 90
    expect(await page.evaluate(() => window.UI.st.g.log.map((l) => l.text).join('\n'))).toMatch(/rolls the 2 again: 5[\s\S]*Drop de Beat \(2× 4\+\) 90/);
    expect(errors).toEqual([]);
  });

  test('Larry: the result rows, with the current one marked', async ({ page }) => {
    await setup(page, [4], "s.flow = { kind: 'tick', stage: 'rolled', p: 0, todo: [], a: {}, cur: { mos: 'dj', uid: 'lz' } };" +
      "const c = { uid: 'lz', id: 'larry-zegeltje' }; E.putSub(s, 0, s.players[0].active, c); s.flow.card = c;" +
      "E.rollDice(s, 1, 3, 'Larry'); UI.render(); UI.tick && UI.tick();");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('Larry');
    await expect(sheet.locator('.rr-row')).toHaveCount(3);
    await expect(sheet.locator('.rr-row.now')).toContainText('3–4');
    await expect(sheet).toContainText('Now: 4 → remove 30 damage from it');
  });
});

test.describe('reroll pop-up on a phone', () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 });
  test('fits the screen, nothing cut off', async ({ page }) => {
    await setup(page, [5, 2, 1], "UI.dispatch({ type: 'attack', index: 0 });");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await expect(sheet).toContainText('Now: 1 hit → 10 damage');
    const box = await sheet.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(412);
    const cut = await sheet.evaluate((el) => [...el.querySelectorAll('*')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible').length);
    expect(cut).toBe(0);
    if (process.env.SHOT_PHONE) await page.screenshot({ path: process.env.SHOT_PHONE });
  });
});
