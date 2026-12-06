// Bench v2 prototype (Phase 75, plan 75-02): shared helpers for the battle-moment specs.
// Not a spec (testMatch is '*.spec.js'); import with `import { ... } from './fx-helpers.js'`.
// Every helper steers the game through the real UI.dispatch and freezes moments with __bench.fxHold,
// so no spec ever waits on animation timing.

export const URL = '/prototypes/bench-v2/index.html?local';  // ?local: the device save, now a Firebase config exists

/* Log in as a fresh player (copy of game-link.spec.js). Returns the live page-error list. */
export async function login(page, name) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((n) => { window.MosjesSave.reset(); window.MosjesSave.create(n); window.MosjesCollection.giveStarter('sterke-jongens'); }, name);
  await page.goto(URL + '#dashboard');
  await page.reload();
  return errors;
}

/* Open a seeded battle with the Animations setting and the hold hook set first. */
export async function openBattle(page, { seed, mode = 'bot', anim = 'normal', hold = true } = {}) {
  await page.goto(URL);
  await page.evaluate(({ seed, mode, anim, hold }) => {
    window.__bench.anim(anim);
    window.__bench.fxHold(hold);
    window.__bench.start(seed, mode);
  }, { seed, mode, anim, hold });
}

/* The kind of the moment playing now, or null. */
/* Big slam words (KNOCK OUT, VICTORY, DEFEAT) must fit on the screen. scrollWidth ignores the running
   transform, so this measures the text's own layout width against the viewport. */
export const textFits = (page, sel) => page.evaluate((s) => {
  const e = document.querySelector(s);
  return !!e && e.scrollWidth <= window.innerWidth;
}, sel);

export const fxNow = (page) => page.evaluate(() => (window.UI.fxNow ? window.UI.fxNow.kind : null));

/* End the moment playing now (the next one starts). */
export const skipFx = (page) => page.evaluate(() => window.UI.fxSkip());

/* Play bot moves for both sides (through UI.dispatch) until a moment of this kind plays; it is left playing
   (frozen when held). 'win' / 'lose' are reached at game over by draining the queue so UI.tick calls UI.fxOver. */
export function driveUntilFx(page, kind, max = 4000) {
  return page.evaluate(({ kind, max }) => {
    const UI = window.UI, E = window.__bench.E, B = window.MosjesBot;
    const settle = () => { const st = UI.st; clearTimeout(st.botTimer); st.botTimer = null; UI.clearPopups(); UI.closeSheet(); };
    const at = () => { while (UI.fxNow && UI.fxNow.kind !== kind) UI.fxSkip(); return !!UI.fxNow && UI.fxNow.kind === kind; };
    const pending = () => (UI.fxNow ? [UI.fxNow.kind] : []).concat(UI.fxQueue.map((m) => m.kind));
    const end = kind === 'win' || kind === 'lose';
    for (let i = 0; i < max; i++) {
      const s = UI.st.g;
      if (!s) return false;
      if (s.phase === 'over') {
        if (!end) return false;
        settle();
        while (UI.fxBusy() && !(UI.fxNow && UI.fxNow.kind === kind)) UI.fxSkip();
        if (!UI.fxBusy()) { UI.clearPopups(); UI.tick(); }
        return at();
      }
      settle();
      const from = UI.fxLog.length;
      const a = B.next(s, E.actor(s)) || { type: 'endTurn' };
      if (!UI.dispatch(a) && a.type !== 'endTurn') UI.dispatch({ type: 'endTurn' });
      // fxLog keeps the last 300 kinds, so also look at what this dispatch left queued.
      const seen = (from < 300 && UI.fxLog.slice(from).indexOf(kind) >= 0) || pending().indexOf(kind) >= 0;
      if (seen && at()) return true;
    }
    return false;
  }, { kind, max });
}

