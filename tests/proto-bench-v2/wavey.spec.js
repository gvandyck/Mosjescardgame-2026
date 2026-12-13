// Bench v2: the Wavey finish (Gandalf, 7 Dec 2026). The TOP foil: 1 in 500 packs, any card, not listed in the Store's drop
// rates; ranked above Confetti. Foil grade floors: Holo 8+, Confetti 8.5+, Wavey 9.5+. Look: docs/design/card-face-final.
// Run: BENCH_PORT=5531 npx playwright test -c tests/proto-bench-v2/playwright.config.cjs wavey
import { test, expect } from '@playwright/test';

const URL = '/prototypes/bench-v2/index.html?local';
const SHOTS = process.env.SHOT_DIR;

async function player(page, hash) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate(() => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    S.changeMe((p) => { p.packs = { 'obby-crew': 1 }; p.collection = {}; p.starterDeck = { id: 'sterke-jongens', name: 'test', at: 0 }; });
  });
  await page.goto(URL + (hash || '#packs'));
  await page.reload();
  return errors;
}

test('foils never drop below their grade floor; Normal copies still can; Wavey outranks Confetti and is worth more than its 10', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const C = window.MosjesCopies, out = {};
    ['normal', 'holo', 'confetti', 'wavey'].forEach((f) => {
      const g = [];
      for (let i = 0; i < 4000; i++) g.push(C.rollGrade(Math.random, f));
      out[f] = Math.min(...g);
    });
    const M = window.MosjesMarketPrices, id = 'michelle-iron-tuk';
    out.rank = C.FINISH_RANK.wavey > C.FINISH_RANK.confetti;
    out.dearer = M.live(id, 9.5, 'wavey', 1, false) > M.live(id, 10, 'confetti', 1, false);
    return out;
  });
  expect(r).toEqual({ normal: 7, holo: 8, confetti: 8.5, wavey: 9.5, rank: true, dearer: true });
});

test('pack roll: Wavey about 1 in 500, Confetti still 1 in 100, and a Wavey can be any card', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    let a = 7;   // a fixed stream, so the test never flakes
    window.MosjesStore.rng = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const n = 100000, seen = { wavey: 0, confetti: 0, rar: {} };
    for (let i = 0; i < n; i++) window.MosjesStore.roll('obby-crew').forEach((c) => {
      if (c.finish === 'confetti') seen.confetti++;
      if (c.finish === 'wavey') { seen.wavey++; seen.rar[window.MosjesStore.card(c.id).kind] = 1; }
    });
    return { wavey: seen.wavey / n, confetti: seen.confetti / n, rar: Object.keys(seen.rar).sort() };
  });
  expect(r.wavey).toBeGreaterThan(0.0014); expect(r.wavey).toBeLessThan(0.0027);   // 200 in 100.000, give or take 14
  expect(r.confetti).toBeGreaterThan(0.009); expect(r.confetti).toBeLessThan(0.011);
  expect(r.rar).toEqual(['energy', 'mosje', 'piecie', 'place', 'snelle']);
});

// Gandalf, 7 Dec: "i like the chance of finding a Wavey Energy card ... i still want the chance to pull those too".
test('every Energy card, the basic ones too, can be pulled as a Wavey (about 1 in 1,450 boosters)', async ({ page }) => {
  await page.goto(URL);
  const r = await page.evaluate(() => {
    const St = window.MosjesStore, DECK = window.MOSJES_DECK.cards, energies = DECK.filter((c) => c.kind === 'energy').map((c) => c.id);
    const pk = St.pack('obby-crew'), rng = St.rng;
    // For each Energy card: roll a booster whose last slot lands on it and whose version roll lands on Wavey.
    const made = energies.filter((id) => {
      let call = 0;
      St.rng = () => {
        call++;
        if (call < pk.slots.length) return 0.999999;                      // the first four slots take cards from the far end
        if (call === pk.slots.length) {                                   // the last card roll: aim at this Energy
          let x = 0, total = 0, before = 0;
          const taken = DECK.slice(-(pk.slots.length - 1)).map((c) => c.id);
          DECK.forEach((c) => { if (taken.indexOf(c.id) < 0) total += St.weight(c.id); });
          for (const c of DECK) { if (c.id === id) { x = before + St.weight(id) / 2; break; } if (taken.indexOf(c.id) < 0) before += St.weight(c.id); }
          return x / total;
        }
        const P = window.MOSJES_PACKS;                                     // the version roll: the middle of the Wavey share,
        return (P.dubbelPct + P.waveyPct / 2) / 100;                       // which lies just past the Dubbel zien share
      };
      return St.roll('obby-crew').some((c) => c.id === id && c.finish === 'wavey');
    });
    // And by chance: real boosters, counting how often the shiny slot is an Energy card.
    St.rng = rng;
    const holo = pk.slots[4].holo, conf = pk.slots[4].confetti;
    pk.slots[4].holo = 100; pk.slots[4].confetti = 0;
    let n = 0, energy = 0, basic = 0;
    for (let i = 0; i < 20000; i++) {
      const c = St.roll('obby-crew').find((x) => x.finish === 'holo');
      if (!c) continue;
      n++;
      if (energies.indexOf(c.id) >= 0) energy++;
      if (St.card(c.id).energy === 'basic') basic++;
    }
    pk.slots[4].holo = holo; pk.slots[4].confetti = conf;
    return { energies, made, share: energy / n, basicShare: basic / n, waveyPct: window.MOSJES_PACKS.waveyPct };
  });
  expect(r.energies.length).toBeGreaterThanOrEqual(9);
  expect(r.made).toEqual(r.energies);
  const oneIn = 100 / r.waveyPct / r.share;     // boosters per Wavey Energy
  console.log('Wavey Energy: 1 in ' + Math.round(oneIn) + ' boosters; a basic one 1 in ' + Math.round(100 / r.waveyPct / r.basicShare));
  expect(oneIn).toBeGreaterThan(2100); expect(oneIn).toBeLessThan(2650);   // about 1 in 1.700 with the cards of 7 Dec; about 1 in 2.370 with the 150 cards of 9 Dec
});

