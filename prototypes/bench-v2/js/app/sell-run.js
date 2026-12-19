/* Bench v2: one sale of loose cards, from the yes to the last card (Gandalf, 17 Dec 2026: "I just sold for 60k and got 39k").
   Online a big sale goes in parts (js/market/loose-fire.js) and takes a while. While it runs a panel shows how far it is and
   the browser asks before the page closes. What still has to go is remembered in this tab (sessionStorage): after a reload the
   sale you said yes to finishes by itself.
   MosjesSellRun.sell(picks [{ id, uid }]) → { copies, coins, left?, error? }; .text(result) = the "Sold …" line; .resume(). */
(function (global) {
  'use strict';
  const KEY = 'mosjes.selling', FRESH = 15 * 60 * 1000, SLOW = 8000;   // an older, forgotten sale is dropped: the cards are still yours
  const Save = () => global.MosjesSave;
  const me = () => { const p = Save().current && Save().current(); return p ? p.id : null; };
  const n = (x, one, many) => '<b>' + x + '</b> ' + (x === 1 ? one : many);
  let running = null;

  const keep = (picks) => { try { global.sessionStorage.setItem(KEY, JSON.stringify({ who: me(), at: Date.now(), picks: picks.map((x) => ({ id: x.id, uid: x.uid })) })); } catch (e) { /* private mode */ } };
  const drop = () => { try { global.sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } };
  const kept = () => { try { return JSON.parse(global.sessionStorage.getItem(KEY)); } catch (e) { return null; } };
  const hold = (ev) => { ev.preventDefault(); ev.returnValue = ''; };

  function panel(total) {
    const el = document.createElement('div');
    el.className = 'st-sure mk-confirm sell-run';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Selling your cards');
    el.innerHTML = '<section class="glass" tabindex="-1"><h3>Selling your cards…</h3><div class="sr-bar"><i></i></div>' +
      '<p class="sr-n"></p><p class="bulk-note">Keep the game open.</p></section>';
    /* No part in for a while (a slow or busy server): say that it is waiting, so the empty bar does not look broken. */
    const note = el.querySelector('.bulk-note');
    let slow = null;
    const wait = () => { clearTimeout(slow); slow = setTimeout(() => { note.textContent = 'Still waiting for the server… Keep the game open.'; }, SLOW); };
    const show = (done) => {
      note.textContent = 'Keep the game open.'; wait();
      el.querySelector('i').style.transform = 'scaleX(' + (total ? done.copies / total : 0) + ')';
      el.querySelector('.sr-n').innerHTML = '<b>' + done.copies + '</b> of ' + total + ' cards · <b>' + done.coins + '</b> coins';
    };
    show({ copies: 0, coins: 0 });
    return { el, show, stop: () => clearTimeout(slow) };
  }

  async function run(picks) {
    const ui = panel(picks.length);
    /* Only for a sale that takes a moment: one card should not flash a panel. */
    const late = setTimeout(() => { document.body.appendChild(ui.el); ui.el.firstChild.focus({ preventScroll: true }); }, 250);
    keep(picks);
    global.addEventListener('beforeunload', hold);
    try { return await global.MarketService.sellRaw(picks, ui.show); }
    finally {
      drop();
      global.removeEventListener('beforeunload', hold);
      clearTimeout(late); ui.stop(); ui.el.remove();
    }
  }
  function sell(picks) {
    if (running) return Promise.resolve({ error: 'Your last sale is still going. Wait a moment.' });
    running = run(picks).finally(() => { running = null; });
    return running;
  }

  /* The line after a sale (HTML; only numbers and our own words). */
  function text(r) {
    const left = r.left ? ' ' + n(r.left, 'card was', 'cards were') + ' not sold and ' + (r.left === 1 ? 'is' : 'are') + ' still in your collection. Try again.' : '';
    return 'Sold ' + n(r.copies, 'copy', 'copies') + ' for <b>' + r.coins + ' coins</b>.' + left;
  }
  function toast(html) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = html; el.hidden = false;
    setTimeout(() => { el.hidden = true; }, 8000);
  }

  /* After a reload: sell what had not gone yet. A card that did go just before the reload is no longer in the save. */
  async function resume() {
    const k = !running && me() ? kept() : null;
    if (!k) return null;
    if (k.who !== me() || !Array.isArray(k.picks) || Date.now() - k.at > FRESH) { drop(); return null; }
    const p = Save().me(), picks = k.picks.filter((x) => global.MosjesCopies.list(p, x.id).some((c) => c.uid === x.uid));
    if (!picks.length) { drop(); return null; }
    const r = await sell(picks);
    toast(r.copies ? (r.left ? '' : 'Your sale is finished. ') + text(r) : 'Your sale stopped halfway. The cards that were not sold are still in your collection.');
    const S = global.Shell;
    if (r.copies && S && ['collection', 'dashboard'].indexOf(S.current()) >= 0) S.go(S.current());   // show the new coins
    return r;
  }

  global.MosjesSellRun = { sell, text, resume, busy: () => !!running };
  /* The save has just come in (or changed): cheap when there is nothing to finish. */
  if (Save().cloud && Save().cloud.onChange) Save().cloud.onChange(() => { if (!running && kept()) setTimeout(resume, 0); });
})(window);
