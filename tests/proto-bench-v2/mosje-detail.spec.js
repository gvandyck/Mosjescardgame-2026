// Bench v2: the Mosje detail pop-up in battle (inspectMos), rebuilt to the design in artifact a9931ce4
// (card + HP/Energy on the left; attached row and grouped "What's active" on the right; action bar at the bottom).
// Run: BENCH_PORT=5561 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs mosje-detail
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

/* Jeffrey on the Active with 40 damage, 3 Energy, 1 Tool (Bowie & Stormey). Same board as playtest.spec.js. */
async function openJeffrey(page, extra = 0) {
  await page.goto(URL);
  await page.evaluate((extra) => {
    const b = window.__bench, E = b.E;
    b.start('mosje-detail', 'hot');
    const s = b.st.g;
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    const mk = (id, n) => ({ uid: 'x' + n, id });
    const m = E.toPlay(mk('jeffrey-strongman', 1));
    m.energy = [mk('energy-physical', 2), mk('energy-physical', 3), mk('ronald-kip', 4)].concat(Array.from({ length: extra }, (_, i) => mk('energy-physical', 20 + i)));
    m.tools = [mk('bowie-stormey', 5)]; m.damage = 40;
    s.players[0].active = m; s.players[0].bench = [];
    s.players[1].active = E.toPlay(mk('gandoe-cloude-wizard', 6));
    s.place = { uid: 'x7', id: 'gym', owner: 0 };
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  }, extra);
  await page.locator('#app [data-mos=x1]').click();
  await expect(page.locator('#layer .panel.md')).toBeVisible();
}

test.describe('Mosje detail, desktop 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false });

  test('layout: card and state on the left, attached row and grouped effects on the right, action bar below', async ({ page }) => {
    await openJeffrey(page);
    const panel = page.locator('#layer .panel.md');
    await expect(panel.locator('.md-left .mc')).toBeVisible();
    await expect(panel.locator('.md-left .md-now .big')).toHaveText('80HP');
    /* One box for HP and Energy; what the attached cards already show is not in it (Gandalf, 24 Dec: "maybe fuse them?"). */
    await expect(panel.locator('.md-now')).toHaveCount(1);
    await expect(panel.locator('.md-now p')).toHaveText(['40 damage', '2x Physical Energy, 1x Ronald Kip', 'Enough for Opdrukken, Deadlift']);
    await expect(panel.locator('.md-now .pips')).toHaveCount(0);   // in words, once: no icons (Gandalf, 24 Dec)
    expect((await panel.locator('.md-now').boundingBox()).height).toBeLessThanOrEqual(110);
    await expect(panel.locator('.md-att h2')).toContainText('Attached to Jeffrey');
    await expect(panel.locator('.md-att h2')).not.toContainText('Energy');   // the box and the cards already say it
    await expect(panel.locator('.md-pick')).toHaveCount(4);
    await expect(panel.locator('.md-grp h3', { hasText: 'Taking damage' })).toBeVisible();
    await expect(panel.locator('.md-line', { hasText: 'Takes 20 less damage from attacks' })).toBeVisible();
    await expect(panel.locator('.md-foot [data-do=close]')).toBeVisible();
    // The whole sheet fits the 1080 px window: no scrolling of the page or the panel.
    const box = await panel.boundingBox();
    expect(box.height).toBeLessThanOrEqual(1080);
    expect(box.width).toBeLessThanOrEqual(1920);
    if (SHOTS) await page.screenshot({ path: SHOTS + '/mosje-detail-1920.png' });
  });

  test('Close and Escape still shut it; tapping an attached card reads it with Back', async ({ page }) => {
    await openJeffrey(page);
    await page.locator('#layer .panel.md [data-do=close]').click();
    await expect(page.locator('#layer .panel')).toHaveCount(0);
    await page.locator('#app [data-mos=x1]').click();
    await expect(page.locator('#layer .panel.md')).toBeVisible();
    await page.locator('#layer .panel.md .md-pick').first().click();
    await expect(page.locator('#layer [data-do=back]')).toBeVisible();
  });
});

test.describe('Mosje detail, phone 390 wide', () => {
  test('the pop-up fits the phone width and the action bar is still there', async ({ page }) => {
    await openJeffrey(page);
    const panel = page.locator('#layer .panel.md');
    const box = await panel.boundingBox();
    expect(box.width).toBeLessThanOrEqual(390);
    await expect(panel.locator('.md-foot [data-do=close]')).toBeVisible();
    if (SHOTS) await page.screenshot({ path: SHOTS + '/mosje-detail-390.png' });
  });
});

