// Shared setup for the welloe-*.spec.js tests (Bench v2 battle: deck, Welloe pile and Place on the owner's side).
// A known board in the real game, built with the test hooks, plus two rulers that measure without the tilt.
export const URL = '/prototypes/bench-v2/index.html?local';
export const DESK = { isMobile: false, hasTouch: false, deviceScaleFactor: 1 };

/* A board in the main phase of player 0's turn: both Actives Jeffrey, Mosjes on de Bank, cards in both Welloe piles.
   o: { mode ('hot'), anim ('off'), bench: [ids], discard: [you, them], place: owner | null, hand: n | [ids], viewer } */
export async function board(page, o = {}) {
  await page.goto(URL);
  await page.evaluate((o) => {
    const UI = window.UI, E = window.__bench.E;
    window.__bench.anim('off');   // the game screen opens at once; the Animations setting asked for is set at the end
    window.__bench.start(o.seed || 'welloe', o.mode || 'hot');
    const s = UI.st.g;
    s.queue = []; s.flow = null; s.phase = 'main'; s.turn = 3; s.current = 0;
    const mk = (id, uid) => E.toPlay({ uid, id });
    s.players.forEach((pl, i) => {
      pl.active = mk('jeffrey-strongman', 'a' + i);
      pl.bench = (o.bench || ['alyssa-bulldozer', 'dj-8020']).map((id, j) => mk(id, 'b' + i + j));
      pl.discard = pl.deck.splice(0, (o.discard || [9, 3])[i]);
    });
    s.place = o.place === 0 || o.place === 1 ? { uid: 'pl', id: 'arcade', owner: o.place } : null;
    const me = s.players[0];
    if (Array.isArray(o.hand)) me.hand = o.hand.map((id, i) => ({ uid: 'h' + i, id }));
    else if (typeof o.hand === 'number') { me.hand = []; for (let i = 0; i < o.hand; i++) me.hand.push({ uid: 'h' + i, id: 'energy-physical' }); }
    UI.st.viewer = o.viewer || 0;
    clearTimeout(UI.st.botTimer); UI.st.botTimer = null;
    UI.closeSheet(); UI.clearFx(); UI.clearPopups(); UI.render();
    if (o.anim) window.__bench.anim(o.anim);
  }, o);
}

/* Change the game by hand and draw the board again. fn runs in the page: (state, UI, arg). */
export async function change(page, fn, arg) {
  await page.evaluate(([src, arg]) => {
    const UI = window.UI;
    (0, eval)('(' + src + ')')(UI.st.g, UI, arg);
    UI.closeSheet(); UI.clearFx(); UI.clearPopups(); UI.render();
  }, [fn.toString(), arg]);
}

/* Where the slots of the board lie, measured without the tilt and without the screen's scale: offsetLeft and offsetTop
   added up to the page. Desktop: px on the 1920 x 1080 stage, from the board's own corner. Phone: px on the page.
   { name: [left, top, width, height] } */
export const slots = (page) => page.evaluate(() => {
  const app = document.getElementById('app'), desk = app.classList.contains('desk');
  const at = (el) => { let x = 0, y = 0; for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };
  const zero = desk ? at(app.querySelector('.dboard')) : [0, 0];
  const box = (el) => { if (!el) return null; const p = at(el); return [p[0] - zero[0], p[1] - zero[1], el.offsetWidth, el.offsetHeight]; };
  const q = (sel) => app.querySelector(sel);
  const out = {};
  const sides = desk ? [['You', '.dbench.you', '.dplace.you', '.dpiles.you', '.dact.you'], ['Them', '.dbench.them', '.dplace.them', '.dpiles.them', '.dact.them']]
    : [['You', '.zone.you .bench', '.zone.you .fplace', '.zone.you .fpiles', '.zone.you .activeRow'], ['Them', '.zone.them .bench', '.zone.them .fplace', '.zone.them .fpiles', '.zone.them .activeRow']];
  sides.forEach(([name, bench, place, piles, act]) => {
    Array.from(q(bench).children).forEach((el, i) => { out['bank' + name + i] = box(el); });
    out['place' + name] = box(q(place));
    out['deck' + name] = box(q(piles + ' [data-pile="deck"]'));
    out['wel' + name] = box(q(piles + ' [data-pile="wel"]'));
    out['active' + name] = box(q(act).firstElementChild);
  });
  if (desk) { out.side = box(q('.dside:not(.them)')); out.vs = box(q('.dvs')); }
  else out.turn = box(q('.mid'));
  return out;
});

/* A slot's box on the screen without its tilt (as the game measures it for the effects). */
export const flat = (page, sel) => page.evaluate((sel) => {
  const el = document.querySelector(sel);
  if (!el) return null;
  const r = window.UI.flatRect(el);
  return { x: r.left, y: r.top, width: r.width, height: r.height, right: r.left + r.width, bottom: r.top + r.height };
}, sel);
