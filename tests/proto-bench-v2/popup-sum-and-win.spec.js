// Bench v2: the text box of the battle pop-ups (Gandalf, 24 Dec).
// 1. "color the + or - also so it stands out what is being calculated": plus = the attacker's colour, minus = the other side's, = and damage gold (blue is you, red is them).
// 2. "another bug pop-up": "Gandalf wins!" has no card, and its box was a narrow strip with the text outside it.
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
const BLUE = 'rgb(120, 165, 255)', RED = 'rgb(255, 70, 90)', GOLD = 'rgb(255, 211, 110)';

async function show(page, pop) {
  await page.goto(URL);
  await page.evaluate((pop) => {
    const UI = window.UI;
    window.__bench.start('popup-sum', 'bot');
    clearTimeout(UI.st.botTimer); UI.st.paused = true;
    UI.clearPopups(); UI.closeSheet(); UI.render();
    UI.popQueue.push(pop); UI.showPopups();
  }, pop);
  await expect(page.locator('#popup .ptext')).toBeVisible();
}
const bits = (page) => page.locator('#popup .mb').evaluateAll((els) => els.map((el) => [el.textContent, getComputedStyle(el).color]));
const inside = (page) => page.evaluate(() => {
  const box = document.querySelector('#popup .ptext').getBoundingClientRect();
  return { width: box.width, right: box.right <= innerWidth, out: Array.from(document.querySelectorAll('#popup .ptext *')).filter((el) => { const r = el.getBoundingClientRect(); return r.right > box.right + 1 || r.left < box.left - 1; }).length };
});

for (const [name, width, height] of [['desktop', 1920, 1080], ['laptop', 1366, 768], ['phone', 390, 844]]) {
  test('a win: the box is as wide as its text: ' + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await show(page, { id: null, lines: ['Gandalf wins! Gandalf Knocked Out 3 Mosjes.'], who: 0, win: true });
    const r = await inside(page);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/win-' + name + '.png' });
    expect(r.out).toBe(0);
    expect(r.right).toBe(true);
    expect(r.width).toBeGreaterThan(200);
    await show(page, { id: null, lines: ['Bot wins! Bot Knocked Out 3 Mosjes.'], who: 1, win: true });   // and when they win
    const bot = await inside(page);
    expect([bot.out, bot.right, bot.width > 200]).toEqual([0, true, true]);
  });

  test('the damage sum is in colour: ' + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const lines = ['Gandoe attacks with Gekke highkick!', 'Gekke highkick 90 + Boxing Gloves 60 − Iron Tuk 10 = 140 damage to Ronald.', 'Gekke highkick: Gandoe discards Creative Energy.'];
    await show(page, { id: 'gandoe-destroyer', lines, who: 0 });
    expect(await bits(page)).toEqual([['+ Boxing Gloves 60', BLUE], ['− Iron Tuk 10', RED], ['= 140 damage', GOLD]]);
    await expect(page.locator('#popup .ptext > span').first()).toHaveText(lines[1]);
    expect((await inside(page)).out).toBe(0);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/sum-' + name + '.png' });
    await show(page, { id: 'gandoe-destroyer', lines, who: 1 });
    expect((await bits(page)).map((x) => x[1])).toEqual([RED, BLUE, GOLD]);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/sum-them-' + name + '.png' });
  });
}

test('every kind of sum, and a line that is not one', async ({ page }) => {
  await page.goto(URL);
  const of = (t) => page.evaluate((t) => window.UI.mathBits(t, 'you'), t);
  expect(await of('Jab 20 = 20 damage to Ronald.')).toBe('Jab 20 <i class="mb hit"><i class="mb-s">=</i> 20 damage</i> to Ronald.');
  expect(await of('Dobbel 20× + weak 20 = 20–120')).toBe('Dobbel 20× <i class="mb you"><i class="mb-s">+</i> weak 20</i> <i class="mb hit"><i class="mb-s">=</i> 20–120</i>');
  expect(await of('Gandoe <b>attacks</b> with Jab!')).toBe('Gandoe &lt;b&gt;attacks&lt;/b&gt; with Jab!');
  expect(await of('Attacks do +30 this turn.')).toBe('Attacks do +30 this turn.');
});

test('a Snelle against an attack: the sum keeps the attacker’s colours', async ({ page }) => {
  await page.goto(URL);
  const by = await page.evaluate(() => {
    const UI = window.UI;
    window.__bench.start('popup-sum-2', 'hot'); UI.clearPopups();
    const s = UI.st.g, next = Object.assign({}, s, { log: s.log.concat([{ text: 'Jab 20 = 20 damage to Ronald.', p: 1 }]) });
    s.phase = 'main'; s.turn = 3; s.current = 1; s.queue = [];
    s.players[1].active = window.__bench.E.toPlay({ uid: 'z1', id: 'gandoe-destroyer' });
    UI.queuePopups(s, next, { type: 'respond', use: false }, 0);
    return UI.popQueue[0];
  });
  expect([by.who, by.hitBy]).toEqual([0, 1]);
});

/* Gandalf, 24 Dec: "make the + - = icons a color so they stand out". A real attack, from the engine to the pop-up. */
for (const [name, width, height] of [['desktop', 1920, 1080], ['phone', 390, 844]]) {
  test('a real attack: the + − = signs stand out in colour: ' + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(URL);
    await page.evaluate(() => {
      const b = window.__bench, E = b.E, UI = window.UI;
      b.start('sum-signs', 'hot');
      const s = b.st.g, mk = (id, n) => ({ uid: 'x' + n, id });
      s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0; s.place = null; s.places = [null, null];
      const m = E.toPlay(mk('gandoe-destroyer', 1));
      m.energy = ['energy-physical', 'energy-physical', 'kannetje-melk'].map((id, i) => mk(id, 10 + i));
      m.boosts = [['Fles Fireman', 60]];
      s.players[0].active = m; s.players[0].bench = [];
      const foe = E.toPlay(mk('coert-tech-savant', 6)); foe.energy = [mk('coerts-bong', 20)];
      s.players[1].active = foe; s.players[1].bench = []; s.players[1].hand = [];
      UI.clearPopups(); UI.closeSheet(); b.st.viewer = 0; UI.render();
      UI.flow.attack(1);
    });
    await expect(page.locator('#popup .mb.hit')).toBeVisible();
    const signs = await page.locator('#popup .mb-s').evaluateAll((els) => els.map((el) => [el.textContent, getComputedStyle(el).color, parseFloat(getComputedStyle(el).fontSize), parseFloat(getComputedStyle(el.closest('span, b')).fontSize)]));
    expect(signs.map((x) => x[0])).toEqual(expect.arrayContaining(['+', '−', '=']));
    for (const [sign, colour, size, text] of signs) { expect(colour).toBe({ '+': BLUE, '−': RED, '=': GOLD }[sign]); expect(size).toBeGreaterThan(text); }
    if (SHOTS) await page.screenshot({ path: SHOTS + '/signs-' + name + '.png' });
  });
}
