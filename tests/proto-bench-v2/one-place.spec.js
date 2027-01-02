// Bench v2: one Place in play at a time. "you may replace your OWN place cards. not an enermys." (Gandalf, 2 Jan 2027)
// Over theirs a Place can't be played and its pop-up says why; over your own the button names the one it replaces. SHOT_DIR=<folder> saves screenshots.
import { test, expect } from '@playwright/test';
const SHOTS = process.env.SHOT_DIR || '';

async function board(page, owner, mine = 'jeffrey-strongman') {
  await page.goto('/prototypes/bench-v2/index.html?local');
  await page.evaluate(([owner, mine]) => {
    const b = window.__bench, E = b.E;
    b.start('one-place', 'hot');
    const s = b.st.g;
    Object.assign(s, { queue: [], phase: 'main', turn: 3, current: 0, place: owner === null ? null : { uid: 'pl', id: 'arcade', owner } });
    s.players[0].active = E.toPlay({ uid: 'm1', id: mine }); s.players[0].bench = [];
    s.players[1].active = E.toPlay({ uid: 'm2', id: 'cless-grinder' });
    s.players[0].hand = [{ uid: 'h1', id: 'gym' }];
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
    window.UI.inspectHand('h1');
  }, [owner, mine]);
}
const inPlay = (page) => page.evaluate(() => window.UI.st.g.place.id);

for (const [name, width, height] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test(name + ': no Place over their Place', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await board(page, 1);
    const why = page.locator('#layer .why');
    await expect(why).toHaveText('Arcade is your opponent’s. You can only replace your own Place');
    await expect(page.locator('#layer [data-do=play]')).toHaveCount(0);
    const box = await why.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    if (SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/' + name + '.png' }); }
    await page.evaluate(() => { window.UI.closeSheet(); window.UI.flow.playHand('h1'); });
    expect(await inPlay(page)).toBe('arcade');
  });
  for (const [who, whose, owner, mine] of [['anyone', 'your own', 0, 'jeffrey-strongman'], ['Ming, The Natural', 'their', 1, 'ming-natural'], ['Ming, The Natural', 'your own', 0, 'ming-natural']]) {
    test(name + ': ' + who + ' plays one over ' + whose + ' Place, and the button names the one it replaces', async ({ page }) => {
      await page.setViewportSize({ width, height });
      await board(page, owner, mine);
      const btn = page.locator('#layer [data-do=play]');
      await expect(btn).toHaveText('Replace Arcade');
      if (SHOTS && who === 'anyone') { await page.waitForTimeout(700); await page.screenshot({ path: SHOTS + '/own-' + name + '.png' }); }
      await btn.click();
      await expect.poll(() => inPlay(page)).toBe('gym');
      expect(await page.evaluate((o) => window.UI.st.g.players[o].discard.map((c) => c.id), owner)).toContain('arcade');
    });
  }
  test(name + ': with no Place in play it can be played', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await board(page, null);
    await page.locator('#layer [data-do=play]').click();
    await expect.poll(() => inPlay(page)).toBe('gym');
  });
}
