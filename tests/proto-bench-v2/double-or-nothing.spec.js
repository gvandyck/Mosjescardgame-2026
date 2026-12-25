// Bench v2 (Gandalf, 25 Dec 2026): Dubbel of Niks asks "Take 30 / Roll for 60" in a pop-up, then "Take 60 / Roll for 120".
// Shady Dice: a rolled 3 counts, and the pop-up card says why.
// Run: BENCH_PORT=5692 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs 'double-or-nothing\.spec'   (SHOTS=<dir>)
import { test, expect } from '@playwright/test';

async function setup(page, rolls, bot) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(([rolls, bot]) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('double', 'bot');
    const seat = bot ? 1 : 0;
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === seat && s.phase === 'main' && !s.queue.length && !s.flow) break;
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(s.phase === 'main' && a.type === 'attack' ? { type: 'endTurn' } : a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, me = s.players[seat], opp = s.players[1 - seat];
    me.active = E.toPlay({ uid: 'jef', id: 'jeffrey-silent-gambler' });
    me.active.energy = ['a', 'b'].map((x) => ({ uid: 'en' + x, id: 'energy-creative' }));
    me.bench = [E.toPlay({ uid: 'cless', id: 'cless-teacher' })]; me.hand = [];
    opp.active = E.toPlay({ uid: 'ron', id: 'ronald-dr-phill-osoof' }); opp.bench = [E.toPlay({ uid: 'tuk', id: 'tuk-healing-spirit' })]; opp.hand = [];
    let i = 0; E.die = () => rolls[i++ % rolls.length];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, [rolls, !!bot]);
}
const damage = (page) => page.evaluate(() => { const f = window.__bench.E.findMos(window.UI.st.g, 'ron'); return f ? f.mos.damage : 'KO'; });
const next = async (page) => { await page.locator('#popup .popup').click(); };

function flow(name) {
  const shot = async (page, what) => { if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '-' + what + '.png' }); };
  const attack = (page) => page.locator('#app [data-do=attack][data-i="1"]').click();

  test('take 30, or roll a 3 (Shady Dice) for 60, then a miss is 0', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await setup(page, [3, 2]);
    await expect(page.locator('#app [data-do=attack][data-i="1"]')).toContainText('30–120');
    await attack(page);
    await next(page);
    const sheet = page.locator('[role=dialog].rr-sheet, .rr-sheet').first();
    await expect(sheet.locator('h2')).toHaveText('Dubbel of Niks');
    await expect(sheet.locator('.dn-now')).toHaveText('30damage');
    await expect(sheet.locator('button.btn')).toHaveText(['Take 30', 'Roll for 60']);
    const box = await sheet.boundingBox(), vw = page.viewportSize().width;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(vw);
    await shot(page, 'ask');
    await sheet.locator('[data-do=roll]').click();
    await expect(page.locator('#popup')).toContainText('Dubbel of Niks die: 3. Shady Dice: a 3 counts as a 4.');
    await shot(page, 'shady');
    await next(page);
    await expect(sheet.locator('button.btn')).toHaveText([/^Take 60/, /^Roll for 120/]);
    await shot(page, 'again');
    expect(await damage(page)).toBe(0);
    await sheet.locator('[data-do=roll]').click();
    await expect(page.locator('#popup')).toContainText('(a miss)');
    await shot(page, 'miss');
    expect(await damage(page)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('stopping at 60 does 60', async ({ page }) => {
    await setup(page, [6]);
    await attack(page);
    await next(page);
    await page.locator('.rr-sheet [data-do=roll]').click();
    await next(page);
    await page.locator('.rr-sheet [data-do=stop]').click();
    await expect(page.locator('#popup')).toContainText('60 damage');
    expect(await damage(page)).toBe(60);
  });

}

test.describe('desktop', () => { test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }); flow('desktop'); });
test.describe('phone', () => {
  flow('phone');
  test('the bot answers it by itself', async ({ page }) => {
    await setup(page, [6], true);
    for (let i = 0; i < 40 && (await page.evaluate(() => window.UI.st.g.current)) === 1; i++) {
      const pop = page.locator('#popup .popup');
      if (await pop.count()) await pop.click(); else await page.waitForTimeout(250);
    }
    expect(await page.evaluate(() => window.UI.st.g.log.map((l) => l.text).join('\n'))).toMatch(/Dubbel of Niks.* damage to Ronald/);
  });
});
