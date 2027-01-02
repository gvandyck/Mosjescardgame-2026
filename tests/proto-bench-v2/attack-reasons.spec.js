/* Gandalf, 24 Dec, about the "Why not" line: "just put a small text IN the attack button like 'requires 1 more energy'".
   Every button you can't use says why inside itself: in the Mosje pop-up, the phone's action panel and the desktop attacks panel. */
import { test, expect } from '@playwright/test';
const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR || '';

async function board(page, o) {
  await page.goto(URL);
  await page.evaluate((o) => {
    const b = window.__bench, E = b.E;
    b.start('attack-reasons', 'hot');
    const s = b.st.g, mk = (id, n) => ({ uid: 'x' + n, id });
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    const m = E.toPlay(mk(o.id, 1));
    m.energy = o.energy.map((id, i) => mk(id, 10 + i));
    if (o.ole) m.oleOn = 3;
    s.players[0].active = m; s.players[0].bench = (o.bench || []).map((id, i) => E.toPlay(mk(id, 30 + i)));
    s.players[1].active = E.toPlay(mk('gandoe-cloude-wizard', 6));
    s.place = null; s.places = [null, null];
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  }, o);
}
const small = (page, q) => page.locator(q).evaluateAll((els) => els.map((el) => { const t = el.querySelector('small'); return t ? t.textContent : ''; }));

for (const [name, width, height] of [['desktop', 1920, 1080], ['laptop', 1366, 768], ['phone', 390, 844]]) {
  test('each button says why it is off, inside the button: ' + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await board(page, { id: 'jeffrey-strongman', energy: ['energy-physical'] });
    const side = name === 'phone' ? '#app .sheet .act' : '#app .dattacks .btn';
    const want = await page.evaluate(() => { const E = window.__bench.E, m = window.UI.st.g.players[0].active;
      return E.attackInfo(window.UI.st.g, 0).map((x) => (x.ok ? '' : 'Needs ' + (x.atk.cost.length - m.energy.length) + ' more Energy')); });
    expect(want.join('')).toContain('more Energy');
    want.push('Nobody on de Bank');
    /* On the desktop panel a button that works shows its damage maths there. */
    const got = await small(page, side);
    want.forEach((w, i) => { if (w) expect(got[i]).toBe(w); });
    await expect(page.locator('#app .sheet .hint')).toHaveCount(0);
    await page.locator(side).last().scrollIntoViewIfNeeded();
    if (SHOTS) await page.screenshot({ path: SHOTS + '/reasons-board-' + name + '.png' });
    await page.locator('#app [data-mos=x1]').click();
    await expect(page.locator('#layer .panel.md')).toBeVisible();
    expect(await small(page, '#layer .md-btns .btn:not([data-do=close])')).toEqual(want);
    await expect(page.locator('#layer .panel.md')).not.toContainText('Why not');
    const off = await page.locator('#layer .md-btns .btn:disabled').evaluateAll((els) => els.map((el) => { const t = el.querySelector('small'), r = t.getBoundingClientRect(), b = el.getBoundingClientRect();
      return [parseFloat(getComputedStyle(t).fontSize) >= 12, r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom]; }));
    for (const x of off) expect(x).toEqual([true, true]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/reasons-popup-' + name + '.png' });
  });
}

test('other reasons too: a missing type, a blocked attack, an ability', async ({ page }) => {
  await board(page, { id: 'jeffrey-strongman', energy: ['energy-digital', 'energy-digital', 'energy-digital', 'energy-digital'] });
  const typed = await page.evaluate(() => window.UI.energyShort(window.UI.st.g.players[0].active.energy, ['P', '*']));
  expect(typed).toBe('Needs 1 Physical Energy');
  expect(await page.evaluate(() => window.UI.energyShort([], ['P', '*', '*']))).toBe('Needs 3 more Energy');
  await board(page, { id: 'tuk-healing-spirit', energy: [], ole: true, bench: ['jeffrey-strongman'] });
  await page.locator('#app [data-mos=x1]').click();
  const list = await small(page, '#layer .md-btns .btn:disabled');
  expect(list[0]).toBe('¡Olé!: can’t attack this turn');
  expect(list).toContain('None of your Mosjes has damage');
});
