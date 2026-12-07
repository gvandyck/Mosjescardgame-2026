// Coert's playtest (7 Dec 2026, handoff section 2): the card zoom was slow and the card spun. Now it grows from the spot you
// tapped in 180 ms and shrinks back there in 140 ms, move and size only. One zoom for the Collection and the battle.
// Run: BENCH_PORT=5672 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs inspect-zoom
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;
// A test browser has Animations Off unless the setting says otherwise.
const moving = (page, mode = 'normal') => page.addInitScript((m) => localStorage.setItem('mosjes.bench.anim', m), mode);

async function collection(page, mode) {
  const errors = [];
  await moving(page, mode);
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => { window.MosjesSave.reset(); window.MosjesSave.create('Gandalf'); window.MosjesCollection.giveStarter('sterke-jongens'); });
  await page.goto(URL + '#collection');
  await expect(page.locator('.coll-grid')).toBeVisible();
  return errors;
}
async function battle(page) {
  const errors = [];
  await moving(page);
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.evaluate(() => {
    const b = window.__bench, E = b.E;
    b.start('zoom-1', 'hot');
    const s = b.st.g;
    s.queue = []; s.phase = 'main'; s.turn = 3; s.current = 0;
    s.players[0].active = E.toPlay({ uid: 'x1', id: 'jeffrey-strongman' });
    s.players[1].active = E.toPlay({ uid: 'x2', id: 'gandoe-cloude-wizard' });
    window.UI.closeSheet(); b.st.viewer = 0; window.UI.render();
  });
  await expect(page.locator('#app .handbtn').first()).toBeVisible();
  return errors;
}

/* Tap `sel` and watch every frame: where the big card (or its flying copy) is, and whether anything turns. */
const watch = (page, sel, card, ms = 600) => page.evaluate(([sel, card, ms]) => new Promise((done) => {
  document.querySelector(sel).scrollIntoView({ block: 'nearest' });   // you can only tap what you see (the hand is below the board)
  const frames = [], from = (document.querySelector(sel + ' .mc') || document.querySelector(sel)).getBoundingClientRect();
  const t0 = performance.now();
  const look = () => {
    const fly = document.querySelector('.zfly'), host = document.querySelector(card);
    const seen = fly || host;
    if (seen) {
      const r = (fly || host).getBoundingClientRect(), turned = [];
      [fly, host, host && host.querySelector('.holo-3d')].filter(Boolean).forEach((el) => {
        const tr = el.style.transform + ' ' + getComputedStyle(el).transform;
        const y = /rotate[XYZ]?\((-?[\d.]+)deg\)/g; let m;
        while ((m = y.exec(tr))) if (Math.abs(+m[1]) > 1) turned.push(+m[1]);
        const two = /matrix\(([^)]+)\)/.exec(tr);
        if (two) { const [, b, c] = two[1].split(',').map(Number); if (Math.abs(b) > 0.01 || Math.abs(c) > 0.01) turned.push('matrix'); }
      });
      frames.push({ t: performance.now() - t0, flying: !!fly, x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, turned: turned.length, opacity: fly ? +getComputedStyle(fly).opacity : 1 });
    }
    if (performance.now() - t0 < ms) requestAnimationFrame(look);
    else done({ frames, from: { x: from.x + from.width / 2, y: from.y + from.height / 2, w: from.width } });
  };
  document.querySelector(sel).click();
  look();
}), [sel, card, ms]);

const grows = (r) => {
  const flying = r.frames.filter((f) => f.flying), end = r.frames[r.frames.length - 1];
  expect(r.frames.filter((f) => f.turned)).toEqual([]);           // no flip, no spin
  expect(flying.length).toBeGreaterThan(0);                       // it moves
  expect(Math.abs(flying[0].w - r.from.w)).toBeLessThan(r.from.w * 0.5);   // starting at the card you tapped
  expect(Math.abs(flying[0].x - r.from.x) + Math.abs(flying[0].y - r.from.y)).toBeLessThan(Math.abs(end.x - r.from.x) + Math.abs(end.y - r.from.y) + 1);
  expect(flying.every((f) => f.opacity === 1)).toBe(true);        // the card itself never fades
  expect(flying[flying.length - 1].t).toBeLessThan(300);          // 180 ms, with room for a slow test machine
  expect(end.w).toBeGreaterThan(r.from.w);
};