/* Seeds where the bot playing both sides ends with player 0 winning, and with player 1 winning (copy of game-link.spec.js). */
export function findSeeds(page) {
  return page.evaluate(() => {
    const E = window.__bench.E, B = window.MosjesBot, out = {};
    const sim = (seed) => {
      let g = E.newGame({ seed, names: ['a', 'b'], turnLimit: 0 });
      for (let i = 0; i < 4000 && g.phase !== 'over'; i++) {
        const a = B.next(g, E.actor(g)) || { type: 'endTurn' };
        try { g = E.apply(g, a); } catch (e) { g = E.apply(g, { type: 'endTurn' }); }
      }
      return g.winner;
    };
    for (let i = 1; i < 60 && (out.win === undefined || out.loss === undefined); i++) {
      const w = sim('link-' + i);
      if (w === 0 && out.win === undefined) out.win = 'link-' + i;
      if (w === 1 && out.loss === undefined) out.loss = 'link-' + i;
    }
    return out;
  });
}

/* ---- Phase 76 (plan 76-01): shell moments (MomentFx) ---- */

/* A fresh save with one player, coins and loose cards (copy of slabs.spec.js seeded()). seed.copies is
   { cardId: [{ finish, scores }] }; seed.hidden is { cardId: [scores] } (Normal copies). MosjesCopies.sync trims copies to
   p.collection[id], so every seeded card gets a collection count of at least its list length. Returns the page-error list. */
export async function seededShell(page, seed = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL);
  await page.evaluate((seed) => {
    const S = window.MosjesSave;
    S.reset(); S.create('Gandalf');
    const hidden = seed.hidden || {}, copies = seed.copies || {}, rest = Object.assign({}, seed);
    delete rest.hidden; delete rest.copies;
    S.changeMe((p) => {
      Object.assign(p, { starterDeck: { id: 'sterke-jongens', name: 'test', at: 0 } }, rest); // exact cards: no starter deck on top
      p.collection = Object.assign({}, p.collection || {});
      p.copies = {};
      Object.keys(hidden).forEach((id) => { p.copies[id] = hidden[id].map((scores) => ({ finish: 'normal', scores })); });
      Object.keys(copies).forEach((id) => { p.copies[id] = copies[id].map((c) => ({ finish: c.finish || 'normal', scores: c.scores })); });
      Object.keys(p.copies).forEach((id) => { p.collection[id] = Math.max(p.collection[id] | 0, p.copies[id].length); });
      window.MosjesCopies.sync(p);
    });
  }, seed);
  return errors;
}

/* The running shell moment: { kind, stage, busy }. */
export const moment = (page) => page.evaluate(() => ({ kind: window.MomentFx.kind, stage: window.MomentFx.stage, busy: window.MomentFx.busy() }));

/* Advance the held moment by one stage. */
export const stepMoment = (page) => page.evaluate(() => window.MomentFx.step());

/* Step the held moment until it reaches this stage or ends; returns the stage reached. */
export const stepUntil = (page, stage, max = 20) => page.evaluate(({ stage, max }) => {
  const M = window.MomentFx;
  for (let i = 0; i < max && M.busy() && M.stage !== stage; i++) M.step();
  return M.stage;
}, { stage, max });

/* Record navigator.vibrate patterns into window.__buzz (call before page.goto). */
export const buzzLog = (page) => page.addInitScript(() => {
  window.__buzz = [];
  try {
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (p) => { window.__buzz.push(p); return true; } });
  } catch (e) { /* read-only navigator */ }
});

/* Grading takes a day (Gandalf, 6 Dec): Send to grading → the card waits at the grader; rush() brings it back; Reveal grade
   plays the sealing + grade moment on #slabs-grade. which: 'seal' (Standard) or 'express'. */
export async function sendAndReveal(page, which = 'seal') {
  await page.locator('#screen [data-do=' + which + ']').click();
  await page.locator('#screen .sent-box').waitFor();
  await page.evaluate(() => window.MosjesSlabs.rush());
  await page.locator('#screen [data-reveal]').first().click();
}
