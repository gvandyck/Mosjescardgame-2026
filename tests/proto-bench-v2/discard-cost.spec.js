// Bench v2: cards that cost a card from your hand (Gandalf, 2 Jan 2027), in the real game screen on desktop and phone:
// Dikke Jonko (1 Energy and 1 card) and Bodyguard (1 card). Cancel leaves everything as it was.
// Run: BENCH_PORT=5694 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs discard-cost   (SHOT_DIR=... for pictures)
import { test, expect } from '@playwright/test';

const SHOT = process.env.SHOT_DIR;
async function setUp(page, hand) {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate((hand) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    UI.animSetting('off');
    window.__bench.start('discard-cost', 'bot');
    for (let i = 0; i < 400; i++) {
      const s = UI.st.g;
      if (s.turn >= 3 && s.current === 0 && s.phase === 'main' && !s.queue.length && !s.flow) break;
      UI.closeSheet();
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (s.phase === 'main' && a.type === 'attack') { UI.dispatch({ type: 'endTurn' }); continue; }
      if (!UI.dispatch(a)) UI.dispatch({ type: 'endTurn' });
    }
    const s = UI.st.g, p0 = s.players[0], opp = s.players[1];
    const mosje = (uid, id, en, damage) => Object.assign(E.toPlay({ uid, id }), { damage, energy: en.map((e, i) => ({ uid: uid + 'e' + i, id: e })) });
    s.place = null; s.places = [null, null];
    p0.hand = hand.map((id) => ({ uid: 'h-' + id, id }));
    p0.deck = ['energy-creative', 'affoe', 'energy-creative'].map((id, i) => ({ uid: 'd' + i, id }));
    p0.discard = [];
    p0.active = mosje('ming', 'ming-natural', ['energy-creative'], 60);
    p0.bench = [mosje('jef', 'jeffrey-strongman', [], 0)];
    opp.active = mosje('oa', 'jeffrey-strongman', ['energy-physical', 'energy-physical', 'energy-physical'], 0);
    opp.bench = []; opp.hand = [];
    UI.clearPopups(); UI.closeSheet(); UI.render(); UI.tick();
  }, hand);
  await skipPopups(page);
}
async function skipPopups(page) {
  for (let i = 0; i < 40; i++) {
    const pop = page.locator('#popup .popup');
    if (!(await pop.count())) return;
    await pop.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(30);
  }
}
const me = (page) => page.evaluate(() => {
  const p = window.__bench.st.g.players[0];
  return { active: p.active.id, damage: p.active.damage, energy: p.active.energy.length, hand: p.hand.map((c) => c.id), discard: p.discard.map((c) => c.id) };
});
const pick = (page, id) => page.locator('#layer .pickbtn[data-uid="h-' + id + '"]');

for (const [name, view] of [['desktop', { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false }], ['phone', { viewport: { width: 390, height: 844 } }]]) {
  test.describe(name, () => {
    test.use(view);
    const shot = async (page, n) => { if (SHOT) { await page.waitForTimeout(600); await page.screenshot({ path: SHOT + '/' + name + '-' + n + '.png' }); } };

    test('Dikke Jonko: pick the card that goes, Cancel first, then really', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await setUp(page, ['dikke-jonko', 'gym', 'protein-shake', 'roast-boekje', 'keyboard', 'boxing-gloves', 'mouse', 'kan-het']);
      const before = await me(page);
      const toPick = async () => {
        await page.locator('#app .handbtn[data-uid="h-dikke-jonko"]').evaluate((el) => el.click());   // the cards overlap in a full hand
        await expect(page.locator('#layer')).toContainText('Discard 1 card from your hand to play this.');
        await expect(page.locator('#layer [data-do=play]')).toHaveText('Play · pay 1 Energy + 1 card');
        await shot(page, 'jonko-1-card');
        await page.locator('#layer [data-do=play]').click();
        await page.locator('#app .tile.target[data-mos="ming"]').click();
        await expect(page.locator('#layer')).toContainText('Dikke Jonko: discard 1 card');
        await expect(page.locator('#layer .pickbtn')).toHaveCount(7);   // every other card, not Dikke Jonko
      };
      await toPick();
      await shot(page, 'jonko-2-pick');
      await page.locator('#layer').getByRole('button', { name: 'Cancel' }).click();
      expect(await me(page)).toEqual(before);
      await toPick();
      await pick(page, 'gym').click();
      await skipPopups(page);
      const after = await me(page);
      expect(after).toMatchObject({ damage: 0, energy: 0 });
      expect(after.hand).not.toContain('gym');
      expect(after.discard).toEqual(expect.arrayContaining(['gym', 'energy-creative']));
      await expect(page.locator('#layer')).toContainText('Pick an Affoe from your deck');
      expect(errors).toEqual([]);
    });

    test('Bodyguard: Cancel brings the question back, then a card from your hand lets Jeffrey take the attack', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await setUp(page, ['bodyguard', 'gym', 'keyboard']);
      await page.evaluate(() => {   // their turn: Jeffrey attacks
        const UI = window.UI, s = UI.st.g;
        s.current = 1; s.turn = 4; UI.render();
        UI.dispatch({ type: 'attack', index: 1 });
      });
      await skipPopups(page);
      const use = page.locator('#layer .pickbtn[data-id=bodyguard]');
      await expect(use).toContainText('Play · discard 1');
      await shot(page, 'bodyguard-1-respond');
      await use.click();
      await expect(page.locator('#layer')).toContainText('Bodyguard: discard 1 card');
      await shot(page, 'bodyguard-2-pick');
      await page.locator('#layer').getByRole('button', { name: 'Cancel' }).click();
      await expect(use).toBeVisible();
      await use.click();
      await pick(page, 'keyboard').click();
      await skipPopups(page);
      await expect.poll(async () => (await me(page)).active).toBe('jeffrey-strongman');
      const after = await me(page);
      expect(after.hand).toContain('gym');
      expect(after.discard).toEqual(expect.arrayContaining(['keyboard', 'bodyguard']));
      expect(errors).toEqual([]);
    });
  });
}