test('Collection: the card grows out of its spot without turning, and shrinks back into it', async ({ page }) => {
  const errors = await collection(page);
  const sel = '[data-card=michelle-iron-tuk]';
  await page.locator(sel).scrollIntoViewIfNeeded();
  grows(await watch(page, sel, '.coll-view .holo-host'));
  await expect(page.locator('.zfly')).toHaveCount(0);
  await expect(page.locator('.coll-view .holo-host')).toBeVisible();
  expect(await page.locator('.zfly, .coll-view').first().evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--zoom-in').trim())).toBe('180ms');
  if (SHOTS) await page.screenshot({ path: SHOTS + '/zoom-collection.png' });

  // Close with Esc: the screen is gone at once, the copy lands on the grid card in 140 ms.
  const spot = await page.locator(sel + ' .mc').boundingBox();
  const end = await page.evaluate(() => new Promise((done) => {
    let last = null; const t0 = performance.now();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    const viewers = document.querySelectorAll('.coll-view').length;
    const look = () => {
      const f = document.querySelector('.zfly');
      if (f) { const r = f.getBoundingClientRect(); last = { x: r.x, w: r.width, y: r.y, t: performance.now() - t0 }; }
      if (performance.now() - t0 < 500) requestAnimationFrame(look); else done({ last, viewers, left: document.querySelectorAll('.zfly, .zshade').length });
    };
    look();
  }));
  expect(end.viewers).toBe(0);
  expect(end.left).toBe(0);
  expect(end.last.t).toBeLessThan(260);
  expect(Math.abs(end.last.x - spot.x)).toBeLessThan(spot.width * 0.25);
  expect(Math.abs(end.last.y - spot.y)).toBeLessThan(spot.height * 0.25);
  await expect(page.locator(sel)).toBeVisible();
  await expect(page.locator(sel)).not.toHaveClass(/hl-away|zfly-hidden/);
  expect(errors).toEqual([]);
});

test('Collection: when the card is not on screen any more it fades while shrinking a little', async ({ page }) => {
  await collection(page);
  await page.locator('[data-card=michelle-iron-tuk]').click();
  await expect(page.locator('.zfly')).toHaveCount(0);
  await page.evaluate(() => { document.querySelector('.coll-grid').style.display = 'none'; });
  const cls = await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return (document.querySelector('.zfly') || {}).className; });
  expect(cls).toContain('gone');
});

test('reduced motion: nothing moves, a 100 ms crossfade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await collection(page);
  await page.locator('[data-card=michelle-iron-tuk]').click();
  await expect(page.locator('.zfly')).toHaveCount(0);
  const v = await page.locator('.coll-view').evaluate((el) => { const c = getComputedStyle(el); return [c.animationName, c.animationDuration]; });
  expect(v).toEqual(['zfade', '0.1s']);
  const out = await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); const f = document.querySelector('.zfly'); return f && [getComputedStyle(f).animationName, getComputedStyle(f).transform]; });
  expect(out).toEqual(['zfade', 'none']);
});

test('Animations Off: the card is just there, and just gone', async ({ page }) => {
  await collection(page, 'off');
  const seen = await page.evaluate(() => {
    document.querySelector('[data-card=michelle-iron-tuk]').click();
    const opened = document.querySelectorAll('.zfly').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    return [opened, document.querySelectorAll('.zfly, .zshade, .coll-view').length];
  });
  expect(seen).toEqual([0, 0]);
});

test('battle: a hand card grows out of the hand; Esc, the backdrop and Close put it back', async ({ page }) => {
  const errors = await battle(page);
  const sel = '#app .handbtn';
  grows(await watch(page, sel, '#layer .cardwrap .holo-host'));
  if (SHOTS) await page.screenshot({ path: SHOTS + '/zoom-battle.png' });
  for (const close of [() => page.keyboard.press('Escape'), () => page.mouse.click(4, 4), () => page.locator('#layer [data-do=close]').click()]) {
    if (!(await page.locator('#layer .panel').count())) await page.locator(sel).first().click();
    await expect(page.locator('#layer .panel')).toBeVisible();
    await expect(page.locator('.zfly')).toHaveCount(0);
    const out = page.evaluate(() => new Promise((done) => new MutationObserver((m, o) => { const f = document.querySelector('.zfly'); if (f) { o.disconnect(); done(f.className); } }).observe(document.body, { childList: true })));
    await close();
    expect(await out).toBe('zfly out');                      // back into its place in the hand
    await expect(page.locator('#layer .panel')).toHaveCount(0);
    await expect(page.locator('.zfly, .zshade')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('battle: a Mosje on the board grows out of its tile', async ({ page }) => {
  const errors = await battle(page);
  grows(await watch(page, '#app [data-mos=x1]', '#layer .cardwrap .holo-host'));
  await page.keyboard.press('Escape');
  await expect(page.locator('#layer .panel')).toHaveCount(0);
  expect(errors).toEqual([]);
});