/* Gandalf, 24 Dec: glossy glass instead of dark grey. The playmat's colour must really show through the empty part of the pop-up. */
test('the pop-up is glass: the board behind it colours it, and there is no grey strip behind Close', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openJeffrey(page);
  await page.waitForTimeout(400);   // the fade-in is done
  const box = await page.locator('#layer .panel.md').boundingBox();
  const clip = { x: box.x + box.width * .55, y: box.y + box.height - 60, width: 40, height: 20 };
  const mean = async (colour) => {
    await page.evaluate((c) => { document.querySelector('#app').style.visibility = 'hidden'; document.head.insertAdjacentHTML('beforeend', '<style>body::before { background: ' + c + ' !important; }</style>'); }, colour);
    const png = (await page.screenshot({ clip })).toString('base64');
    return page.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = c.height = 1;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 1, 1);
      return Array.from(x.getImageData(0, 0, 1, 1).data);
    }, png);
  };
  const blue = await mean('#2050d0'), red = await mean('#d03020');
  expect(blue[2] - blue[0]).toBeGreaterThan(15);   // a solid pop-up gives the same colour twice
  expect(red[0] - red[2]).toBeGreaterThan(15);
  await expect(page.locator('#layer .md-foot')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

/* Gandalf, 24 Dec: "a BIT hard to read ... increase the text size just a bit", then "lighter and less gradient", as Apple does:
   one sheet of glass, and the boxes on it one flat, light, see-through fill. */
for (const [name, width, height] of [['desktop', 1920, 1080], ['laptop', 1366, 768], ['phone', 390, 844]]) {
  test('the boxes are one flat light fill and their text is easy to read: ' + name, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openJeffrey(page);
    const boxes = await page.locator('#layer .md-now, #layer .md-grp').evaluateAll((els) => els.map((el) => { const c = getComputedStyle(el); return {
      image: c.backgroundImage, fill: c.backgroundColor, blur: c.backdropFilter, wide: el.scrollWidth > el.clientWidth + 1,
      small: Math.min(...Array.from(el.querySelectorAll('p')).map((p) => parseFloat(getComputedStyle(p).fontSize))) }; }));
    expect(boxes.length).toBe(3);   // HP and Energy, Attacking, Taking damage; the ability is on the card
    for (const b of boxes) { expect([b.image, b.blur, b.wide]).toEqual(['none', 'none', false]); expect(b.fill).toMatch(/^rgba\(255, 255, 255, 0\.\d+\)$/); expect(b.small).toBeGreaterThanOrEqual(15); }
    if (SHOTS) await page.screenshot({ path: SHOTS + '/mosje-boxes-' + name + '.png' });
  });
}

/* Gandalf, 24 Dec: with animations on, the pop-up opened flat and dark and turned to glass only after a look at an attached card. */
test('the pop-up is the same glass on the first opening as after Back, and the single card is glass too', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto(URL);
  await page.evaluate(() => window.UI.animSetting('normal'));
  await openJeffrey(page);
  const shot = async () => { await page.mouse.move(5, 5); await page.waitForTimeout(700); return (await page.screenshot()).toString('base64'); };
  const first = await shot();
  await page.locator('#layer .md-pick').first().click();
  await expect(page.locator('#layer .panel.look')).toHaveCSS('backdrop-filter', /blur/);
  await page.locator('#layer [data-do=back]').click();
  await expect(page.locator('#layer .panel.md')).toBeVisible();
  const again = await shot();
  const diff = await page.evaluate(async (list) => {
    const [a, b] = await Promise.all(list.map(async (x) => { const i = new Image(); i.src = 'data:image/png;base64,' + x; await i.decode(); const c = document.createElement('canvas'); c.width = 192; c.height = 108; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 192, 108); return g.getImageData(0, 0, 192, 108).data; }));
    return a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
  }, [first, again]);
  expect(diff).toBeLessThan(.5);
});

/* Gandalf, 24 Dec, about the battle caption: "i love this cards design with the highlighting important bits". */
test('the important bits stand out: mint on your Mosje, orange on theirs, red for damage', async ({ page }) => {
  await openJeffrey(page);
  const keys = () => page.locator('#layer .key').evaluateAll((els) => els.map((el) => [el.textContent, getComputedStyle(el).color]));
  const mint = 'rgb(124, 255, 176)';
  expect(await keys()).toEqual([['40 damage', 'rgb(255, 90, 110)'], ['Opdrukken', mint], ['Deadlift', mint], ['+30', mint], ['20 less damage', mint]]);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/keys-phone.png' });
  await page.locator('#layer [data-do=close]').click();
  await page.locator('#app [data-mos=x6]').click();
  await expect(page.locator('#layer .panel.md.tone-them')).toBeVisible();
  for (const [, colour] of await keys()) expect(colour).toBe('rgb(255, 179, 92)');
  expect(await page.evaluate(() => window.UI.keyBits('<i>Can’t attack</i> & +20'))).toBe('&lt;i&gt;<b class="key">Can’t attack</b>&lt;/i&gt; &amp; <b class="key">+20</b>');
});