test('a forced Wavey pull: last, no glow face down, its own finish and tag, saved with a 9.5+ grade; the Store never names it', async ({ page }) => {
  const errors = await player(page);
  await page.evaluate(() => { window.MosjesStore.rng = () => 0.99; window.MosjesStore.data.waveyPct = 100; });
  await page.locator('#screen .ripgo').click();
  const last = page.locator('#screen .rcard').last();
  await expect(last).toHaveAttribute('data-finish', 'wavey');
  await expect(last).not.toHaveClass(/gl-/);
  await last.click();
  await expect(page.locator('#screen .rip-status')).toHaveText(/^A Wavey!!! ✦ Wavey .+!$/);
  const mc = last.locator('.mc.fin-wavey.anim');
  await expect(mc.locator('.art .pat-base')).toHaveCSS('background-image', /wavey\.png/);   // the ready-made tile of wavey.svg
  await expect(mc.locator('.art .pat-base')).toHaveCSS('opacity', '0.22');
  await expect(mc.locator('.art .pat-base')).toHaveCSS('animation-name', 'none');   // Wavey's patches stay still
  await expect(mc.locator('.fline')).toHaveCount(1);
  await expect(mc.locator('.elab.r')).toContainText('✦');
  await expect(page.locator('#screen .rslot').last().locator('.rinfo .rtag.r-wavey')).toHaveText('✦ Wavey');
  if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: SHOTS + '/wavey-pack.png' }); }
  const copies = await page.evaluate(() => Object.values(window.MosjesSave.me().copies || {}).flat().filter((c) => c.finish === 'wavey')
    .map((c) => window.MosjesCopies.gradeOfCopy(c)));
  expect(copies).toHaveLength(1);
  expect(copies[0]).toBeGreaterThanOrEqual(9.5);
  await page.goto(URL + '#store');
  await page.reload();
  await expect(page.locator('#screen')).toContainText('Cards in this pack');
  expect(await page.locator('#screen').textContent()).not.toContain('Wavey');
  expect(errors).toEqual([]);
});

test('card face at 440 px and 88 px (a Mosje and a Piecie), and a Wavey 10 slab', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const errors = await player(page, '#collection');
  const r = await page.evaluate(() => {
    const C = window.MosjesCards, by = Object.fromEntries(window.MOSJES_DECK.cards.map((c) => [c.id, c]));
    const art = (c) => window.UI.art(c);
    const cards = ['gandoe-cloude-wizard', 'kleine-taks'].map((id) => by[id]);
    const wrap = document.createElement('div');
    wrap.id = 'vtest';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:999;background:#0b0a12;display:flex;gap:24px;align-items:flex-start;padding:24px';
    wrap.innerHTML = [440, 88].map((w) => cards.map((c) => C.renderCard(c, { art: art(c), width: w + 'px', finish: 'wavey', anim: false })).join('')).join('') +
      window.MosjesSlabs.slab({ cardId: 'kleine-taks', grade: 10, finish: 'wavey', cert: 1 }, { width: '240px' });
    document.body.appendChild(wrap);
    return { faces: wrap.querySelectorAll(':scope > .mc.fin-wavey').length, label: wrap.querySelector('.mslab.wv .mslab-label b').textContent };
  });
  expect(r.faces).toBe(4);
  expect(r.label).toBe('MOSJES GRADING');
  if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: SHOTS + '/wavey-faces.png' }); }
  expect(errors).toEqual([]);
});

