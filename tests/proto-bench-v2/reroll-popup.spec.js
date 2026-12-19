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

  // Gandalf 19 Dec: "keep it SIMPLE": the effect's name, what you rolled, the card text, Roll again / Cancel. Nothing else.
  test('Drop de Beat: name, dice, card text, Roll again / Cancel', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await setup(page, [5, 2, 1], "UI.dispatch({ type: 'attack', index: 0 });");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await expect(sheet.locator('h2')).toHaveText('Drop de Beat');
    await expect(sheet.locator('.die')).toHaveCount(3);
    await expect(sheet.locator('.die.hit')).toHaveCount(1);
    await expect(sheet.locator('.rr-src')).toHaveText('Roll 3 dice. If 2 or more are 4+: 90 damage. Otherwise 10.');
    await expect(sheet.locator('p')).toHaveCount(2);   // the card text + "Pick 1 die to roll again", nothing else
    // Gandalf 19 Dec: "make more obvious how many die you re-roll/which ones": 1 die, named on the button, marked ↻.
    await expect(sheet.locator('.rr-ask')).toHaveText('Pick 1 die to roll again');
    await expect(sheet.locator('.die[aria-pressed=true]')).toHaveCount(1);
    await expect(sheet.locator('.die[aria-pressed=true]')).toHaveText('2');   // the useful miss is picked
    await expect(sheet.locator('button.btn')).toHaveText(['Cancel', 'Roll the 2 again']);
    // Your own attacks panel: not "Not your turn" while the pop-up is open on your turn.
    await expect(page.locator('.dattacks')).not.toContainText('Not your turn');
    await expect(page.locator('.dattacks')).toContainText('Finish the pop-up first');
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await sheet.locator('.die').nth(2).click();
    await expect(sheet.locator('.die[aria-pressed=true]')).toHaveText('1');
    await expect(sheet.getByRole('button', { name: 'Roll the 1 again' })).toBeVisible();
    await sheet.locator('.die').nth(1).click();
    await sheet.getByRole('button', { name: 'Roll the 2 again' }).click();   // the 2 becomes a 5 → 90
    await expect(page.getByText('DJ 80/20 rolls the 2 again: 5.')).toBeVisible();
    expect(await page.evaluate(() => window.UI.st.g.log.map((l) => l.text).join('\n'))).toMatch(/rolls the 2 again: 5[\s\S]*Drop de Beat \(2× 4\+\) 90/);
    expect(errors).toEqual([]);
  });

  test('Cancel closes it and keeps the dice', async ({ page }) => {
    await setup(page, [4, 2, 1], "UI.dispatch({ type: 'attack', index: 0 });");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await sheet.getByRole('button', { name: 'Cancel' }).click();
    await expect(sheet).toHaveCount(0);
    expect(await page.evaluate(() => window.UI.st.g.log.map((l) => l.text).join('\n'))).toMatch(/Drop de Beat \(1× 4\+\) 10/);
  });

  /* Gandalf's screenshot (19 Dec): "You rolled 5 (a hit is 5+)" with 1 die was a Kan het?! with DJ 80/20 in play (legit). */
  test('Kan het?! with DJ in play: 1 die, its name and text', async ({ page }) => {
    await setup(page, [5], "s.players[0].active.damage = 60; s.players[0].hand.push({ uid: 'kh', id: 'kan-het' });" +
      "UI.dispatch({ type: 'play', uid: 'kh', pay: [], target: 'dj' });");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await expect(sheet.locator('h2')).toHaveText('Kan het?!');
    await expect(sheet.locator('.die')).toHaveCount(1);
    await expect(sheet.locator('.rr-src')).toContainText('5–6: remove 120 damage from it.');
    await expect(sheet.locator('.die[aria-pressed]')).toHaveCount(0);   // one die: nothing to pick
    await expect(sheet.locator('.rr-ask')).toHaveCount(0);
    await expect(sheet.getByRole('button', { name: 'Roll the 5 again' })).toBeEnabled();
  });

  test('Larry: its name and text', async ({ page }) => {
    await setup(page, [4], "s.flow = { kind: 'tick', stage: 'rolled', p: 0, todo: [], a: {}, cur: { mos: 'dj', uid: 'lz' } };" +
      "const c = { uid: 'lz', id: 'larry-zegeltje' }; E.putSub(s, 0, s.players[0].active, c); s.flow.card = c;" +
      "E.rollDice(s, 1, 3, 'Larry'); UI.render(); UI.tick && UI.tick();");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await expect(sheet.locator('h2')).toHaveText('Larry');
    await expect(sheet.locator('.rr-src')).toContainText('3–4: remove 30 damage from it.');
  });

});

test.describe('reroll pop-up on a phone', () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 });
  test('fits the screen, nothing cut off', async ({ page }) => {
    await setup(page, [5, 2, 1], "UI.dispatch({ type: 'attack', index: 0 });");
    const sheet = page.locator('[role=dialog]:has(.dice)');
    await expect(sheet.locator('h2')).toHaveText('Drop de Beat');
    const box = await sheet.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(412);
    const cut = await sheet.evaluate((el) => [...el.querySelectorAll('*')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible').length);
    expect(cut).toBe(0);
    if (process.env.SHOT_PHONE) await page.screenshot({ path: process.env.SHOT_PHONE });
  });
});