/* Gandalf, 24 Dec: "increase card sizes, make it a good grid list but just a biiit bigger lol". */
for (const [name, width, height, size, across] of [['desktop', 1920, 1080, 120, 5], ['laptop', 1366, 768, 108, 5], ['phone', 390, 844, 101, 3]]) {
  for (const extra of [0, 7]) {
    test('attached cards: a grid of bigger cards, all in sight, ' + (4 + extra) + ' cards, ' + name, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openJeffrey(page, extra);
      const cards = await page.locator('#layer .md-pick').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(), t = el.parentElement.getBoundingClientRect();
        return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), inside: r.left >= t.left - 1 && r.right <= t.right + 1, face: Math.round(el.querySelector('.mc').getBoundingClientRect().width) }; }));
      expect(cards.length).toBe(4 + extra);
      for (const c of cards) { expect(c.inside).toBe(true); expect(Math.abs(c.w - size)).toBeLessThanOrEqual(1); expect(Math.abs(c.face - c.w)).toBeLessThanOrEqual(1); }
      expect(new Set(cards.map((c) => c.x)).size).toBe(Math.min(across, 4 + extra));           // neat columns
      expect(new Set(cards.map((c) => c.y)).size).toBe(Math.ceil((4 + extra) / across));       // neat rows
      if (SHOTS) await page.screenshot({ path: SHOTS + '/grid-' + name + '-' + (4 + extra) + '.png' });
      await page.locator('#layer .md-grp').last().scrollIntoViewIfNeeded();
      const end = await page.locator('#layer .md-grp').last().boundingBox(), foot = await page.locator('#layer .md-foot').boundingBox();
      expect(end.y + end.height).toBeLessThanOrEqual(foot.y + 1);
      expect(foot.y + foot.height).toBeLessThanOrEqual(height);
    });
  }
}

/* 24 Dec: on a phone the attached cards lay on top of the HP and Energy boxes. Each part sits under the one before it; the body scrolls. */
test('phone: card, HP and Energy, attached cards and effects never overlap, and the last effect can be scrolled to', async ({ page }) => {
  await openJeffrey(page);
  const parts = await page.locator('#layer .panel.md').evaluate((el) =>
    ['.cardwrap', '.md-now', '.md-att', '.md-act'].map((q) => { const r = el.querySelector(q).getBoundingClientRect(); return [q, Math.round(r.top), Math.round(r.bottom)]; }));
  for (let i = 1; i < parts.length; i++) expect(parts[i][1], parts[i][0] + ' starts below ' + parts[i - 1][0]).toBeGreaterThanOrEqual(parts[i - 1][2]);
  const last = page.locator('#layer .md-grp').last();
  await last.scrollIntoViewIfNeeded();
  const end = await last.boundingBox(), foot = await page.locator('#layer .md-foot').boundingBox();
  expect(end.y + end.height).toBeLessThanOrEqual(foot.y + 1);
  if (SHOTS) await page.screenshot({ path: SHOTS + '/mosje-detail-390-end.png' });
});

test('effects sort into Attacking, Moving, Taking damage, Other', async ({ page }) => {
  await page.goto(URL);
  const groups = await page.evaluate(() => {
    const g = window.UI.factGroup;
    return {
      attack: g('Attacks do +10 this turn'),
      cantAttack: g('Can’t attack this turn'),
      retreat: g('Can retreat for free once per turn'),
      taking: g('Takes 20 less damage from attacks'),
      noDamage: g('No damage from attacks this turn'),
      other: g('Heals 30 at the start of its player’s turn')
    };
  });
  expect(groups).toEqual({ attack: 'Attacking', cantAttack: 'Attacking', retreat: 'Moving', taking: 'Taking damage', noDamage: 'Taking damage', other: 'Other' });
});

/* Gandalf, 24 Dec: "remove the icons, have it say '1x Physical Energy' (or Digital etc) instead". */
test('Energy in words: counted per kind, also with none', async ({ page }) => {
  await page.goto(URL);
  const of = (ids) => page.evaluate((ids) => {
    const E = window.__bench.E, m = E.toPlay({ uid: 'q1', id: 'jeffrey-strongman' });
    m.energy = ids.map((id, i) => ({ uid: 'e' + i, id }));
    const el = document.createElement('div'); el.innerHTML = window.UI.mosjeNow(null, m);
    return Array.from(el.querySelectorAll('p')).map((p) => p.textContent.replace(/\u00a0/g, ' '));
  }, ids);
  expect(await of(['energy-creative', 'energy-creative'])).toEqual(['2x Creative Energy']);
  expect(await of(['energy-digital', 'energy-physical', 'energy-digital'])).toEqual(['2x Digital Energy, 1x Physical Energy', 'Enough for Opdrukken, Deadlift']);
  expect(await of([])).toEqual(['No Energy']);
});