// Labels (7 Dec): only the Wavey 10 has the black case with the silver-blue foil label; below a 10 it is white with waves.
test('a Wavey 10 slab is black with the silver foil label; a 9.5 is the white label with waves; no other finish gets either', async ({ page }) => {
  const errors = await player(page, '#collection');
  const r = await page.evaluate(async () => {
    const box = document.createElement('div');
    document.body.appendChild(box);
    const make = (finish, grade) => {
      box.innerHTML = window.MosjesSlabs.slab({ cardId: 'michelle-iron-tuk', grade, finish, cert: 7 }, { width: '240px' });
      const el = box.firstElementChild, label = el.querySelector('.mslab-label'), num = el.querySelector('.num');
      return { wv: el.classList.contains('wv'), mark: !!el.querySelector('.sl-mark'), words: label.querySelector('b').textContent,
        name: label.querySelector('.sl-name').textContent, ink: getComputedStyle(num).color, paper: getComputedStyle(label).backgroundColor,
        label: getComputedStyle(label).backgroundImage, pattern: getComputedStyle(label, '::before').backgroundImage, case: getComputedStyle(el).backgroundImage };
    };
    const out = { ten: make('wavey', 10), below: [null, 9.5].map((g) => make('wavey', g)), other: ['normal', 'holo', 'confetti'].map((f) => make(f, 10)) };
    for (const file of ['wavey-label', 'confetti-label', 'confetti-label-night']) {
      const pic = new Image(); pic.src = 'img/card/' + file + '.png'; await pic.decode(); out[file] = pic.naturalWidth;
    }
    return out;
  });
  expect(r.ten).toMatchObject({ wv: true, mark: true, words: 'MOSJES GRADING', ink: 'rgb(7, 16, 28)' });
  expect(r.ten.name).toMatch(/ - Wavey$/);
  expect(r.ten.label).toContain('wavey-label.png');
  expect(r.ten.case).toContain('rgb(4, 4, 6)');
  r.below.forEach((v) => {
    expect(v).toMatchObject({ wv: false, mark: false, words: 'MOSJES GRADING', paper: 'rgb(241, 240, 247)' });
    expect(v.name).toMatch(/ - Wavey$/);
    expect(v.pattern).toContain('wavey-label.png');
  });
  r.other.forEach((o) => { expect(o.wv).toBe(false); expect(o.label + o.pattern).not.toContain('wavey'); });
  ['wavey-label', 'confetti-label', 'confetti-label-night'].forEach((k) => expect(r[k]).toBeGreaterThan(0));
  expect(errors).toEqual([]);
});

// 13 Dec (Gandalf): the Fuzzy 10 gets the Obby mark too, white with the red / cyan split; a Fuzzy 9.5 has none.
test('a Fuzzy 10 slab has the Obby mark in white, like the Wavey 10; a Fuzzy 9.5 does not', async ({ page }) => {
  const errors = await player(page, '#collection');
  const r = await page.evaluate(async () => {
    const box = document.createElement('div');
    document.body.appendChild(box);
    const make = (grade) => {
      box.innerHTML = window.MosjesSlabs.slab({ cardId: 'michelle-iron-tuk', grade, finish: 'dubbel', cert: 7 }, { width: '240px' });
      const m = box.querySelector('.sl-mark');
      return m ? { w: m.getBoundingClientRect().width, filter: getComputedStyle(m).filter } : null;
    };
    return { ten: make(10), below: make(9.5) };
  });
  expect(r.below).toBeNull();
  expect(r.ten.w).toBeGreaterThan(0);
  expect(r.ten.filter).toContain('invert(1)');
  expect(errors).toEqual([]);
});

test('the Slab Vault in the Collection draws the same black Wavey case', async ({ page }) => {
  const errors = await player(page, '#collection');
  await page.evaluate(() => window.MosjesSave.changeMe((p) => {
    p.slabs = [{ id: 'v1', cardId: 'michelle-iron-tuk', grade: 10, finish: 'wavey', cert: 7 }, { id: 'n1', cardId: 'michelle-iron-tuk', grade: 10, finish: 'normal', cert: 8 }];
  }));
  await page.reload();
  const v = page.locator('#screen .vault .slab[data-slab=v1]');
  await expect(v).toHaveClass(/\bwv\b/);
  await expect(v.locator('.slab-label')).toHaveCSS('background-image', /wavey-label\.png/);
  await expect(v.locator('.slab-label')).toContainText(' - Wavey');
  await expect(v.locator('.slab-grade b')).toHaveCSS('color', 'rgb(7, 16, 28)');
  await expect(page.locator('#screen .vault .slab[data-slab=n1]')).not.toHaveClass(/\bwv\b/);
  if (SHOTS) { await page.waitForTimeout(600); await page.locator('#screen .vault').screenshot({ path: SHOTS + '/wavey-vault.png' }); }
  expect(errors).toEqual([]);
});
